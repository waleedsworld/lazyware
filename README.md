# Lazyware

> A cheap, physical, bio-signal **checkpoint for AI agents** — a deliberate pause before a machine gets permission to act. Not medical. Not mind control. Just a tiny, honest yes/no signal wired into the agent approval loop.

Lazyware is a satirical-but-serious landing experience for an open-source agent-control layer. The pitch: your coding agent writes the diff, and you — the tired human — keep smashing **Approve** like a sleepwalking intern. Lazyware puts a $2–$3 sensor between the agent and its permission, so approval becomes a real signal instead of a reflex.

The whole thing is a single, hand-built `index.html`: a pixel-glitch temple aesthetic, a fully interactive **Three.js exosuit** you can spin with your mouse or thumb, animated hotspots, a bio-signal gate, a mock cart, and a signal-registry leaderboard concept. No framework, no build step, no bundler — just open it and stare into the machine.

![The Lazyware experience — interactive 3D exosuit with bio-signal hotspots](docs/media/lazyware-experience.png)

---

## Why it's cool

- **A real 3D model, in a plain HTML file.** Drag the exosuit around. Leave it alone and it breathes with a gentle idle sway. It's WebGL, but it feels like a poster that's alive.
- **Choose your exosuit.** A `MALE` / `FEMALE` gate loads two different GLB models (a sci-fi torso vest and a futuristic exoskeleton), preloaded so the swap is instant.
- **The AD8232 heart-monitor chip, up close.** A second tiny WebGL scene renders the actual bio-signal sensor the whole concept is built around.
- **Pixel-temple branding.** Silkscreen + Share Tech Mono, dot-grid panels, a red `!` heartbeat glowing in an ASCII temple. It commits to the bit.
- **Runs anywhere.** Static files. Drop them on any host, or literally double-click `index.html` (serve it if you want the GLBs to load — see below).

![Choose your exosuit — the entry gate](docs/media/lazyware-choice.png)

---

## Quick start (for absolute beginners)

You don't need Node, npm, or a build tool. You need **Python 3** (which ships on macOS and most Linux boxes) — or any static file server.

**Step 1 — Get the code.**

```sh
git clone https://github.com/waleedsworld/lazyware.git
cd lazyware
```

**Step 2 — Serve the folder.** The 3D models (`.glb` files) are loaded over HTTP, so opening the file directly with `file://` won't load them. Spin up a tiny local server:

```sh
python3 -m http.server 4173
```

**Step 3 — Open it.** Visit **http://127.0.0.1:4173/** in your browser. Pick an exosuit. Drag the model. Scroll the story.

> No Python? Any of these work too:
> ```sh
> npx serve .          # Node
> php -S localhost:4173 # PHP
> ```

That's the whole install. No dependencies to resolve, no lockfile to fight, no `node_modules` black hole. Refreshingly lazy — as intended.

---

## Looks great on your phone, too

The layout collapses cleanly to a single column, the nav rail turns into a tidy icon strip, and the model stays draggable with your thumb. It was built mobile-first-ish and checked on a 390px viewport.

<p align="center">
  <img src="docs/media/lazyware-mobile.png" alt="Lazyware on a phone-sized screen" width="320">
</p>

---

## What's under the hood

| Piece | What it does |
| --- | --- |
| `index.html` | The entire experience — markup, styles, and all the interaction logic in one file. |
| `*-model-data.js` | Base64-packed GLB model data for the exosuit / exoskeleton / chip, loaded without extra network hops. |
| `*.glb` | The raw GLB models (torso vest, female exoskeleton, point cloud). |
| `ad8232_3d_model/` | The AD8232 heart-monitor sensor model, its textures, and a standalone viewer. |
| `scripts/build_ad8232_glb.py` | The Python tool that packs the AD8232 model + textures into a single GLB. |
| `firebase-setup.md` + `firestore.rules` | The managed-DB path for the (optional) signal registry: Firebase Auth for passwords, Firestore for profiles + approval status + leaderboard. Passwords never touch Firestore. |
| `extracted_glb_links.*` | Source references for the model assets. |

**Tech:** vanilla HTML/CSS/JS, [Three.js 0.160](https://threejs.org/) via ES-module import map, GLTF/GLB loading, and two independent WebGL renderers on one page.

---

## Accessibility & polish

- **Respects `prefers-reduced-motion`.** If your OS asks apps to calm down, the idle model sway and the chip's ambient drift switch off — the scene holds still instead of floating.
- **Semantic sections + ARIA labels** on the boot loader, choice gate, and registry.
- **Social-ready.** Open Graph + Twitter card meta and a proper pixel-temple favicon, so the link unfurls like it should.

---

## Live demo

**Deploying soon.** This is a static site (double-click-and-go once served), so a live link is a short hop away — it'll land here when it's up.

---

## A note on the concept

Lazyware is a piece of design-fiction with a real, buildable core idea: agents move fast, humans rubber-stamp, and a cheap physical approval gate is a genuinely interesting way to put a human back in the loop. The copy is loud on purpose. The sensor is real. The exosuit is just a very stylish way to hold it.

Not an investment pitch. A public agent-control layer that maybe should exist.

---

Built by **Waleed Ajmal**. Spin the suit. Don't sleepwalk through the approve button.
