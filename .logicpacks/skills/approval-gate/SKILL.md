---
name: approval-gate
description: How Lazyware's approval gate works (browser widget and the stdlib CLI) and how to wire the CLI into an agent's approval step.
---
# Approval gate

- Browser: `assets/approval-gate.js` injects the floating APPROVAL GATE widget (ECG pulse pad, hold through a heartbeat).
  `checkpoint-simulator.js` drives the "old way vs gate" simulator and the Sleepwalk Index.
- CLI: `python3 scripts/lazyware_gate.py --signal 0.82 --threshold 0.6 --json` evaluates one decision and exits 0 (approve)
  or 1 (deny), so it drops into a shell chain: `python3 scripts/lazyware_gate.py ... && <the risky command>`.
- Run the site: `python3 -m http.server 8242`, open http://127.0.0.1:8242/ . No keys.
- It is a demo and a design fiction around a real $2-3 AD8232 sensor. Not a medical device.
