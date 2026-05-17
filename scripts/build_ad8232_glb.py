#!/usr/bin/env python3
import base64
import json
import math
import os
import struct
from pathlib import Path

import numpy as np
from PIL import Image, ImageOps


ROOT = Path(__file__).resolve().parents[1]
OUT_DIR = ROOT / "ad8232_3d_model"
FRONT_IMAGE = Path("/Users/hico/Downloads/AD8232-ECG-heart-monitoring-sensor-module-kit-for-arduino-in-pakistan.webp")
BACK_IMAGE = Path("/Users/hico/Downloads/AD8232-Heart-Rate-Monitor-Sensor-Module.jpg.webp")

# AD8232 breakout boards are commonly about 28 x 35 mm. The model uses those
# proportions and keeps the PCB thin enough to read as a real module.
BOARD_W = 28.0
BOARD_H = 35.0
BOARD_T = 1.6
TEXTURE_W = 1024
TEXTURE_H = round(TEXTURE_W * BOARD_H / BOARD_W)


def crop_board(image_path: Path, out_path: Path) -> None:
    im = ImageOps.exif_transpose(Image.open(image_path)).convert("RGB")
    arr = np.array(im)
    r = arr[:, :, 0].astype(np.int16)
    g = arr[:, :, 1].astype(np.int16)
    b = arr[:, :, 2].astype(np.int16)

    red_mask = (r > 120) & (r > g + 35) & (r > b + 35)
    ys, xs = np.where(red_mask)
    if len(xs) == 0 or len(ys) == 0:
        raise RuntimeError(f"Could not locate red PCB area in {image_path}")

    x0, x1 = int(xs.min()), int(xs.max())
    y0, y1 = int(ys.min()), int(ys.max())
    pad = 6
    x0 = max(0, x0 - pad)
    y0 = max(0, y0 - pad)
    x1 = min(im.width - 1, x1 + pad)
    y1 = min(im.height - 1, y1 + pad)

    # Expand crop to the physical board aspect ratio instead of letting photo
    # margins or the protruding audio jack distort the mesh proportions.
    cx = (x0 + x1) / 2
    cy = (y0 + y1) / 2
    w = x1 - x0 + 1
    h = y1 - y0 + 1
    target_ratio = BOARD_W / BOARD_H
    if w / h > target_ratio:
        h = w / target_ratio
    else:
        w = h * target_ratio

    x0 = int(round(cx - w / 2))
    x1 = int(round(cx + w / 2))
    y0 = int(round(cy - h / 2))
    y1 = int(round(cy + h / 2))

    if x0 < 0:
        x1 -= x0
        x0 = 0
    if y0 < 0:
        y1 -= y0
        y0 = 0
    if x1 > im.width:
        x0 -= x1 - im.width
        x1 = im.width
    if y1 > im.height:
        y0 -= y1 - im.height
        y1 = im.height
    x0 = max(0, x0)
    y0 = max(0, y0)

    cropped = im.crop((x0, y0, x1, y1)).resize((TEXTURE_W, TEXTURE_H), Image.Resampling.LANCZOS)
    cropped.save(out_path)


class GlbBuilder:
    def __init__(self):
        self.binary = bytearray()
        self.buffer_views = []
        self.accessors = []
        self.mesh_primitives = []
        self.images = []

    def _align(self):
        while len(self.binary) % 4:
            self.binary.append(0)

    def add_blob(self, data: bytes, target=None):
        self._align()
        offset = len(self.binary)
        self.binary.extend(data)
        view = {"buffer": 0, "byteOffset": offset, "byteLength": len(data)}
        if target is not None:
            view["target"] = target
        self.buffer_views.append(view)
        return len(self.buffer_views) - 1

    def add_accessor(self, values, component_type, type_name, target=None):
        data = bytearray()
        flat_values = []
        if component_type == 5126:
            for item in values:
                if isinstance(item, (tuple, list)):
                    flat_values.extend(item)
                    data.extend(struct.pack("<" + "f" * len(item), *item))
                else:
                    flat_values.append(item)
                    data.extend(struct.pack("<f", item))
        elif component_type == 5123:
            for item in values:
                data.extend(struct.pack("<H", item))
        else:
            raise ValueError(component_type)

        view = self.add_blob(bytes(data), target)
        accessor = {
            "bufferView": view,
            "componentType": component_type,
            "count": len(values),
            "type": type_name,
        }
        if type_name in {"VEC2", "VEC3"} and component_type == 5126:
            width = 2 if type_name == "VEC2" else 3
            grouped = [flat_values[i : i + width] for i in range(0, len(flat_values), width)]
            accessor["min"] = [float(min(v[i] for v in grouped)) for i in range(width)]
            accessor["max"] = [float(max(v[i] for v in grouped)) for i in range(width)]
        self.accessors.append(accessor)
        return len(self.accessors) - 1

    def add_image(self, path: Path):
        view = self.add_blob(path.read_bytes())
        self.images.append({"bufferView": view, "mimeType": "image/png"})
        return len(self.images) - 1

    def add_primitive(self, positions, normals, indices, material, uvs=None):
        attrs = {
            "POSITION": self.add_accessor(positions, 5126, "VEC3", 34962),
            "NORMAL": self.add_accessor(normals, 5126, "VEC3", 34962),
        }
        if uvs is not None:
            attrs["TEXCOORD_0"] = self.add_accessor(uvs, 5126, "VEC2", 34962)
        self.mesh_primitives.append(
            {
                "attributes": attrs,
                "indices": self.add_accessor(indices, 5123, "SCALAR", 34963),
                "material": material,
            }
        )

    def write(self, out_path: Path, materials):
        gltf = {
            "asset": {"version": "2.0", "generator": "Codex AD8232 thin-board generator"},
            "scene": 0,
            "scenes": [{"nodes": [0]}],
            "nodes": [{"mesh": 0, "name": "AD8232 Heart Monitor Module"}],
            "meshes": [{"name": "AD8232 textured PCB", "primitives": self.mesh_primitives}],
            "buffers": [{"byteLength": len(self.binary)}],
            "bufferViews": self.buffer_views,
            "accessors": self.accessors,
            "materials": materials,
            "images": self.images,
            "textures": [{"source": 0}, {"source": 1}],
            "samplers": [{"magFilter": 9729, "minFilter": 9987, "wrapS": 33071, "wrapT": 33071}],
        }
        for texture in gltf["textures"]:
            texture["sampler"] = 0

        json_bytes = json.dumps(gltf, separators=(",", ":")).encode("utf-8")
        json_bytes += b" " * ((4 - len(json_bytes) % 4) % 4)
        bin_bytes = bytes(self.binary)
        bin_padded = bin_bytes + b"\0" * ((4 - len(bin_bytes) % 4) % 4)

        total_len = 12 + 8 + len(json_bytes) + 8 + len(bin_padded)
        with out_path.open("wb") as f:
            f.write(struct.pack("<4sII", b"glTF", 2, total_len))
            f.write(struct.pack("<I4s", len(json_bytes), b"JSON"))
            f.write(json_bytes)
            f.write(struct.pack("<I4s", len(bin_padded), b"BIN\0"))
            f.write(bin_padded)


def add_box(builder, center, size, material):
    cx, cy, cz = center
    sx, sy, sz = (v / 2 for v in size)
    faces = [
        ((0, 0, 1), [(-sx, sy, sz), (-sx, -sy, sz), (sx, -sy, sz), (sx, sy, sz)]),
        ((0, 0, -1), [(sx, sy, -sz), (sx, -sy, -sz), (-sx, -sy, -sz), (-sx, sy, -sz)]),
        ((1, 0, 0), [(sx, sy, sz), (sx, -sy, sz), (sx, -sy, -sz), (sx, sy, -sz)]),
        ((-1, 0, 0), [(-sx, sy, -sz), (-sx, -sy, -sz), (-sx, -sy, sz), (-sx, sy, sz)]),
        ((0, 1, 0), [(-sx, sy, -sz), (-sx, sy, sz), (sx, sy, sz), (sx, sy, -sz)]),
        ((0, -1, 0), [(-sx, -sy, sz), (-sx, -sy, -sz), (sx, -sy, -sz), (sx, -sy, sz)]),
    ]
    positions = []
    normals = []
    indices = []
    for normal, verts in faces:
        start = len(positions)
        positions.extend([(cx + x, cy + y, cz + z) for x, y, z in verts])
        normals.extend([normal] * 4)
        indices.extend([start, start + 1, start + 2, start, start + 2, start + 3])
    builder.add_primitive(positions, normals, indices, material)


def add_textured_front(builder, material):
    z = BOARD_T / 2 + 0.01
    w, h = BOARD_W / 2, BOARD_H / 2
    positions = [(-w, h, z), (w, h, z), (w, -h, z), (-w, -h, z)]
    normals = [(0, 0, 1)] * 4
    uvs = [(0, 0), (1, 0), (1, 1), (0, 1)]
    indices = [0, 3, 2, 0, 2, 1]
    builder.add_primitive(positions, normals, indices, material, uvs)


def add_textured_back(builder, material):
    z = -BOARD_T / 2 - 0.01
    w, h = BOARD_W / 2, BOARD_H / 2
    # The back texture is mapped so it appears correctly when viewing the rear.
    positions = [(w, h, z), (-w, h, z), (-w, -h, z), (w, -h, z)]
    normals = [(0, 0, -1)] * 4
    uvs = [(0, 0), (1, 0), (1, 1), (0, 1)]
    indices = [0, 3, 2, 0, 2, 1]
    builder.add_primitive(positions, normals, indices, material, uvs)


def add_cylinder_x(builder, center, radius, length, material, segments=32):
    cx, cy, cz = center
    x0 = cx - length / 2
    x1 = cx + length / 2
    positions = []
    normals = []
    indices = []

    for i in range(segments):
        a0 = 2 * math.pi * i / segments
        a1 = 2 * math.pi * (i + 1) / segments
        y0, z0 = math.cos(a0) * radius, math.sin(a0) * radius
        y1, z1 = math.cos(a1) * radius, math.sin(a1) * radius
        start = len(positions)
        positions.extend([(x0, cy + y0, cz + z0), (x1, cy + y0, cz + z0), (x1, cy + y1, cz + z1), (x0, cy + y1, cz + z1)])
        normals.extend([(0, y0 / radius, z0 / radius), (0, y0 / radius, z0 / radius), (0, y1 / radius, z1 / radius), (0, y1 / radius, z1 / radius)])
        indices.extend([start, start + 1, start + 2, start, start + 2, start + 3])

    left_center = len(positions)
    positions.append((x0, cy, cz))
    normals.append((-1, 0, 0))
    right_center = len(positions)
    positions.append((x1, cy, cz))
    normals.append((1, 0, 0))

    for i in range(segments):
        a0 = 2 * math.pi * i / segments
        a1 = 2 * math.pi * (i + 1) / segments
        y0, z0 = math.cos(a0) * radius, math.sin(a0) * radius
        y1, z1 = math.cos(a1) * radius, math.sin(a1) * radius
        start = len(positions)
        positions.extend([(x0, cy + y0, cz + z0), (x0, cy + y1, cz + z1), (x1, cy + y0, cz + z0), (x1, cy + y1, cz + z1)])
        normals.extend([(-1, 0, 0), (-1, 0, 0), (1, 0, 0), (1, 0, 0)])
        indices.extend([left_center, start, start + 1, right_center, start + 3, start + 2])

    builder.add_primitive(positions, normals, indices, material)


def main():
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    front_tex = OUT_DIR / "ad8232_front_texture.png"
    back_tex = OUT_DIR / "ad8232_back_texture.png"
    crop_board(FRONT_IMAGE, front_tex)
    crop_board(BACK_IMAGE, back_tex)

    b = GlbBuilder()
    b.add_image(front_tex)
    b.add_image(back_tex)

    materials = [
        {
            "name": "front_photo",
            "pbrMetallicRoughness": {"baseColorTexture": {"index": 0}, "metallicFactor": 0, "roughnessFactor": 0.55},
        },
        {
            "name": "back_photo",
            "pbrMetallicRoughness": {"baseColorTexture": {"index": 1}, "metallicFactor": 0, "roughnessFactor": 0.55},
        },
        {
            "name": "red_pcb_edges",
            "pbrMetallicRoughness": {"baseColorFactor": [0.86, 0.0, 0.03, 1.0], "metallicFactor": 0, "roughnessFactor": 0.62},
        },
        {
            "name": "black_connector_and_ic",
            "pbrMetallicRoughness": {"baseColorFactor": [0.015, 0.015, 0.016, 1.0], "metallicFactor": 0, "roughnessFactor": 0.48},
        },
    ]

    add_box(b, (0, 0, 0), (BOARD_W, BOARD_H, BOARD_T), 2)
    add_textured_front(b, 0)
    add_textured_back(b, 1)

    # Approximate 3D volume for the audio connector and the main IC so the board
    # reads as a chip/module from oblique camera angles.
    add_box(b, (7.8, 7.8, BOARD_T / 2 + 1.05), (11.8, 6.3, 2.1), 3)
    add_cylinder_x(b, (BOARD_W / 2 + 2.9, 7.8, BOARD_T / 2 + 1.05), 2.15, 5.8, 3)
    add_box(b, (0.4, -8.0, BOARD_T / 2 + 0.42), (5.2, 5.2, 0.82), 3)

    b.write(OUT_DIR / "ad8232_heart_monitor_thin_chip.glb", materials)

    manifest = {
        "model": "ad8232_heart_monitor_thin_chip.glb",
        "frontTexture": front_tex.name,
        "backTexture": back_tex.name,
        "dimensionsMillimeters": {"width": BOARD_W, "height": BOARD_H, "thickness": BOARD_T},
        "notes": [
            "Front and rear photos are cropped and mapped to the PCB faces.",
            "Top, bottom, left, and right edges use a red PCB material.",
            "Audio jack and main IC are represented as simple raised black geometry.",
        ],
    }
    (OUT_DIR / "manifest.json").write_text(json.dumps(manifest, indent=2), encoding="utf-8")


if __name__ == "__main__":
    main()
