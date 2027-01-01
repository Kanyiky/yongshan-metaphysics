import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
import { createServer } from "node:http";
import { readFileSync, existsSync, statSync } from "node:fs";
import { extname, join } from "node:path";

const ROOT = new URL("../dist", import.meta.url).pathname;
const ARTIFACTS = "/opt/cursor/artifacts";
mkdirSync(ARTIFACTS, { recursive: true });

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".webp": "image/webp",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
  ".ico": "image/x-icon",
  ".json": "application/json"
};

function startStaticServer() {
  const server = createServer((req, res) => {
    const url = new URL(req.url || "/", "http://127.0.0.1");
    let file = join(ROOT, decodeURIComponent(url.pathname));
    if (url.pathname.endsWith("/")) file = join(file, "index.html");
    if (!existsSync(file) || statSync(file).isDirectory()) {
      res.writeHead(404);
      res.end("not found");
      return;
    }
    res.writeHead(200, { "content-type": MIME[extname(file)] || "application/octet-stream" });
    res.end(readFileSync(file));
  });
  return new Promise((resolve) => {
    server.listen(0, "127.0.0.1", () => {
      resolve({ server, port: server.address().port });
    });
  });
}

async function assertNoOverflow(page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  if (overflow > 1) throw new Error(`横向溢出 ${overflow}px`);
}

async function runViewport(browser, port, viewport, prefix) {
  const context = await browser.newContext({ viewport, locale: "zh-CN" });
  const page = await context.newPage();
  const consoleErrors = [];
  const aiRequests = [];
  page.on("console", (msg) => {
    if (msg.type() === "error") consoleErrors.push(msg.text());
  });
  page.on("pageerror", (error) => consoleErrors.push(String(error)));
  page.on("request", (request) => {
    const url = request.url();
    if (/openai|anthropic|googleapis\.com\/.*generate|x\.ai|grok|claude|gemini/i.test(url)) {
      aiRequests.push(url);
    }
  });

  await page.goto(`http://127.0.0.1:${port}/divination/qimen/`, { waitUntil: "networkidle" });
  await page.waitForSelector("#qm-now-label");
  const nowLabel = await page.locator("#qm-now-label").innerText();
  if (!/当前起局时间/.test(nowLabel)) throw new Error(`未自动读取当前起局时间：${nowLabel}`);
  const zoneLabel = await page.locator("#qm-zone-label").innerText();
  if (!/Asia\/Shanghai/.test(zoneLabel)) throw new Error(`默认时区不是 Asia/Shanghai：${zoneLabel}`);
  await assertNoOverflow(page);
  await page.screenshot({ path: join(ARTIFACTS, `${prefix}-qimen-form.png`), fullPage: true });

  await page.click('[data-topic="career"]');
  await page.click('[data-career="job"]');
  await page.click('[data-career="promotion"]');
  const careerOn = await page.locator('[data-career="promotion"].is-on').count();
  if (careerOn !== 1) throw new Error("事业子项切换失败");
  await page.fill("#qm-question", "这次晋升能否按计划落实");
  await page.click("#qm-submit");
  await page.waitForSelector("#qm-view-result:not([hidden])");
  const headline = await page.locator(".qm-hero-name").innerText();
  if (!/遁/.test(headline) || !/值符/.test(headline)) throw new Error(`首屏核心判断缺失：${headline}`);
  const summary = await page.locator("#qm-summary").innerText();
  if (!/当前起局时间/.test(summary)) throw new Error(`起局摘要缺失：${summary}`);
  const cells = await page.locator("#qm-board .qm-cell").count();
  if (cells !== 9) throw new Error(`九宫不是 9 格：${cells}`);
  await page.click('#qm-board .qm-cell[data-palace="6"]');
  const detail = await page.locator("#qm-board-detail").innerText();
  if (!/乾六宫/.test(detail) || !/八神/.test(detail)) throw new Error(`单宫详情缺失：${detail}`);
  await assertNoOverflow(page);
  await page.screenshot({ path: join(ARTIFACTS, `${prefix}-qimen-result.png`), fullPage: true });

  await page.locator("[data-site-back]:visible").first().click();
  await page.click("#qm-time-more summary");
  await page.locator("#qm-date").evaluate((el) => {
    el.value = "2020-06-08";
    el.dispatchEvent(new Event("input", { bubbles: true }));
    el.dispatchEvent(new Event("change", { bubbles: true }));
  });
  await page.locator("#qm-time").evaluate((el) => {
    el.value = "10:25";
    el.dispatchEvent(new Event("input", { bubbles: true }));
    el.dispatchEvent(new Event("change", { bubbles: true }));
  });
  const customLabel = await page.locator("#qm-now-label").innerText();
  if (!/重新指定的起局时间/.test(customLabel)) throw new Error(`未标明重新指定时间：${customLabel}`);
  await page.click('[data-topic="career"]');
  await page.click('[data-career="job"]');
  await page.fill("#qm-question", "这次求职能否顺利通过面试");
  await page.click("#qm-submit");
  await page.waitForSelector("#qm-view-result:not([hidden])");
  const customSummary = await page.locator("#qm-summary").innerText();
  if (!/重新指定的起局时间/.test(customSummary) || !/阳遁6局/.test(customSummary)) {
    throw new Error(`手动改时间起局不符：${customSummary}`);
  }
  await assertNoOverflow(page);
  await page.screenshot({ path: join(ARTIFACTS, `${prefix}-qimen-custom.png`), fullPage: true });

  await page.locator("[data-site-back]:visible").first().click();
  await page.click("#qm-records summary");
  await page.waitForSelector("#qm-record-list .qm-record");
  const historyText = await page.locator("#qm-record-list").innerText();
  if (!/阳遁6局/.test(historyText)) throw new Error(`历史记录未写入：${historyText}`);
  const stored = await page.evaluate(() => localStorage.getItem("ys_qimen_history_v1"));
  if (!stored) throw new Error("localStorage key ys_qimen_history_v1 为空");
  await page.screenshot({ path: join(ARTIFACTS, `${prefix}-qimen-history.png`), fullPage: true });

  if (consoleErrors.length) throw new Error(`console 报错：${consoleErrors.join(" | ")}`);
  if (aiRequests.length) throw new Error(`出现外部 AI 请求：${aiRequests.join(", ")}`);
  await context.close();
}

const { server, port } = await startStaticServer();
const browser = await chromium.launch({ headless: true });
try {
  await runViewport(browser, port, { width: 1440, height: 900 }, "desktop");
  await runViewport(browser, port, { width: 390, height: 844 }, "mobile");
  console.log("Playwright 桌面与手机验收通过");
} finally {
  await browser.close();
  server.close();
}
