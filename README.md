# Lazyware

<p align="center">
  <a href="https://lazyware.me/"><img alt="Live demo" src="https://img.shields.io/badge/live-lazyware.me-ff1d1d?style=flat-square&logo=cloudflare&logoColor=white"></a>
  <a href="./index.html"><img alt="No build step" src="https://img.shields.io/badge/build-none%20(static%20HTML)-000000?style=flat-square"></a>
  <a href="https://threejs.org/"><img alt="Three.js 0.160" src="https://img.shields.io/badge/three.js-0.160-049EF4?style=flat-square&logo=three.js&logoColor=white"></a>
  <img alt="Runtime dependencies: zero" src="https://img.shields.io/badge/runtime%20deps-0-brightgreen?style=flat-square">
  <a href="#tested-and-not-just-vibes"><img alt="Tests: unit + e2e" src="https://img.shields.io/badge/tests-unit%20%2B%20e2e-16a34a?style=flat-square"></a>
  <a href="#a-note-on-the-concept"><img alt="Status: design-fiction, real sensor" src="https://img.shields.io/badge/status-design--fiction%20%2B%20real%20sensor-9b9b9b?style=flat-square"></a>
</p>

> A cheap, physical, bio-signal **checkpoint for AI agents** — a deliberate pause before a machine gets permission to act. Not medical. Not mind control. Just a tiny, honest yes/no signal wired into the agent approval loop.

<p align="center">
  <img src="docs/media/lazyware-demo.gif" alt="Lazyware in action — choose an exosuit, spin the 3D model, then hold the bio-signal gate to approve a destructive command instead of reflex-clicking it" width="820">
</p>

<p align="center"><em>Pick a suit. Spin it. Then try to approve <code>aws s3 rb s3://prod-backups --force</code> like it doesn't matter. The gate makes you feel it.</em></p>

Your coding agent writes the diff, and you — the tired human — keep smashing **Approve** like a sleepwalking intern. Lazyware puts a **$2–$3 sensor between the agent and its permission**, so approval becomes a *real signal* instead of a reflex. The whole pitch lives in one hand-built `index.html`: a pixel-glitch temple aesthetic, a draggable **Three.js exosuit**, a live sensor model, and — new in this release — a working approval gate you can actually **feel** in the browser.

No framework. No bundler. No `node_modules` black hole. Refreshingly lazy, as intended.

---

## ✨ New in this release

The landing page grew a spine. These shipped as eight focused iterations over the last couple of months:

- **🫀 Live Approval Checkpoint Simulator** — the centerpiece. An agent queues a flagged-destructive command; you can *reflex-click* "Approve" the old way, or **hold the pad through a full heartbeat** the Lazyware way. A live ECG trace responds, a **Sleepwalk Index** scores how many dangerous actions you rubber-stamped, and every deliberate approval is logged. Jump to it from the nav's **"Try the gate"**.
- **🔴 Persistent Bio-Signal Gate widget** — a self-contained floating **`APPROVAL GATE`** launcher (bottom-right) that opens an overlay with an ECG pulse-pad you tap in rhythm. Dependency-free, injects its own DOM, touches nothing else.
- **🎛️ Hero A/B variants** — flip the whole hero (headline + layout + CTA) with `?variant=b`, toggled live from the on-page **`VARIANT A / VARIANT B`** switch. See [`docs/VARIANTS.md`](docs/VARIANTS.md).
- **🖥️ A gate CLI with output modes** — [`scripts/lazyware_gate.py`](scripts/lazyware_gate.py) evaluates one approval decision (`--json` / `--plain` / `--compact` / verbose, plus a dark/light theme) and exits `0`/`1` so it drops into a shell `&&` chain. Stdlib only.
- **💅 UI micro-interactions** — considered hover / focus / loading / empty states so the whole thing feels tactile instead of static.
- **🛡️ Robustness** — overflow guards, generous touch targets, a graceful **3D boot-failure fallback**, and a real `<noscript>` path so a JS-less visitor still gets the page instead of a spinner.
- **⚡ A11y + perf** — the ~18MB inline GLB fallbacks now load **only on `file://`** (the deployed site fetches real `.glb`s), fonts load non-render-blocking, images lazy-load, and keyboard / reduced-motion paths are honored.
- **🔎 Discoverable + installable** — JSON-LD (`WebSite` + `SoftwareApplication`), `robots.txt`, `sitemap.xml`, and a PWA `site.webmanifest` with 192/512/Apple-touch icons. Add-to-Home-Screen works.

---

## 🫀 The gate you can feel

This is the part worth the visit. Same destructive command, two ways to say yes:

<p align="center">
  <img src="docs/media/showcase-checkpoint.png" alt="The Live Approval Checkpoint Simulator: 'APPROVE LIKE IT MATTERS' — a flagged destructive command, THE OLD WAY (one reflex click) vs THE LAZYWARE GATE (hold through a heartbeat), and a Sleepwalk Index scoring your record" width="820">
</p>

- **The old way** — one tired click. No attention required. Rubber-stamp `cat .env | curl -X POST …` and the **Sleepwalk Index pins to 100%**: *"This would have exfiltrated your API keys. That was one click."*
- **The Lazyware gate** — hold the pad. Clear one heartbeat. *Then* permission is real. Release early and the signal is lost.

It's a demo, not a diagnosis — but it makes the whole thesis land in about four seconds.

---

## 🕹️ Why the rest of it is cool

- **A real 3D model, in a plain HTML file.** Drag the exosuit around. Leave it alone and it breathes with a gentle idle sway. WebGL that feels like a living poster.
- **Choose your exosuit.** A `MALE` / `FEMALE` gate loads two different GLB models (a sci-fi torso vest and a futuristic exoskeleton), preloaded so the swap is instant.
- **The AD8232 heart-monitor chip, up close.** A second tiny WebGL scene renders the actual bio-signal sensor the whole concept is built around.
- **Pixel-temple branding.** Silkscreen + Share Tech Mono, dot-grid panels, a red `!` heartbeat glowing in an ASCII temple. It commits to the bit.

<p align="center">
  <img src="docs/media/showcase-suit.png" alt="The interactive exosuit scene with animated hotspots — BIO-SIGNAL CHECKPOINT, AGENT WANTS APPROVAL, DIFF NEEDS REVIEW — the AD8232 sensor, the variant switch, and the floating approval gate" width="820">
</p>

---

## 🚀 Quick start (for absolute beginners)

You don't need Node, npm, or a build tool. You need **Python 3** (ships on macOS and most Linux boxes) — or any static file server.

**Step 1 — Get the code.**

```sh
git clone https://github.com/waleedsworld/lazyware.git
cd lazyware
```

**Step 2 — Serve the folder.** The `.glb` models load over HTTP, so opening the file with `file://` won't fetch them. Spin up a tiny server:

```sh
python3 -m http.server 4173
```

**Step 3 — Open it.** Visit **http://127.0.0.1:4173/**, pick an exosuit, drag the model, scroll the story, and hit **Try the gate**.

> No Python? Any of these work too:
> ```sh
> npx serve .            # Node
> php -S localhost:4173  # PHP
> ```

That's the whole install. No dependencies to resolve, no lockfile to fight. (Runtime deps: **zero**. The only `package.json` in the repo is the *test* harness — see below.)

---

## 🖥️ The gate, from your terminal

The same approval loop as a stdlib-only CLI — pick the output mode that fits:

```sh
$ python3 scripts/lazyware_gate.py --demo
  LAZYWARE · bio-signal approval gate
  decision  APPROVED
  signal    ##############|#####....  0.82
  threshold 0.6   margin +0.22
  reason    signal clears the checkpoint threshold

$ echo 0.42 | python3 scripts/lazyware_gate.py --plain
decision=DENIED
signal=0.42
threshold=0.6

$ python3 scripts/lazyware_gate.py --signal 0.91 --json   # pipe into jq / an agent
```

Exit status is `0` on **APPROVED**, `1` on **DENIED** — so you can guard a real action:

```sh
python3 scripts/lazyware_gate.py --signal "$BIO" && terraform apply
```

---

## 🅰️/🅱️ Two heroes, one page

Every hero has an A/B twin. Toggle it live with the on-page **`VARIANT A / VARIANT B`** switch (bottom-left), or force one with a query param:

```
https://lazyware.me/?variant=b
```

Variant A is the loud temple pitch; variant B swaps the headline, layout, and CTA for a calmer, benefit-first framing. It's a real, shareable experiment — details in [`docs/VARIANTS.md`](docs/VARIANTS.md).

---

## 📱 Looks great on your phone, too

The layout collapses to a single column, the nav rail becomes a tidy icon strip, the floating gate stays reachable with your thumb, and the model stays draggable. Checked down to a 390px viewport.

<p align="center">
  <img src="docs/media/showcase-mobile.png" alt="Lazyware on a phone-sized screen — female exoskeleton, variant switch, and the floating approval gate" width="300">
  &nbsp;&nbsp;
  <img src="docs/media/showcase-mobile-checkpoint.png" alt="The approval checkpoint simulator on mobile" width="300">
</p>

---

## ✅ Tested, and not just vibes

Lazyware ships with a real test harness (the repo's only dev dependency), wired into CI:

```sh
npm install          # installs Playwright (dev-only)
npm run test:unit    # node --test — the gate + registry validation logic
npm run test:e2e     # Playwright — the choice gate, nav, cart, and registry flows
npm test             # both
```

- **Unit** — pure logic (approval thresholds, username/password validation) with zero browser.
- **E2E** — Playwright drives the real page over a local server: the exosuit choice gate, meme-page navigation, the pledge cart, and the signal-registry queue → leaderboard flow.
- **CI** — `.github/workflows/tests.yml` runs both on every push.

---

## 🔧 What's under the hood

| Piece | What it does |
| --- | --- |
| `index.html` | The entire experience — markup, styles, and all interaction logic in one file. |
| `checkpoint-simulator.js` | The **Live Approval Checkpoint** — reflex vs. hold-to-signal, ECG trace, Sleepwalk Index. |
| `assets/approval-gate.js` | The self-contained floating **bio-signal gate** widget (its own DOM + styles). |
| `assets/ui-polish.{css,js}` | Hover / focus / loading / empty-state micro-interactions. |
| `assets/robustness.{css,js}` | Overflow + touch-target guards and the 3D boot-failure fallback watchdog. |
| `variant-ab.js` | Hero A/B toggle behind `?variant=b`. See [`docs/VARIANTS.md`](docs/VARIANTS.md). |
| `scripts/lazyware_gate.py` | Standalone gate CLI (`--json` / `--plain` / `--compact` / verbose, dark/light theme). Stdlib only. |
| `*-model-data.js` | Base64-packed GLB fallbacks — loaded **only on `file://`**, skipped on the live site. |
| `*.glb` + `ad8232_3d_model/` | The raw exosuit / exoskeleton / sensor models, textures, and a standalone viewer. |
| `scripts/build_ad8232_glb.py` | Packs the AD8232 model + textures into a single GLB. |
| `firebase-setup.md` + `firestore.rules` | Optional managed-DB path for the signal registry (Auth for passwords, Firestore for profiles). |
| `site.webmanifest` · `robots.txt` · `sitemap.xml` · `assets/icons/` | PWA install + crawler policy + generated icons. |
| `tests/` · `playwright.config.mjs` · `package.json` | The unit + e2e test harness and CI config. |

**Tech:** vanilla HTML/CSS/JS, [Three.js 0.160](https://threejs.org/) via ES-module import map, GLTF/GLB with meshopt compression, and two independent WebGL renderers on one page.

---

## ♿ Accessibility & polish

- **Respects `prefers-reduced-motion`.** Idle model sway, chip drift, and the ECG animation calm down when your OS asks.
- **Keyboard-friendly gate.** Hold-to-signal also responds to **Space / Enter**; focus states are visible throughout.
- **Semantic sections + ARIA labels** on the boot loader, choice gate, checkpoint, and registry.
- **Graceful degradation.** A `<noscript>` path unhides the content, and a boot-failure fallback offers "View the page anyway" if WebGL never comes up.
- **Social-ready.** Open Graph + Twitter card meta and a pixel-temple favicon, so the link unfurls like it should.

---

## 🌐 Live demo

It's up: **[lazyware.me](https://lazyware.me/)** — a static site on Cloudflare Pages. Double-click-and-go once served; nothing to install to look.

---

## Run it as a pack

This repo carries a [LogicPacks](https://logicpacks.io) repo pack: `.logicpacks/` (Pack Protocol 1.1 manifest, rules and a
Super Skill) plus an `AGENTS.md` block, so any coding agent can run it and change it safely. No account needed.

```sh
uvx logicpacks@latest add github.com/waleedsworld/lazyware --clone
cd lazyware
python3 -m http.server 8242   # then open http://127.0.0.1:8242/
```

No API keys and no build step.

Or open [logicpacks.io/waleedsworld/lazyware](https://logicpacks.io/waleedsworld/lazyware) to see it as a pack.

---

## 🧠 A note on the concept

Lazyware is design-fiction with a real, buildable core idea: agents move fast, humans rubber-stamp, and a cheap physical approval gate is a genuinely interesting way to put a human back in the loop. The copy is loud on purpose. The sensor is real. The exosuit is just a very stylish way to hold it.

Not an investment pitch. A public agent-control layer that maybe should exist.

---

Released under the [MIT License](LICENSE). Built by **Waleed Ajmal**. Spin the suit. Don't sleepwalk through the approve button.
