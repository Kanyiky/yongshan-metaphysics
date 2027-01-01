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

async function fillChart(page) {
  await page.click('[data-gender="male"]');
  await page.selectOption("#zw-year", "1990");
  await page.selectOption("#zw-month", "5");
  await page.selectOption("#zw-day", "12");
  await page.selectOption("#zw-shichen", "wu");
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

  await page.goto(`http://127.0.0.1:${port}/divination/ziwei/`, { waitUntil: "networkidle" });
  await page.waitForSelector("#zw-form");
  await assertNoOverflow(page);
  await page.screenshot({ path: join(ARTIFACTS, `${prefix}-ziwei-form.png`), fullPage: true });

  await fillChart(page);
  await page.click("#zw-submit");
  await page.waitForSelector("#zw-view-result:not([hidden])");
  const headline = await page.locator(".zw-hero-title").innerText();
  if (!/丁亥命/.test(headline) || !/土五局/.test(headline)) {
    throw new Error(`首屏命盘核心不符：${headline}`);
  }
  const navCount = await page.locator("#zw-section-nav button").count();
  if (navCount !== 7) throw new Error(`七章导航不是 7 个：${navCount}`);
  await assertNoOverflow(page);
  await page.screenshot({ path: join(ARTIFACTS, `${prefix}-ziwei-result.png`), fullPage: true });

  for (const section of ["01", "02", "03", "04", "05", "06", "07"]) {
    await page.click(`#zw-section-nav button[data-section="${section}"]`);
    const title = await page.locator("#zw-chapter h2").innerText();
    if (!title.startsWith(section)) throw new Error(`章节切换失败：${title}`);
  }

  await page.click("#zw-board-fold summary");
  await page.waitForSelector("#zw-board .zw-cell");
  const cellCount = await page.locator("#zw-board .zw-cell").count();
  if (cellCount !== 12) throw new Error(`十二宫不是 12 格：${cellCount}`);
  await page.click('#zw-board .zw-cell[data-branch="11"]');
  const highlighted = await page.locator("#zw-board .zw-cell.is-sanfang").count();
  if (highlighted !== 4) throw new Error(`三方四正高亮不是 4 宫：${highlighted}`);
  const detail = await page.locator("#zw-board-detail").innerText();
  if (!/三方四正/.test(detail) || !/命宫/.test(detail)) {
    throw new Error(`宫位明细缺失：${detail}`);
  }
  await assertNoOverflow(page);
  await page.screenshot({ path: join(ARTIFACTS, `${prefix}-ziwei-board.png`), fullPage: true });

  await page.click("#zw-save");
  await page.locator("[data-site-back]:visible").first().click();
  await page.click("#zw-records summary");
  await page.waitForSelector("#zw-record-list .zw-record");
  const historyText = await page.locator("#zw-record-list").innerText();
  if (!/丁亥命/.test(historyText)) throw new Error(`历史记录未写入：${historyText}`);
  const stored = await page.evaluate(() => localStorage.getItem("ys_ziwei_history_v1"));
  if (!stored) throw new Error("localStorage key ys_ziwei_history_v1 为空");
  await page.screenshot({ path: join(ARTIFACTS, `${prefix}-ziwei-history.png`), fullPage: true });

  await page.click("#zw-hour-unknown");
  await page.click("#zw-submit");
  await page.waitForSelector("#zw-view-unknown:not([hidden])");
  const unknownText = await page.locator("#zw-unknown-box").innerText();
  if (!/缺少时辰将影响命宫、身宫及部分星曜位置/.test(unknownText)) {
    throw new Error(`时辰不详提示缺失：${unknownText}`);
  }
  const resultHidden = await page.locator("#zw-view-result").isHidden();
  if (!resultHidden) throw new Error("时辰不详仍展示了命盘");
  await assertNoOverflow(page);
  await page.screenshot({ path: join(ARTIFACTS, `${prefix}-ziwei-unknown.png`), fullPage: true });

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
