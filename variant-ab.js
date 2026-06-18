/*
 * Lazyware hero A/B variant toggle.
 *
 * Self-contained, no dependencies. Activated with ?variant=b in the URL
 * (also persisted to localStorage so the choice survives navigation).
 *
 *   Variant A (default) — the shipped hero: "AI AGENTS CONTROL YOU NOW",
 *     two-column CTA grid, thin red left accent.
 *   Variant B           — a distinct headline + stacked, action-first layout
 *     with a single dominant primary CTA and a full-width top accent bar.
 *
 * The script only ADDS behaviour; it does not remove or rewrite the base
 * markup, so Variant A is untouched when the flag is absent.
 */
(function () {
  "use strict";

  var KEY = "lazyware:variant";

  // Resolve the active variant: URL param wins, then remembered choice.
  function resolveVariant() {
    var params = new URLSearchParams(window.location.search);
    var q = (params.get("variant") || "").toLowerCase();
    if (q === "a" || q === "b") {
      try { localStorage.setItem(KEY, q); } catch (e) {}
      return q;
    }
    try {
      var saved = (localStorage.getItem(KEY) || "").toLowerCase();
      if (saved === "a" || saved === "b") return saved;
    } catch (e) {}
    return "a";
  }

  // Variant B copy — deliberately distinct headline + CTA voice.
  var COPY_B = {
    headline: "STOP LETTING AI SHIP WHILE YOU SLEEP",
    stars: "A $2 GATE BETWEEN THE AGENT AND YOUR CODEBASE",
    body:
      "Your agent already has commit rights. Lazyware forces one honest, " +
      "physical yes before the machine acts — no more sleepwalking approvals.",
    price: "open hardware · build it this weekend for the price of lunch",
    primaryCta: "Claim your checkpoint →"
  };

  var STYLE_ID = "variant-b-style";
  var STYLE_B =
    '.variant-b .product-card{' +
    '  width:420px;min-height:264px;padding:24px 28px 26px;' +
    '  background:#010101;' +
    '  box-shadow:inset 0 0 0 1px rgba(255,255,255,.1),inset 0 4px 0 var(--red);' +
    '}' +
    '.variant-b .product-card h1{font-size:22px;line-height:1.02;margin:6px 0 11px;}' +
    '.variant-b .product-card .stars{font-size:12px;color:var(--red);letter-spacing:.4px;}' +
    '.variant-b .product-card p{width:352px;font-size:12px;line-height:1.3;}' +
    '.variant-b .cta-row{grid-template-columns:1fr;width:352px;gap:7px;}' +
    '.variant-b .cta-row .buy-button{' +
    '  grid-column:1/-1;min-height:44px;font-size:13px;letter-spacing:.5px;' +
    '  background:var(--red);color:#fff;border-color:var(--red);' +
    '}' +
    /* secondary links collapse into a single quiet row under the primary CTA */
    '.variant-b .cta-row .secondary-strip{' +
    '  display:flex;flex-wrap:wrap;gap:6px 12px;margin-top:2px;' +
    '}' +
    '.variant-b .cta-row .secondary-strip a{' +
    '  min-height:0;padding:0;border:0;background:none;' +
    '  font-size:10px;color:var(--muted);text-decoration:underline;' +
    '}' +
    '.variant-b .cta-row .secondary-strip a:hover{color:#f7f7f7;}' +
    /* floating switcher */
    '.variant-switch{position:fixed;left:14px;bottom:14px;z-index:40;' +
    '  display:flex;gap:4px;font-family:var(--display-font,monospace);font-size:9px;}' +
    '.variant-switch a{padding:4px 8px;border:1px solid var(--line,#343);' +
    '  color:var(--muted,#9b9b9b);text-decoration:none;background:rgba(0,0,0,.6);}' +
    '.variant-switch a.active{color:#fff;border-color:var(--red,#ff1d1d);}';

  function injectStyle() {
    if (document.getElementById(STYLE_ID)) return;
    var s = document.createElement("style");
    s.id = STYLE_ID;
    s.textContent = STYLE_B;
    document.head.appendChild(s);
  }

  function applyVariantB() {
    var card = document.querySelector(".product-card");
    if (!card) return;
    document.body.classList.add("variant-b");
    document.body.setAttribute("data-variant", "b");

    var h1 = card.querySelector("h1");
    if (h1) h1.textContent = COPY_B.headline;
    var stars = card.querySelector(".stars");
    if (stars) stars.textContent = COPY_B.stars;
    var p = card.querySelector("p");
    if (p) p.textContent = COPY_B.body;
    var price = card.querySelector(".price");
    if (price) price.textContent = COPY_B.price;

    var buy = card.querySelector(".buy-button");
    if (buy) buy.textContent = COPY_B.primaryCta;

    // Re-group the secondary CTAs into one quiet strip beneath the primary CTA.
    var row = card.querySelector(".cta-row");
    if (row && !row.querySelector(".secondary-strip")) {
      var strip = document.createElement("div");
      strip.className = "secondary-strip";
      // Everything that isn't the primary buy button becomes secondary.
      Array.prototype.slice.call(row.children).forEach(function (el) {
        if (el === buy) return;
        strip.appendChild(el);
      });
      row.appendChild(strip);
    }
  }

  function addSwitcher(active) {
    if (document.querySelector(".variant-switch")) return;
    var nav = document.createElement("nav");
    nav.className = "variant-switch";
    nav.setAttribute("aria-label", "Hero A/B variant");
    ["a", "b"].forEach(function (v) {
      var a = document.createElement("a");
      a.href = "?variant=" + v;
      a.textContent = "VARIANT " + v.toUpperCase();
      if (v === active) a.className = "active";
      nav.appendChild(a);
    });
    document.body.appendChild(nav);
  }

  function boot() {
    var variant = resolveVariant();
    injectStyle();
    if (variant === "b") applyVariantB();
    document.body.setAttribute("data-variant", variant);
    addSwitcher(variant);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
