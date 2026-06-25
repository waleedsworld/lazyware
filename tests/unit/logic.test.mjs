import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

/**
 * The core validation / escaping / pricing logic lives inline in index.html.
 * Rather than duplicate it (which would let the copy drift from the real code),
 * we extract the exact source of the pure, DOM-free helpers straight out of
 * index.html and evaluate them. If the source changes, these tests re-read the
 * new version, so they always exercise what actually ships.
 */
const here = dirname(fileURLToPath(import.meta.url));
const indexPath = resolve(here, "../../index.html");
const src = readFileSync(indexPath, "utf8");

function grab(re, label) {
  const match = src.match(re);
  if (!match) {
    throw new Error(
      `Could not extract "${label}" from index.html — did the source change shape?`
    );
  }
  return match[0];
}

const escapeHTMLSrc = grab(/const escapeHTML = [\s\S]*?\}\[char\]\)\);/, "escapeHTML");
const pledgeUnitSrc = grab(/const pledgeUnit = \d+;/, "pledgeUnit");
const blockedNamePartsSrc = grab(/const blockedNameParts = \[[\s\S]*?\];/, "blockedNameParts");
const isNameBlockedSrc = grab(/const isNameBlocked = [\s\S]*?\n {4}\};/, "isNameBlocked");
const validateSrc = grab(/const validateRegistryUser = [\s\S]*?\n {4}\};/, "validateRegistryUser");

const factory = new Function(
  `${escapeHTMLSrc}\n${pledgeUnitSrc}\n${blockedNamePartsSrc}\n${isNameBlockedSrc}\n${validateSrc}\n` +
    "return { escapeHTML, pledgeUnit, blockedNameParts, isNameBlocked, validateRegistryUser };"
);
const { escapeHTML, pledgeUnit, blockedNameParts, isNameBlocked, validateRegistryUser } = factory();

test("escapeHTML neutralizes every HTML-significant character", () => {
  assert.equal(
    escapeHTML(`<img src=x onerror="alert('1')">`),
    "&lt;img src=x onerror=&quot;alert(&#039;1&#039;)&quot;&gt;"
  );
  assert.equal(escapeHTML("a & b"), "a &amp; b");
});

test("escapeHTML leaves ordinary text untouched", () => {
  assert.equal(escapeHTML("diff_reviewer_01"), "diff_reviewer_01");
});

test("pledgeUnit is the $25 pledge increment", () => {
  assert.equal(pledgeUnit, 25);
});

test("blockedNameParts is a non-empty reserved-word list", () => {
  assert.ok(Array.isArray(blockedNameParts) && blockedNameParts.length > 0);
  assert.ok(blockedNameParts.includes("admin"));
});

test("isNameBlocked flags reserved words case-insensitively", () => {
  assert.equal(isNameBlocked("admin"), true);
  assert.equal(isNameBlocked("ADMIN"), true);
  assert.equal(isNameBlocked("lazyware_team"), true);
});

test("isNameBlocked sees through punctuation used to smuggle blocked words", () => {
  // Non-alphanumerics are stripped before the check.
  assert.equal(isNameBlocked("a.d.m.i.n"), true);
  assert.equal(isNameBlocked("r-o-o-t"), true);
});

test("isNameBlocked allows clean names", () => {
  assert.equal(isNameBlocked("diff_reviewer_01"), false);
  assert.equal(isNameBlocked("bio_signal"), false);
});

test("validateRegistryUser accepts a well-formed submission", () => {
  assert.equal(validateRegistryUser("diff_reviewer", "dev@example.com", "supersecret"), "");
});

test("validateRegistryUser rejects usernames outside 3-24 allowed chars", () => {
  assert.match(validateRegistryUser("ab", "dev@example.com", "supersecret"), /3-24 chars/);
  assert.match(validateRegistryUser("has spaces", "dev@example.com", "supersecret"), /3-24 chars/);
  assert.match(
    validateRegistryUser("x".repeat(25), "dev@example.com", "supersecret"),
    /3-24 chars/
  );
});

test("validateRegistryUser blocks reserved/inappropriate names before anything else", () => {
  assert.match(validateRegistryUser("official", "dev@example.com", "supersecret"), /approval/);
});

test("validateRegistryUser rejects malformed emails", () => {
  assert.match(validateRegistryUser("diff_reviewer", "not-an-email", "supersecret"), /Email/);
  assert.match(validateRegistryUser("diff_reviewer", "a@b", "supersecret"), /Email/);
});

test("validateRegistryUser enforces an 8+ character password", () => {
  assert.match(validateRegistryUser("diff_reviewer", "dev@example.com", "short"), /8\+/);
});

test("validateRegistryUser checks username before password", () => {
  // Bad username + bad password should report the username problem first.
  assert.match(validateRegistryUser("ab", "dev@example.com", "x"), /3-24 chars/);
});
