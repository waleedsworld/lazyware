/* ==========================================================================
   Lazyware — boot resilience watchdog (classic script, no modules)
   The 3D experience lives in a `type="module"` script that imports Three.js
   from a CDN. If that import fails (offline, CDN down, blocked), or if the
   browser has no WebGL, the module throws before it can clear the
   `model-booting` / boot-loader state — leaving the visitor on a spinner
   forever. This script is a pure-safety net: it reveals the page and shows a
   clear message instead of hanging. It never runs when boot succeeds.
   ========================================================================== */
(function () {
  "use strict";

  var revealed = false;

  function el(sel) {
    return document.querySelector(sel);
  }

  function stillBooting() {
    return document.body && document.body.classList.contains("model-booting");
  }

  // Reveal the underlying page and surface a dismissible failure card.
  function failsafeReveal(reason) {
    if (revealed || !stillBooting()) {
      return;
    }
    revealed = true;

    document.body.classList.remove("model-booting");
    var loader = el(".boot-loader");
    if (loader) {
      loader.hidden = true;
    }

    var status = el("[data-boot-status]");
    if (status) {
      status.textContent = "3D PREVIEW UNAVAILABLE";
    }

    var fb = el(".boot-fallback");
    if (fb) {
      var reasonNode = fb.querySelector("[data-reason]");
      if (reasonNode && reason) {
        reasonNode.textContent = reason;
      }
      fb.classList.add("is-visible");
    }
  }

  // "View the page anyway" — drop the choice gate and show all static content.
  function dismissFallback() {
    var fb = el(".boot-fallback");
    if (fb) {
      fb.classList.remove("is-visible");
    }
    document.body.classList.remove("choice-pending");
    document.body.style.overflow = "auto";
    var choice = el(".body-choice");
    if (choice) {
      choice.hidden = true;
    }
  }

  // Cheap WebGL capability probe (does not create the heavy renderer).
  function hasWebGL() {
    try {
      var canvas = document.createElement("canvas");
      return !!(
        window.WebGLRenderingContext &&
        (canvas.getContext("webgl") || canvas.getContext("experimental-webgl"))
      );
    } catch (e) {
      return false;
    }
  }

  function init() {
    var fb = el(".boot-fallback");
    if (fb) {
      var action = fb.querySelector("[data-dismiss]");
      if (action) {
        action.addEventListener("click", function (event) {
          event.preventDefault();
          dismissFallback();
        });
      }
    }

    // No WebGL → the 3D module cannot succeed. Give it a brief moment in case
    // the probe is wrong under an odd browser, then fall back cleanly.
    if (!hasWebGL()) {
      setTimeout(function () {
        failsafeReveal(
          "Your browser has WebGL disabled, so the 3D exosuit can't render. Everything else on the page still works."
        );
      }, 2000);
    }

    // Fast path: if the 3D module never even started evaluating within a few
    // seconds, its CDN import almost certainly failed (offline / blocked / CDN
    // down). Cross-origin module fetch failures aren't reliably observable via
    // error events, so we poll a flag the module sets on its first line.
    var startCheckAt = Date.now();
    var moduleWatch = setInterval(function () {
      if (window.__lazywareModuleStarted || revealed) {
        clearInterval(moduleWatch);
        return;
      }
      if (Date.now() - startCheckAt > 5000 && stillBooting()) {
        clearInterval(moduleWatch);
        failsafeReveal(
          "The 3D engine couldn't be reached — it may be your connection or a blocked script. The rest of Lazyware is ready below."
        );
      }
    }, 500);

    // Hard watchdog: even if the module started, the large models could stall.
    // Generous window before we declare the boot stalled. Only fires if nothing
    // cleared model-booting.
    setTimeout(function () {
      failsafeReveal(
        "The 3D preview took too long to load — it may be your connection or a blocked script. The rest of Lazyware is ready below."
      );
    }, 18000);
  }

  // If the Three.js module import (or the module body) errors out, react fast
  // instead of waiting the full watchdog interval.
  function onModuleFailure(detail) {
    var text = String(detail || "").toLowerCase();
    if (
      text.indexOf("three") !== -1 ||
      text.indexOf("module") !== -1 ||
      text.indexOf("import") !== -1 ||
      text.indexOf("webgl") !== -1 ||
      text.indexOf("dynamically imported") !== -1
    ) {
      setTimeout(function () {
        failsafeReveal(
          "The 3D engine failed to load. The rest of Lazyware is ready below."
        );
      }, 2500);
    }
  }

  window.addEventListener(
    "error",
    function (event) {
      // Script/link resource errors don't carry a message; use the src.
      var target = event.target;
      if (target && (target.tagName === "SCRIPT" || target.tagName === "LINK")) {
        onModuleFailure(target.src || target.href);
      } else if (event.message) {
        onModuleFailure(event.message);
      }
    },
    true
  );

  window.addEventListener("unhandledrejection", function (event) {
    var reason = event && event.reason;
    onModuleFailure((reason && (reason.message || reason)) || "");
  });

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
