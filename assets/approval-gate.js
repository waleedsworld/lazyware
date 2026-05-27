/*
 * Lazyware — Bio-Signal Approval Gate (live in-browser demo)
 * ----------------------------------------------------------
 * A self-contained, dependency-free widget that turns the whole Lazyware
 * pitch into something you can actually feel: an AI agent queues up
 * permission requests, and instead of reflex-smashing "approve", you have
 * to emit a real bio-signal — tap a pulse pad in rhythm until the gate
 * reads a genuine, intentional heartbeat. Only then does the agent get
 * to act. A live ECG trace responds to every tap; a session ledger keeps
 * score of verified grants vs. sleepwalking reflex-clicks.
 *
 * Injects its own styles + DOM. Touches nothing else on the page.
 */
(function () {
  "use strict";

  if (window.__lazywareGate) return;
  window.__lazywareGate = true;

  var RED = "#ff1d1d";
  var TAP_TARGET = 5; // rhythmic taps needed to lock a signal
  var TAP_WINDOW = 1400; // ms — max gap between taps before rhythm resets
  var reduceMotion =
    window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ---- Agent request queue (the funny/dangerous stuff you'd normally rubber-stamp) ----
  var REQUESTS = [
    {
      agent: "claude-code",
      action: "force-push to origin/main",
      diff: "- 412 lines\n+ 88 lines\n! rewrites shared history",
      risk: "high"
    },
    {
      agent: "codex",
      action: "rm -rf ./node_modules && reinstall",
      diff: "$ deletes 41,880 files\n$ re-resolves lockfile from scratch",
      risk: "med"
    },
    {
      agent: "deploy-bot",
      action: "ship v2.0.0 to production",
      diff: "Friday 16:58 local time\nno one else is online",
      risk: "high"
    },
    {
      agent: "refactor-agent",
      action: "auto-format 214 files",
      diff: "- tabs\n+ spaces\ntouches every open PR",
      risk: "low"
    },
    {
      agent: "migration-agent",
      action: "DROP TABLE sessions; recreate",
      diff: "! irreversible\n! 12,904 rows affected",
      risk: "high"
    }
  ];

  var ledger = { verified: 0, reflex: 0, denied: 0 };
  var queueIndex = 0;
  var taps = [];
  var locked = false;
  var lastTapAt = 0;

  // ---- Styles ----
  var css =
    "" +
    ".lw-gate-launch{position:fixed;right:18px;bottom:18px;z-index:9000;display:inline-flex;align-items:center;gap:10px;" +
    "padding:11px 15px 11px 13px;background:#000;color:#f7f7f7;border:1px solid " + RED + ";border-radius:2px;" +
    "font-family:'Share Tech Mono',monospace;font-size:12px;letter-spacing:.14em;text-transform:uppercase;cursor:pointer;" +
    "box-shadow:0 0 0 1px #000,0 8px 30px rgba(255,29,29,.22);transition:transform .15s ease,box-shadow .2s ease}" +
    ".lw-gate-launch:hover{transform:translateY(-1px);box-shadow:0 0 0 1px #000,0 10px 34px rgba(255,29,29,.4)}" +
    ".lw-gate-launch:focus-visible{outline:2px solid " + RED + ";outline-offset:3px}" +
    ".lw-gate-heart{width:12px;height:12px;border-radius:50%;background:" + RED + ";box-shadow:0 0 10px " + RED + "}" +
    (reduceMotion ? "" : ".lw-gate-launch .lw-gate-heart{animation:lwGatePulse 1.15s ease-in-out infinite}") +
    ".lw-gate-launch .lw-cnt{color:" + RED + "}" +
    "@keyframes lwGatePulse{0%,100%{transform:scale(1);opacity:.85}50%{transform:scale(1.55);opacity:1}}" +
    ".lw-gate-overlay{position:fixed;inset:0;z-index:9001;display:none;align-items:center;justify-content:center;" +
    "background:rgba(0,0,0,.82);backdrop-filter:blur(3px);padding:16px}" +
    ".lw-gate-overlay.open{display:flex}" +
    ".lw-gate-modal{width:min(560px,100%);max-height:92vh;overflow:auto;background:#000;border:1px solid " + RED + ";" +
    "border-radius:3px;color:#f7f7f7;font-family:'Share Tech Mono',monospace;" +
    "box-shadow:0 0 0 1px #000,0 24px 80px rgba(255,29,29,.28)}" +
    ".lw-gate-head{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:14px 16px;" +
    "border-bottom:1px solid #343434}" +
    ".lw-gate-title{font-family:'Silkscreen','Share Tech Mono',monospace;font-size:13px;letter-spacing:.12em;color:" + RED + "}" +
    ".lw-gate-sub{font-size:10px;letter-spacing:.16em;color:#9b9b9b;text-transform:uppercase;margin-top:3px}" +
    ".lw-gate-close{background:none;border:1px solid #343434;color:#9b9b9b;width:30px;height:30px;border-radius:2px;" +
    "cursor:pointer;font-size:15px;line-height:1}" +
    ".lw-gate-close:hover{color:#f7f7f7;border-color:" + RED + "}" +
    ".lw-gate-body{padding:16px}" +
    ".lw-req{border:1px solid #343434;border-radius:2px;padding:12px;background:#050505}" +
    ".lw-req-top{display:flex;justify-content:space-between;align-items:baseline;gap:10px}" +
    ".lw-req-agent{font-size:11px;letter-spacing:.12em;color:#9b9b9b;text-transform:uppercase}" +
    ".lw-req-risk{font-size:9px;letter-spacing:.14em;text-transform:uppercase;padding:2px 6px;border-radius:2px;border:1px solid #343434}" +
    ".lw-req-risk.high{color:" + RED + ";border-color:" + RED + "}" +
    ".lw-req-risk.med{color:#e0b000;border-color:#6b5500}" +
    ".lw-req-risk.low{color:#9b9b9b}" +
    ".lw-req-action{font-family:'Silkscreen','Share Tech Mono',monospace;font-size:14px;margin:8px 0 6px;color:#f7f7f7;line-height:1.4}" +
    ".lw-req-diff{white-space:pre-wrap;font-size:11px;color:#9b9b9b;line-height:1.5;border-left:2px solid #343434;padding-left:9px}" +
    ".lw-ecg-wrap{margin:16px 0 6px;border:1px solid #343434;border-radius:2px;background:#020202;position:relative}" +
    ".lw-ecg{display:block;width:100%;height:88px}" +
    ".lw-ecg-tag{position:absolute;top:6px;left:8px;font-size:9px;letter-spacing:.16em;color:#9b9b9b;text-transform:uppercase}" +
    ".lw-ecg-bpm{position:absolute;top:6px;right:8px;font-size:10px;letter-spacing:.1em;color:" + RED + "}" +
    ".lw-meter{height:8px;border:1px solid #343434;border-radius:2px;overflow:hidden;background:#000;margin:10px 0 4px}" +
    ".lw-meter-fill{height:100%;width:0%;background:" + RED + ";transition:width .18s ease;box-shadow:0 0 12px " + RED + "}" +
    ".lw-status{font-size:11px;letter-spacing:.08em;color:#9b9b9b;min-height:16px;margin-bottom:12px}" +
    ".lw-status.locked{color:" + RED + "}" +
    ".lw-pad{width:100%;padding:16px;background:#080808;border:1px dashed " + RED + ";border-radius:2px;color:#f7f7f7;" +
    "font-family:'Share Tech Mono',monospace;font-size:12px;letter-spacing:.14em;text-transform:uppercase;cursor:pointer;" +
    "user-select:none;transition:background .1s ease}" +
    ".lw-pad:active{background:#1a0404}" +
    ".lw-pad:focus-visible{outline:2px solid " + RED + ";outline-offset:2px}" +
    ".lw-actions{display:flex;gap:8px;margin-top:14px;flex-wrap:wrap}" +
    ".lw-btn{flex:1 1 auto;min-width:120px;padding:11px 12px;border-radius:2px;cursor:pointer;font-family:'Share Tech Mono',monospace;" +
    "font-size:11px;letter-spacing:.12em;text-transform:uppercase;border:1px solid #343434;background:#000;color:#f7f7f7}" +
    ".lw-btn:focus-visible{outline:2px solid " + RED + ";outline-offset:2px}" +
    ".lw-btn-grant{border-color:" + RED + ";color:" + RED + "}" +
    ".lw-btn-grant:enabled:hover{background:" + RED + ";color:#000}" +
    ".lw-btn:disabled{opacity:.4;cursor:not-allowed}" +
    ".lw-btn-reflex{color:#9b9b9b}" +
    ".lw-btn-reflex:hover{border-color:#e0b000;color:#e0b000}" +
    ".lw-ledger{display:flex;gap:14px;margin-top:16px;padding-top:12px;border-top:1px solid #343434;" +
    "font-size:10px;letter-spacing:.1em;text-transform:uppercase;color:#9b9b9b;flex-wrap:wrap}" +
    ".lw-ledger b{color:#f7f7f7;font-weight:400}" +
    ".lw-ledger .v b{color:" + RED + "}" +
    ".lw-flash{animation:lwFlash .5s ease}" +
    "@keyframes lwFlash{0%{background:#1a0404}100%{background:#050505}}" +
    ".lw-done{text-align:center;padding:8px 0}" +
    ".lw-done h4{font-family:'Silkscreen','Share Tech Mono',monospace;color:" + RED + ";font-size:14px;margin-bottom:8px;letter-spacing:.1em}" +
    ".lw-done p{font-size:11px;color:#9b9b9b;line-height:1.6}";

  var styleEl = document.createElement("style");
  styleEl.id = "lw-gate-style";
  styleEl.textContent = css;
  document.head.appendChild(styleEl);

  // ---- Launcher ----
  var launch = document.createElement("button");
  launch.className = "lw-gate-launch";
  launch.type = "button";
  launch.setAttribute("aria-haspopup", "dialog");
  launch.setAttribute(
    "aria-label",
    "Open the bio-signal approval gate demo. " + REQUESTS.length + " agent requests pending."
  );
  launch.innerHTML =
    '<span class="lw-gate-heart" aria-hidden="true"></span>' +
    '<span>approval gate</span>' +
    '<span class="lw-cnt" aria-hidden="true">[' + REQUESTS.length + ']</span>';
  document.body.appendChild(launch);

  // ---- Overlay + modal ----
  var overlay = document.createElement("div");
  overlay.className = "lw-gate-overlay";
  overlay.innerHTML =
    '<div class="lw-gate-modal" role="dialog" aria-modal="true" aria-labelledby="lw-gate-title">' +
    '<div class="lw-gate-head">' +
    '<div><div class="lw-gate-title" id="lw-gate-title">BIO-SIGNAL APPROVAL GATE</div>' +
    '<div class="lw-gate-sub">emit a real signal before the agent acts</div></div>' +
    '<button class="lw-gate-close" type="button" aria-label="Close approval gate">&times;</button>' +
    "</div>" +
    '<div class="lw-gate-body"></div>' +
    "</div>";
  document.body.appendChild(overlay);

  var body = overlay.querySelector(".lw-gate-body");
  var modal = overlay.querySelector(".lw-gate-modal");
  var closeBtn = overlay.querySelector(".lw-gate-close");

  // ---- ECG canvas state ----
  var ecgCanvas, ecgCtx, ecgData = [], ecgRAF = null, ecgW = 0, ecgH = 0;

  function initEcg(canvas) {
    ecgCanvas = canvas;
    ecgCtx = canvas.getContext("2d");
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var rect = canvas.getBoundingClientRect();
    ecgW = Math.max(1, Math.floor(rect.width));
    ecgH = Math.max(1, Math.floor(rect.height));
    canvas.width = ecgW * dpr;
    canvas.height = ecgH * dpr;
    ecgCtx.scale(dpr, dpr);
    ecgData = new Array(ecgW).fill(0);
    if (ecgRAF) cancelAnimationFrame(ecgRAF);
    drawEcg();
  }

  function pushBeat() {
    // inject a QRS-like spike at the leading edge over the next few samples
    ecgBeatQueue = 7;
  }
  var ecgBeatQueue = 0;

  function drawEcg() {
    if (!ecgCtx) return;
    // scroll left by 2px worth of samples
    var step = 2;
    for (var s = 0; s < step; s++) {
      ecgData.shift();
      var v = 0;
      if (ecgBeatQueue > 0) {
        // shape a spike: down, big up, down
        var phase = 7 - ecgBeatQueue;
        var shape = [0.1, -0.15, 0.95, -0.35, 0.12, 0.04, 0][phase] || 0;
        v = shape;
        ecgBeatQueue--;
      } else {
        v = (Math.random() - 0.5) * 0.03; // baseline noise
      }
      ecgData.push(v);
    }
    ecgCtx.clearRect(0, 0, ecgW, ecgH);
    ecgCtx.strokeStyle = RED;
    ecgCtx.lineWidth = 1.6;
    ecgCtx.beginPath();
    var mid = ecgH / 2;
    for (var x = 0; x < ecgData.length; x++) {
      var y = mid - ecgData[x] * (ecgH * 0.42);
      if (x === 0) ecgCtx.moveTo(x, y);
      else ecgCtx.lineTo(x, y);
    }
    ecgCtx.stroke();
    if (!reduceMotion) ecgRAF = requestAnimationFrame(drawEcg);
  }

  // ---- Render current request ----
  function currentBpm() {
    if (taps.length < 2) return "-- BPM";
    var span = taps[taps.length - 1] - taps[0];
    var beats = taps.length - 1;
    var bpm = Math.round((beats / (span / 1000)) * 60);
    if (!isFinite(bpm) || bpm <= 0) return "-- BPM";
    return Math.min(bpm, 220) + " BPM";
  }

  function renderRequest() {
    if (queueIndex >= REQUESTS.length) {
      renderDone();
      return;
    }
    locked = false;
    taps = [];
    lastTapAt = 0;
    var r = REQUESTS[queueIndex];
    body.innerHTML =
      '<div class="lw-req">' +
      '<div class="lw-req-top">' +
      '<span class="lw-req-agent">agent: ' + r.agent + " &middot; " + (queueIndex + 1) + "/" + REQUESTS.length + "</span>" +
      '<span class="lw-req-risk ' + r.risk + '">' + r.risk + " risk</span>" +
      "</div>" +
      '<div class="lw-req-action">' + escapeHtml(r.action) + "</div>" +
      '<div class="lw-req-diff">' + escapeHtml(r.diff) + "</div>" +
      "</div>" +
      '<div class="lw-ecg-wrap">' +
      '<span class="lw-ecg-tag">bio-signal</span>' +
      '<span class="lw-ecg-bpm" data-bpm>-- BPM</span>' +
      '<canvas class="lw-ecg" aria-hidden="true"></canvas>' +
      "</div>" +
      '<div class="lw-meter"><div class="lw-meter-fill" data-fill></div></div>' +
      '<div class="lw-status" data-status role="status">tap the pad in a steady rhythm to prove a human is here</div>' +
      '<button class="lw-pad" type="button" data-pad aria-label="Pulse pad — tap repeatedly in rhythm to emit a bio-signal">' +
      "◇ tap to pulse (" + TAP_TARGET + " beats) ◇</button>" +
      '<div class="lw-actions">' +
      '<button class="lw-btn lw-btn-grant" type="button" data-grant disabled>grant permission</button>' +
      '<button class="lw-btn lw-btn-reflex" type="button" data-reflex>reflex approve</button>' +
      '<button class="lw-btn" type="button" data-deny>deny</button>' +
      "</div>" +
      renderLedger();

    initEcg(body.querySelector(".lw-ecg"));
    wireRequest();
  }

  function renderLedger() {
    return (
      '<div class="lw-ledger">' +
      '<span class="v">verified <b data-l-verified>' + ledger.verified + "</b></span>" +
      "<span>reflex <b data-l-reflex>" + ledger.reflex + "</b></span>" +
      "<span>denied <b data-l-denied>" + ledger.denied + "</b></span>" +
      "</div>"
    );
  }

  function updateLedgerDom() {
    var v = body.querySelector("[data-l-verified]");
    var rf = body.querySelector("[data-l-reflex]");
    var d = body.querySelector("[data-l-denied]");
    if (v) v.textContent = ledger.verified;
    if (rf) rf.textContent = ledger.reflex;
    if (d) d.textContent = ledger.denied;
  }

  function wireRequest() {
    var pad = body.querySelector("[data-pad]");
    var grant = body.querySelector("[data-grant]");
    var reflex = body.querySelector("[data-reflex]");
    var deny = body.querySelector("[data-deny]");

    pad.addEventListener("pointerdown", onTap);
    // keyboard support: space/enter on focused pad
    pad.addEventListener("keydown", function (e) {
      if (e.key === " " || e.key === "Enter") {
        e.preventDefault();
        onTap();
      }
    });

    grant.addEventListener("click", function () {
      if (!locked) return;
      ledger.verified++;
      advance("SIGNAL VERIFIED — agent granted permission.");
    });
    reflex.addEventListener("click", function () {
      ledger.reflex++;
      advance("REFLEX APPROVAL — no signal on record. this is the habit Lazyware exists to break.");
    });
    deny.addEventListener("click", function () {
      ledger.denied++;
      advance("DENIED — the agent stands down.");
    });
  }

  function onTap() {
    if (locked) return;
    var now = performance.now();
    if (lastTapAt && now - lastTapAt > TAP_WINDOW) {
      // rhythm broke — restart the streak
      taps = [];
    }
    lastTapAt = now;
    taps.push(now);
    pushBeat();

    var pad = body.querySelector("[data-pad]");
    if (pad) {
      pad.classList.remove("lw-flash");
      // force reflow so the animation can retrigger
      void pad.offsetWidth;
      pad.classList.add("lw-flash");
    }

    var pct = Math.min(100, Math.round((taps.length / TAP_TARGET) * 100));
    var fill = body.querySelector("[data-fill]");
    if (fill) fill.style.width = pct + "%";
    var bpmEl = body.querySelector("[data-bpm]");
    if (bpmEl) bpmEl.textContent = currentBpm();

    var status = body.querySelector("[data-status]");
    if (taps.length >= TAP_TARGET) {
      lockSignal();
    } else if (status) {
      status.textContent =
        "reading… " + taps.length + "/" + TAP_TARGET + " beats captured";
    }
  }

  function lockSignal() {
    locked = true;
    var status = body.querySelector("[data-status]");
    if (status) {
      status.textContent = "◆ SIGNAL LOCKED — intentional heartbeat detected. you may grant permission.";
      status.classList.add("locked");
    }
    var grant = body.querySelector("[data-grant]");
    if (grant) {
      grant.disabled = false;
      grant.focus();
    }
    var fill = body.querySelector("[data-fill]");
    if (fill) fill.style.width = "100%";
  }

  function advance(message) {
    queueIndex++;
    updateLedgerDom();
    if (queueIndex >= REQUESTS.length) {
      renderDone(message);
    } else {
      renderRequest();
      var status = body.querySelector("[data-status]");
      if (status) status.textContent = message;
    }
  }

  function renderDone(lastMessage) {
    if (ecgRAF) cancelAnimationFrame(ecgRAF);
    var total = ledger.verified + ledger.reflex + ledger.denied;
    body.innerHTML =
      '<div class="lw-done">' +
      "<h4>QUEUE CLEARED</h4>" +
      "<p>" +
      (lastMessage ? escapeHtml(lastMessage) + "<br><br>" : "") +
      "You processed <b>" + total + "</b> agent requests.<br>" +
      "<b>" + ledger.verified + "</b> got a verified bio-signal &middot; " +
      "<b>" + ledger.reflex + "</b> were reflex-approved &middot; " +
      "<b>" + ledger.denied + "</b> denied.<br><br>" +
      (ledger.reflex > 0
        ? "Every reflex approval is a diff a machine ran while you were asleep at the wheel. That gap is the whole point."
        : "Zero reflex approvals. Every agent action passed through a real, intentional signal. That is the whole point.") +
      "</p>" +
      "</div>" +
      renderLedger() +
      '<div class="lw-actions"><button class="lw-btn lw-btn-grant" type="button" data-restart>run the queue again</button></div>';
    var restart = body.querySelector("[data-restart]");
    if (restart)
      restart.addEventListener("click", function () {
        queueIndex = 0;
        ledger = { verified: 0, reflex: 0, denied: 0 };
        renderRequest();
      });
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }

  // ---- Open / close ----
  var lastFocus = null;
  function openGate() {
    lastFocus = document.activeElement;
    overlay.classList.add("open");
    renderRequest();
    closeBtn.focus();
    document.addEventListener("keydown", onKeydown);
  }
  function closeGate() {
    overlay.classList.remove("open");
    if (ecgRAF) cancelAnimationFrame(ecgRAF);
    document.removeEventListener("keydown", onKeydown);
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  function onKeydown(e) {
    if (e.key === "Escape") closeGate();
  }

  launch.addEventListener("click", openGate);
  closeBtn.addEventListener("click", closeGate);
  overlay.addEventListener("click", function (e) {
    if (e.target === overlay) closeGate();
  });

  // expose a tiny hook for tests / debugging
  window.lazywareGate = { open: openGate, close: closeGate, ledger: function () { return ledger; } };
})();
