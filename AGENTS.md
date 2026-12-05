# AGENTS.md

Lazyware: a static landing experience (`index.html`, three.js, zero runtime deps) for a bio-signal approval checkpoint
for AI agents, with a live approval simulator and a stdlib gate CLI (`scripts/lazyware_gate.py`).

<!-- logicpacks:start -->
## LogicPacks: how to run and change this repo
Run: `uvx logicpacks@latest add github.com/waleedsworld/lazyware --clone` (no account), or
`python3 -m http.server 8242`. No API keys. Rules: `.logicpacks/rules.yaml`.
- Maintainer review: `*.glb`, `*-model-data.js`, `ad8232_3d_model/**` (large 3D assets).
- Keep zero runtime dependencies; no framework or bundler.
- Super Skill `approval-gate`: `.logicpacks/skills/approval-gate/SKILL.md`
- Before you finish: `npm run test:unit`.
<!-- logicpacks:end -->
