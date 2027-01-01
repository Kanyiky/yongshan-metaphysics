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

  await page.goto(`http://127.0.0.1:${port}/divination/daliuren/`, { waitUntil: "networkidle" });
  await page.waitForSelector("#dlr-now-label");
  const nowLabel = await page.locator("#dlr-now-label").innerText();
  if (!/当前起课时间/.test(nowLabel)) throw new Error(`未自动读取当前起课时间：${nowLabel}`);
  await assertNoOverflow(page);
  await page.screenshot({ path: join(ARTIFACTS, `${prefix}-daliuren-form.png`), fullPage: true });

  await page.click('[data-topic="career"]');
  await page.fill("#dlr-question", "这次求职能否顺利通过面试");
  await page.click("#dlr-submit");
  await page.waitForSelector("#dlr-view-result:not([hidden])");
  const headline = await page.locator(".dlr-hero-name").innerText();
  if (!/传|克|用|害|星|责|专|吟/.test(headline) && headline.length < 2) {
    throw new Error(`首屏核心判断缺失：${headline}`);
  }
  const summary = await page.locator("#dlr-summary").innerText();
  if (!/当前起课时间/.test(summary)) throw new Error(`起课摘要缺失：${summary}`);
  const sike = await page.locator("#dlr-core .dlr-sike .dlr-card").count();
  const sanchuan = await page.locator("#dlr-core .dlr-sanchuan .dlr-card").count();
  if (sike !== 4) throw new Error(`四课不是 4 张：${sike}`);
  if (sanchuan !== 3) throw new Error(`三传不是 3 张：${sanchuan}`);
  await page.click("#dlr-board-fold summary");
  const cells = await page.locator("#dlr-board .dlr-cell[data-earth]").count();
  if (cells !== 12) throw new Error(`天地盘不是 12 宫：${cells}`);
  await assertNoOverflow(page);
  await page.screenshot({ path: join(ARTIFACTS, `${prefix}-daliuren-result.png`), fullPage: true });

  await page.locator("[data-site-back]:visible").first().click();
  await page.click("#dlr-time-more summary");
  await page.locator("#dlr-date").evaluate((el) => {
    el.value = "2026-03-20";
    el.dispatchEvent(new Event("input", { bubbles: true }));
    el.dispatchEvent(new Event("change", { bubbles: true }));
  });
  await page.locator("#dlr-time").evaluate((el) => {
    el.value = "10:00";
    el.dispatchEvent(new Event("input", { bubbles: true }));
    el.dispatchEvent(new Event("change", { bubbles: true }));
  });
  const customLabel = await page.locator("#dlr-now-label").innerText();
  if (!/重新指定的起课时间/.test(customLabel)) throw new Error(`未标明重新指定时间：${customLabel}`);
  await page.click('[data-topic="wealth"]');
  await page.fill("#dlr-question", "这笔回款能否在本月到位");
  await page.click("#dlr-submit");
  await page.waitForSelector("#dlr-view-result:not([hidden])");
  const customSummary = await page.locator("#dlr-summary").innerText();
  if (!/重新指定的起课时间/.test(customSummary) || !/2026年3月20日/.test(customSummary)) {
    throw new Error(`手动改时间起课不符：${customSummary}`);
  }
  await assertNoOverflow(page);
  await page.screenshot({ path: join(ARTIFACTS, `${prefix}-daliuren-custom.png`), fullPage: true });

  await page.locator("[data-site-back]:visible").first().click();
  await page.click("#dlr-records summary");
  await page.waitForSelector("#dlr-record-list .dlr-record");
  const historyText = await page.locator("#dlr-record-list").innerText();
  if (!/当前起课时间|重新指定的起课时间/.test(historyText)) throw new Error(`历史记录未写入：${historyText}`);
  const stored = await page.evaluate(() => localStorage.getItem("ys_daliuren_history_v1"));
  if (!stored) throw new Error("localStorage key ys_daliuren_history_v1 为空");
  await page.screenshot({ path: join(ARTIFACTS, `${prefix}-daliuren-history.png`), fullPage: true });

  if (consoleErrors.length) throw new Error(`console 报错：${consoleErrors.join(" | ")}`);
  if (aiRequests.length) throw new Error(`出现外部 AI 请求：${aiRequests.join(", ")}`);
  await context.close();
}

const { server, port } = await startStaticServer();
let browser;
try {
  browser = await chromium.launch({ headless: true });
} catch {
  browser = await chromium.launch({ headless: true, executablePath: "/usr/local/bin/google-chrome" });
}
try {
  await runViewport(browser, port, { width: 1440, height: 900 }, "desktop");
  await runViewport(browser, port, { width: 390, height: 844 }, "mobile");
  console.log("Playwright 桌面与手机验收通过");
} finally {
  await browser.close();
  server.close();
}
