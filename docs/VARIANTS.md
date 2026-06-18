# Lazyware variants

Two selectable "variant" surfaces ship alongside the main experience: an A/B
hero on the web page, and alternate output modes on the gate CLI. Both are
additive — the default behaviour is unchanged when you don't opt in.

---

## Web: hero A/B toggle (`?variant=b`)

The landing hero has two versions, driven entirely by
[`variant-ab.js`](../variant-ab.js) (self-contained, no dependencies, loaded
with `defer` at the bottom of `index.html`).

| | Variant A (default) | Variant B (`?variant=b`) |
| --- | --- | --- |
| Headline | `AI AGENTS CONTROL YOU NOW` | `STOP LETTING AI SHIP WHILE YOU SLEEP` |
| Framing line | `$5K TO BUILD THE CHECKPOINT` | `A $2 GATE BETWEEN THE AGENT AND YOUR CODEBASE` |
| Layout | two-column CTA grid, thin red left accent | wider card, full-width red top accent |
| Primary CTA | `Back the build` (outlined) | `Claim your checkpoint →` (solid red, dominant) |
| Secondary CTAs | equal-weight grid | collapsed into one quiet underlined strip |

### How to switch

- Append `?variant=b` (or `?variant=a`) to the URL.
- The choice is remembered in `localStorage` (`lazyware:variant`) so it
  survives in-page navigation; a URL param always overrides the remembered value.
- A small **VARIANT A / VARIANT B** switcher is pinned to the bottom-left for
  quick manual toggling.

### Implementation notes

- `index.html` is touched by exactly one line (the `<script>` tag). All copy,
  CSS, and DOM changes live in `variant-ab.js`, so Variant A markup is never
  rewritten — the script only mutates the DOM when `variant === "b"`.
- Verified headless (Playwright / Chromium): both variants load with **zero page
  errors**; Variant B applies the `variant-b` body class, swaps all copy, and
  regroups the secondary CTAs.

---

## CLI: the gate, in four output modes

[`scripts/lazyware_gate.py`](../scripts/lazyware_gate.py) evaluates one
bio-signal approval decision (the product's core loop) and prints it in a
selectable mode. Standard library only — runs anywhere Python 3 does.

| Mode | Flag | Use it for |
| --- | --- | --- |
| Verbose | *(default)* | human reading — panel with a signal bar + reasoning |
| Compact | `--compact` | a single human-readable status line |
| Plain | `--plain` | `key=value` lines for `grep` / `cut` |
| JSON | `--json` | piping into agents / `jq` |

A second **theme** applies to the human modes: `--theme dark` (default) or
`--theme light`. Color auto-disables when stdout isn't a TTY, or with `--no-color`.

### Signal source

`--signal N` (0..1) · else a number piped on **stdin** · else `--demo` for a
deterministic sample.

### Exit status

`0` = APPROVED, `1` = DENIED, `2` = usage error — so the gate drops straight
into a shell guard:

```sh
python3 scripts/lazyware_gate.py --signal 0.82 && echo "agent may proceed"
```

### Examples

```sh
python3 scripts/lazyware_gate.py --signal 0.82                 # verbose panel
python3 scripts/lazyware_gate.py --signal 0.4 --compact        # one line
python3 scripts/lazyware_gate.py --signal 0.4 --plain          # key=value
python3 scripts/lazyware_gate.py --signal 0.91 --json | jq .decision
echo 0.7 | python3 scripts/lazyware_gate.py --plain            # stdin
python3 scripts/lazyware_gate.py --demo --compact --theme light
```
