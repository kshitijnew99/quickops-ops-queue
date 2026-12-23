import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdtempSync, mkdirSync, existsSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { once } from "node:events";
import { createServer } from "node:net";

const directory = mkdtempSync(join(tmpdir(), "quickops-browser-"));
const portProbe = createServer();
await new Promise((resolve, reject) => { portProbe.once("error", reject); portProbe.listen(0, "127.0.0.1", resolve); });
const port = portProbe.address().port;
await new Promise(resolve => portProbe.close(resolve));
const origin = `http://127.0.0.1:${port}`;
let server;
let browser;
let logs = "";
async function start() {
  server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "--hostname", "127.0.0.1", "--port", String(port)], {
    cwd: process.cwd(), windowsHide: true,
    env: { ...process.env, QUICKOPS_DB_PATH: join(directory, "queue.sqlite"), NEXT_TELEMETRY_DISABLED: "1" },
    stdio: ["ignore", "pipe", "pipe"],
  });
  server.stdout.on("data", chunk => { logs += chunk; });
  server.stderr.on("data", chunk => { logs += chunk; });
  for (let attempt = 0; attempt < 100; attempt++) {
    if (server.exitCode !== null) throw new Error(`Server exited: ${logs}`);
    try { if ((await fetch(`${origin}/api/queue`)).ok) return; } catch {}
    await new Promise(resolve => setTimeout(resolve, 200));
  }
  throw new Error(`Server did not start: ${logs}`);
}
async function stop() {
  if (server && server.exitCode === null) {
    const stopped = once(server, "exit");
    server.kill();
    await stopped;
  }
}
async function snapshot() { return (await fetch(`${origin}/api/queue`)).json(); }
try {
  await start();
  assert.equal((await snapshot()).requests.length, 9);
  for (const [body, contentType, status] of [["{", "application/json", 400], [JSON.stringify({ title: "x" }), "application/json", 400], ["hello", "text/plain", 415]]) {
    const response = await fetch(`${origin}/api/requests`, { method: "POST", headers: { "Content-Type": contentType }, body });
    assert.equal(response.status, status);
    assert.ok((await response.json()).error);
  }
  const edge = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
  browser = await chromium.launch({ headless: true, ...(existsSync(edge) ? { executablePath: edge } : {}) });
  const page = await browser.newPage({ viewport: { width: 1440, height: 1100 }, deviceScaleFactor: 1 });
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  page.setDefaultTimeout(6000);
  function holdResponse(path) {
    let release;
    const gate = new Promise(resolve => { release = resolve; });
    return page.route(path, async route => {
      await gate;
      await route.continue();
    }, { times: 1 }).then(() => release);
  }
  const loadQueue = await holdResponse("**/api/queue");
  await page.goto(origin);
  await page.locator(".loading-agent").first().waitFor();
  assert.equal(await page.locator("tbody .placeholder").count(), 25);
  loadQueue();
  await page.getByText("Production API timeout", { exact: true }).waitFor();
  assert.equal(await page.locator("tbody tr").count(), 9);
  await page.evaluate(() => document.fonts.ready);
  assert.equal(await page.evaluate(() => document.fonts.check('14px Manrope')), true);
  assert.equal(await page.evaluate(() => performance.getEntriesByType('resource').some(r => !r.name.startsWith(location.origin))), false, 'Assets must load locally');
  const contrastFailures = await page.evaluate(() => {
    const style = getComputedStyle(document.documentElement);
    const luminance = token => {
      const hex = style.getPropertyValue(token).trim().slice(1);
      const channels = [0, 2, 4].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4);
      return channels[0] * .2126 + channels[1] * .7152 + channels[2] * .0722;
    };
    const pairs = [
      ['--text-primary', '--surface-muted', 4.5], ['--text-secondary', '--surface-muted', 4.5],
      ['--text-tertiary', '--surface-muted', 4.5], ['--action-text', '--action-bg', 4.5],
      ['--action-text', '--action-hover', 4.5], ['--action-text', '--action-active', 4.5],
      ['--success-text', '--success-bg', 4.5], ['--warning-text', '--warning-bg', 4.5],
      ['--error-text', '--error-bg', 4.5], ['--info-text', '--info-bg', 4.5],
      ['--focus', '--selected-bg', 4.5], ['--focus', '--surface-muted', 3],
      ['--border-control', '--surface-muted', 3], ['--border-control', '--surface-raised', 3],
    ];
    return pairs.filter(([a, b, min]) => (Math.max(luminance(a), luminance(b)) + .05) / (Math.min(luminance(a), luminance(b)) + .05) < min);
  });
  assert.deepEqual(contrastFailures, [], 'Semantic color pairs must meet contrast thresholds');
  await page.keyboard.press('Tab');
  assert.equal(await page.locator('.skip-link').evaluate(el => el === document.activeElement && getComputedStyle(el).outlineStyle === 'solid'), true);
  await page.keyboard.press('Enter');
  assert.equal(await page.locator('main').evaluate(el => el === document.activeElement), true);
  await page.keyboard.press('Tab');
  assert.equal(await page.getByRole('button', { name: 'New request' }).evaluate(el => el === document.activeElement), true);
  await page.keyboard.press('Space');
  assert.equal(await page.getByLabel('Request title', { exact: true }).evaluate(el => el === document.activeElement), true);
  await page.getByRole('heading', { level: 1 }).click();
  mkdirSync("docs", { recursive: true });
  async function settle() {
    await page.evaluate(async () => {
      await Promise.all(document.getAnimations().filter(a => a.effect.getTiming().iterations !== Infinity).map(a => a.finished.catch(() => {})));
      window.scrollTo(0, 0);
    });
  }
  await settle();
  assert.equal(await page.locator(".summary-ring").count(), 3);
  assert.equal(await page.locator(".capacity-spotlight > small").innerText(), "100% of capacity free");
  await page.screenshot({ path: "docs/queue-initial.png", fullPage: true });
  const assign = await holdResponse("**/api/assign");
  await page.getByRole("button", { name: "Run assignment" }).click();
  assert.ok(await page.getByRole("button", { name: "Assigning" }).isDisabled());
  assert.ok(await page.getByRole("button", { name: "Add to queue" }).isDisabled());
  assign();
  await page.getByRole("status").filter({ hasText: "6 requests assigned" }).waitFor();
  await page.getByText("No matching skill", { exact: true }).waitFor();
  await page.getByRole("button", { name: "Run complete" }).waitFor();
  await settle();
  assert.deepEqual(await page.getByRole("progressbar").evaluateAll(bars => bars.map(bar => bar.getAttribute("aria-valuenow"))), ["4","5","2"]);
  await page.getByRole("button", { name: "Dismiss notification" }).click();
  await page.locator(".toast").waitFor({state:"hidden"});
  await page.getByRole("button", { name: "Run assignment" }).waitFor();
  assert.deepEqual(await page.locator(".metric > small").allTextContents(),
    ["All priorities", "67% of requests", "33% of requests", "8% of capacity free"]);
  await page.locator(".metrics").screenshot({ path: "docs/queue-summary.png" });
  await page.screenshot({ path: "docs/queue-desktop.png", fullPage: true });
  const assigned = await snapshot();
  const responses = await Promise.all([1, 2].map(() => fetch(`${origin}/api/assign`, { method: "POST" }).then(r => r.json())));
  assert.deepEqual(responses.map(r => r.assignedCount), [0, 0]);
  assert.deepEqual(await snapshot(), assigned);
  await page.getByRole("combobox", { name: "Filter priority" }).selectOption("1");
  assert.equal(await page.locator("tbody tr").count(), 3);
  await page.getByRole("combobox", { name: "Filter assignment" }).selectOption("unassigned");
  assert.equal(await page.locator("tbody tr").count(), 1);
  await page.getByRole("combobox", { name: "Filter priority" }).selectOption("all");
  await page.getByRole("combobox", { name: "Filter assignment" }).selectOption("all");
  await page.getByRole("textbox", { name: "Search requests" }).fill("zzzzzz");
  await page.locator(".empty").filter({ hasText: "No requests match these filters." }).waitFor();
  await page.getByRole("button", { name: "Clear filters" }).click();
  assert.equal(await page.locator("tbody tr").count(), 9);
  await page.getByLabel("Request title", { exact: true }).fill("Browser-created data task");
  await page.getByLabel("Required skill", { exact: true }).selectOption("data");
  await page.getByRole("button", { name: "Add to queue" }).click();
  await page.getByText("Browser-created data task", { exact: true }).waitFor();
  await page.getByRole("button", { name: "Added" }).waitFor();
  await page.locator(".toast .check-stroke").waitFor({state:"attached"});
  assert.equal(await page.locator("tbody tr").count(), 10);
  await page.getByRole("button", { name: "Run assignment" }).click();
  await page.getByRole("status").filter({ hasText: "1 request assigned" }).waitFor();
  const persisted = await snapshot();
  const added = persisted.requests.find(r => r.title === "Browser-created data task");
  assert.equal(added.assignedAgentId, "A3");
  for (const old of assigned.requests.filter(r => r.assignedAgentId)) assert.equal(persisted.requests.find(r => r.id === old.id).assignedAgentId, old.assignedAgentId);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  assert.equal(await page.locator(".capacity-spotlight > small").innerText(), "0% of capacity free");
  assert.ok(await page.locator(".capacity-track > div, .summary-ring circle").evaluateAll(nodes =>
    nodes.every(el => getComputedStyle(el).transitionDuration === "0s")));
  assert.equal(await page.locator(".toast").evaluate(el => getComputedStyle(el).animationName), "none");
  assert.equal(await page.getByRole('button', { name: 'New request' }).evaluate(el => getComputedStyle(el).transitionDuration), '0s');
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.getByRole("img", { name: "QuickOps" }).evaluate(img => img.decode());
  await page.screenshot({ path: "docs/queue-mobile.png", fullPage: true });
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, "Page must not overflow horizontally");
  await page.getByRole("button", { name: "New request" }).click();
  assert.equal(await page.getByLabel("Request title", { exact: true }).evaluate(el => el === document.activeElement), true);
  await page.setViewportSize({ width: 320, height: 844 });
  const originalTitle = await page.locator('.request-title').first().textContent();
  await page.locator('.request-title').first().evaluate(el => { el.textContent = 'x'.repeat(120); });
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, '320px long-content layout must not overflow');
  await page.locator('.request-title').first().evaluate((el, title) => { el.textContent = title; }, originalTitle);
  await page.getByRole('region', { name: 'Request queue, scroll horizontally for more columns' }).focus();
  await page.keyboard.press('ArrowRight');
  await page.waitForFunction(() => document.querySelector('.table-wrap').scrollLeft > 0);
  await stop();
  await start();
  assert.deepEqual(await snapshot(), persisted);
  await page.reload();
  await page.getByText("Browser-created data task", { exact: true }).waitFor();
  await page.route("**/api/queue", route => route.fulfill({status:503,json:{error:"Offline"}}), {times:1});
  await page.getByRole("button", { name: "Run assignment" }).click();
  await page.getByRole("alert").filter({hasText:"Refresh to see"}).waitFor();
  assert.ok(await page.getByRole("button", { name: "Run assignment" }).isDisabled());
  await page.getByRole("button", { name: "Refresh queue" }).click();
  await page.getByText("Browser-created data task", { exact: true }).waitFor();
  assert.ok(await page.getByRole("button", { name: "Run assignment" }).isEnabled());
  assert.deepEqual(errors, []);
  console.log("PASS: API errors, seed data, assignment, concurrent reruns, filters, empty state, create form, mobile layout, browser console, and persistence across server restart.");
  console.log("PASS: token contrast, local Manrope, keyboard skip/focus/activation/scrolling, reduced motion, and 320px long-title layout. Screenshots saved in docs/.");
} finally {
  await browser?.close();
  await stop();
  const resolved = resolve(directory);
  if (resolved.startsWith(resolve(tmpdir()) + "/") || resolved.startsWith(resolve(tmpdir()) + "\\")) rmSync(resolved, { recursive: true, force: true });
}
