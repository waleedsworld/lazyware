/* =====================================================================
   Lazyware — UI polish behaviours (additive, self-contained)
   - Reveal-on-scroll for the campaign / cart / registry sections.
   - Cart badge "bump" pulse whenever the count changes.
   Everything is defensive: any failure leaves the base site fully usable,
   and content is never left hidden.
   ===================================================================== */
(function () {
  "use strict";

  var reduce =
    window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---- Reveal-on-scroll -------------------------------------------- */
  function initReveal() {
    if (reduce || !("IntersectionObserver" in window)) return;

    var targets = document.querySelectorAll(
      ".era-card, .meme-shot, .meme-panel, .registry-panel, .registry-board, .cart-ledger, .cart-side, .meme-callout"
    );
    if (!targets.length) return;

    targets.forEach(function (el) {
      el.classList.add("lz-reveal");
    });

    var io = new IntersectionObserver(
      function (entries, obs) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("lz-in");
            obs.unobserve(entry.target);
          }
        });
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 }
    );

    targets.forEach(function (el) {
      io.observe(el);
    });

    /* Failsafe: never leave anything hidden. */
    setTimeout(function () {
      targets.forEach(function (el) {
        el.classList.add("lz-in");
      });
    }, 2200);
  }

  /* ---- Cart badge bump on count change ----------------------------- */
  function initCartBump() {
    if (reduce || !("MutationObserver" in window)) return;

    var badges = document.querySelectorAll("[data-cart-count]");
    if (!badges.length) return;

    badges.forEach(function (badge) {
      var last = badge.textContent;
      var mo = new MutationObserver(function () {
        if (badge.textContent === last) return;
        last = badge.textContent;
        badge.classList.remove("lz-bump");
        /* reflow so the animation can restart */
        void badge.offsetWidth;
        badge.classList.add("lz-bump");
      });
      mo.observe(badge, { childList: true, characterData: true, subtree: true });
      badge.addEventListener("animationend", function () {
        badge.classList.remove("lz-bump");
      });
    });
  }

  function boot() {
    try {
      initReveal();
    } catch (e) {
      /* reveal must never hide content on error */
      document.querySelectorAll(".lz-reveal").forEach(function (el) {
        el.classList.add("lz-in");
      });
    }
    try {
      initCartBump();
    } catch (e) {
      /* non-critical */
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
