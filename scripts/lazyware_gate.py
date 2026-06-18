#!/usr/bin/env python3
"""Lazyware approval gate — a tiny CLI that mirrors the product's core loop.

An AI agent opens a diff and asks for permission. Lazyware inserts a cheap
bio-signal checkpoint: a threshold on a live signal decides whether the agent
is granted permission to act. This CLI evaluates one such decision and reports
it in a selectable output mode.

Alternate output modes (the "variants" of this tool):

  (default)     human-readable VERBOSE panel with reasoning
  --compact     one-line human summary
  --plain       machine-friendly key=value lines (grep / cut friendly)
  --json        structured JSON (for piping into agents / jq)
  --theme dark|light   color scheme for the verbose/compact human output
                       (auto-disabled when stdout is not a TTY, or --no-color)

Signal source, in priority order:
  --signal N    explicit value in 0..1 (e.g. clip confidence / heart-rate gate)
  stdin         a single float read from stdin when piped
  --demo        deterministic sample value (for docs / tests)

Exit status: 0 if APPROVED, 1 if DENIED, 2 on usage error — so the gate can be
dropped straight into a shell `&&` chain guarding an agent action.

Examples:
  python3 scripts/lazyware_gate.py --signal 0.82
  python3 scripts/lazyware_gate.py --signal 0.4 --json
  echo 0.91 | python3 scripts/lazyware_gate.py --plain
  python3 scripts/lazyware_gate.py --demo --compact --theme light
"""
import argparse
import json
import sys


THEMES = {
    "dark": {"ok": "\033[92m", "no": "\033[91m", "dim": "\033[90m", "hi": "\033[97m", "reset": "\033[0m"},
    "light": {"ok": "\033[32m", "no": "\033[31m", "dim": "\033[37m", "hi": "\033[30m", "reset": "\033[0m"},
}
NO_COLOR = {"ok": "", "no": "", "dim": "", "hi": "", "reset": ""}


def evaluate(signal, threshold):
    """Return the gate decision for a signal against a threshold."""
    approved = signal >= threshold
    margin = signal - threshold
    if approved:
        reason = "signal clears the checkpoint threshold"
    elif margin > -0.1:
        reason = "signal is just below threshold — hold and re-read"
    else:
        reason = "signal well below threshold — agent must not proceed"
    return {
        "decision": "APPROVED" if approved else "DENIED",
        "approved": approved,
        "signal": round(signal, 4),
        "threshold": round(threshold, 4),
        "margin": round(margin, 4),
        "reason": reason,
    }


def read_signal(args, parser):
    if args.signal is not None:
        return args.signal
    if args.demo:
        return 0.82  # deterministic sample used by docs + tests
    if not sys.stdin.isatty():
        raw = sys.stdin.read().strip().split()
        if raw:
            try:
                return float(raw[0])
            except ValueError:
                parser.error("stdin did not contain a number")
    parser.error("no signal: pass --signal N, pipe a number on stdin, or use --demo")


def render_json(r):
    return json.dumps(r, indent=2)


def render_plain(r):
    order = ["decision", "approved", "signal", "threshold", "margin", "reason"]
    return "\n".join("{}={}".format(k, r[k]) for k in order)


def render_compact(r, c):
    tag = (c["ok"] if r["approved"] else c["no"])
    return "{tag}[{d}]{reset} {hi}signal={s}{reset} {dim}(threshold={t}, margin={m:+}){reset}".format(
        tag=tag, d=r["decision"], reset=c["reset"], hi=c["hi"],
        s=r["signal"], dim=c["dim"], t=r["threshold"], m=r["margin"],
    )


def render_verbose(r, c):
    tag = (c["ok"] if r["approved"] else c["no"])
    bar_w = 24
    filled = max(0, min(bar_w, round(r["signal"] * bar_w)))
    mark = max(0, min(bar_w, round(r["threshold"] * bar_w)))
    cells = []
    for i in range(bar_w):
        if i == mark:
            cells.append(c["hi"] + "|" + c["reset"])
        elif i < filled:
            cells.append(tag + "#" + c["reset"])
        else:
            cells.append(c["dim"] + "." + c["reset"])
    bar = "".join(cells)
    lines = [
        c["dim"] + "  LAZYWARE · bio-signal approval gate" + c["reset"],
        "  decision  " + tag + r["decision"] + c["reset"],
        "  signal    " + bar + "  " + c["hi"] + str(r["signal"]) + c["reset"],
        "  threshold " + c["dim"] + str(r["threshold"]) + "   margin " + "{:+}".format(r["margin"]) + c["reset"],
        "  reason    " + r["reason"],
    ]
    return "\n".join(lines)


def build_parser():
    p = argparse.ArgumentParser(
        prog="lazyware_gate",
        description="Evaluate one bio-signal approval-gate decision.",
        formatter_class=argparse.RawDescriptionHelpFormatter,
    )
    p.add_argument("--signal", type=float, help="signal value in 0..1")
    p.add_argument("--threshold", type=float, default=0.6, help="approval threshold in 0..1 (default 0.6)")
    p.add_argument("--demo", action="store_true", help="use a deterministic sample signal")
    mode = p.add_mutually_exclusive_group()
    mode.add_argument("--json", action="store_true", help="emit structured JSON")
    mode.add_argument("--plain", action="store_true", help="emit key=value lines (no color)")
    mode.add_argument("--compact", action="store_true", help="emit a single human-readable line")
    p.add_argument("--theme", choices=("dark", "light"), default="dark", help="color theme for human output")
    p.add_argument("--no-color", action="store_true", help="disable ANSI color")
    return p


def main(argv=None):
    parser = build_parser()
    args = parser.parse_args(argv)

    if not (0.0 <= args.threshold <= 1.0):
        parser.error("--threshold must be within 0..1")

    signal = read_signal(args, parser)
    if not (0.0 <= signal <= 1.0):
        parser.error("signal must be within 0..1 (got {})".format(signal))

    result = evaluate(signal, args.threshold)

    if args.json:
        print(render_json(result))
    elif args.plain:
        print(render_plain(result))
    else:
        use_color = (not args.no_color) and (not args.plain) and sys.stdout.isatty()
        colors = THEMES[args.theme] if use_color else NO_COLOR
        print(render_compact(result, colors) if args.compact else render_verbose(result, colors))

    return 0 if result["approved"] else 1


if __name__ == "__main__":
    sys.exit(main())
