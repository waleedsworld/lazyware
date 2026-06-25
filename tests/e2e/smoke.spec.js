// @ts-check
const { test, expect } = require("@playwright/test");

/**
 * The MALE/FEMALE entry gate is a fixed, full-screen overlay driven by the
 * Three.js module script. The cart / registry / nav flows live in a separate
 * inline script that does NOT depend on WebGL or the CDN, so for those flows we
 * dismiss the gate directly instead of waiting on model downloads. The gate
 * itself gets its own dedicated test below.
 */
async function dismissGate(page) {
  await page.evaluate(() => {
    document.body.classList.remove("choice-pending", "model-booting");
    const overlay = document.querySelector(".body-choice");
    if (overlay) overlay.hidden = true;
  });
}

test("landing page loads with the expected hero copy and meta", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveTitle(/Lazyware/i);
  await expect(page.locator(".product-card h1")).toHaveText("AI AGENTS CONTROL YOU NOW");
  await expect(page.locator(".price")).toContainText("agent-control layer");
});

test("the exosuit choice gate is present on first load", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("body")).toHaveClass(/choice-pending/);
  const gate = page.locator(".body-choice");
  await expect(gate).toBeVisible();
  await expect(gate.locator("[data-suit-choice=male]")).toBeVisible();
  await expect(gate.locator("[data-suit-choice=female]")).toBeVisible();
});

test("signal registry seeds render on the public leaderboard", async ({ page }) => {
  await page.goto("/");
  const board = page.locator("#leaderboard-list");
  await expect(board.locator("li")).toHaveCount(2);
  await expect(board).toContainText("diff_reviewer_01");
  await expect(board).toContainText("bio_signal");
  await expect(board.locator("li").first()).toContainText("#1");
});

test("side/nav navigation swaps the active meme page", async ({ page }) => {
  await page.goto("/");
  await dismissGate(page);
  await page.locator('.nav-pills button[data-page="code"]').click();
  await expect(page.locator(".product-card h1")).toHaveText("DIFFS NEED FRICTION");
  await expect(page).toHaveURL(/#code$/);

  await page.locator('.nav-pills button[data-page="chip"]').click();
  await expect(page.locator(".product-card h1")).toHaveText("BIO-SIGNAL PROTOCOL");
  await expect(page).toHaveURL(/#chip$/);
});

test("backing the build adds pledges and updates the cart total", async ({ page }) => {
  await page.goto("/");
  await dismissGate(page);

  const count = page.locator(".cart-count[data-cart-count]");
  const total = page.locator("[data-cart-total]");
  await expect(count).toHaveText("0");
  await expect(total).toHaveText("$0");

  await page.locator(".buy-button").click();
  await expect(count).toHaveText("1");
  await expect(total).toHaveText("$25");
  await expect(page.locator("[data-cart-qty]")).toHaveText("1");

  await page.locator(".buy-button").click();
  await expect(count).toHaveText("2");
  await expect(total).toHaveText("$50");

  // Quantity is persisted to localStorage.
  const stored = await page.evaluate(() => localStorage.getItem("lazywareCartQuantity"));
  expect(stored).toBe("2");
});

test("registry form rejects reserved and malformed submissions", async ({ page }) => {
  await page.goto("/");
  await dismissGate(page);

  const status = page.locator("#registry-status");

  // Reserved / inappropriate name.
  await page.fill('#registry-form input[name="username"]', "official");
  await page.fill('#registry-form input[name="email"]', "dev@example.com");
  await page.fill('#registry-form input[name="password"]', "supersecret");
  await page.locator("#registry-form button[type=submit]").click();
  await expect(status).toContainText(/approval/i);

  // Illegal characters in the username (a space). This passes the input's
  // native minlength/maxlength constraints, so the submit fires and the app's
  // own regex validation is what rejects it.
  await page.fill('#registry-form input[name="username"]', "has spaces");
  await page.fill('#registry-form input[name="email"]', "dev@example.com");
  await page.fill('#registry-form input[name="password"]', "supersecret");
  await page.locator("#registry-form button[type=submit]").click();
  await expect(status).toContainText(/3-24 chars/);

  // No pending entry should have been created by the rejected submissions.
  await expect(page.locator("#approval-list")).toContainText(/QUEUE EMPTY/i);
});

test("valid registration is queued, then approved onto the leaderboard", async ({ page }) => {
  await page.goto("/");
  await dismissGate(page);

  const status = page.locator("#registry-status");
  await page.fill('#registry-form input[name="username"]', "e2e_tester");
  await page.fill('#registry-form input[name="email"]', "e2e@example.com");
  await page.fill('#registry-form input[name="password"]', "supersecret");
  await page.locator("#registry-form button[type=submit]").click();

  await expect(status).toContainText(/Queued/i);
  const pending = page.locator("#approval-list");
  await expect(pending).toContainText("e2e_tester");
  await expect(pending).toContainText("e2e@example.com");

  // Approve it and confirm it moves to the public leaderboard.
  await page.locator("#approval-list [data-approve-user]").click();
  await expect(status).toContainText(/public/i);
  await expect(page.locator("#leaderboard-list")).toContainText("e2e_tester");
  await expect(page.locator("#approval-list")).toContainText(/QUEUE EMPTY/i);
});
