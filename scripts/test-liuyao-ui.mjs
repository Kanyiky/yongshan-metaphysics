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
      const address = server.address();
      resolve({ server, port: address.port });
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

  await page.goto(`http://127.0.0.1:${port}/divination/liuyao/`, { waitUntil: "networkidle" });
  const accent = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--section-accent").trim());
  if (accent.toLowerCase() !== "#7fa6c1") throw new Error(`主题色不是星辰蓝：${accent}`);

  await page.screenshot({ path: join(ARTIFACTS, `${prefix}-liuyao-form.png`), fullPage: true });

  for (let i = 0; i < 6; i += 1) {
    await page.click("#ly-toss");
    await page.waitForTimeout(360);
  }
  const preview = await page.locator("#ly-preview").innerText();
  if (!/初爻/.test(preview) || /未完成/.test(preview)) {
    throw new Error(`铜钱摇卦未完成：${preview}`);
  }

  await page.click('[data-topic="career"]');
  await page.fill("#ly-question", "这次项目推进能否顺利完成");
  await page.click("#ly-submit");
  await page.waitForSelector("#ly-view-result:not([hidden])");
  await page.waitForSelector("#ly-chapter");
  await assertNoOverflow(page);

  for (const chapter of ["01", "02", "03", "04", "05"]) {
    await page.click(`#ly-section-nav button[data-chapter="${chapter}"]`);
    const title = await page.locator("#ly-chapter h2").innerText();
    if (!title.startsWith(chapter)) throw new Error(`章节切换失败：${title}`);
  }

  await page.click("#ly-chart-fold summary");
  await page.waitForSelector("#ly-chart-board table");
  const chartText = await page.locator("#ly-chart-board").innerText();
  if (!/六亲|纳甲|世/.test(chartText) && !/世/.test(chartText)) {
    throw new Error("完整卦盘未展开");
  }
  await page.screenshot({ path: join(ARTIFACTS, `${prefix}-liuyao-report.png`), fullPage: true });

  await page.click("#ly-result-home");
  await page.click('[data-method="manual"]');
  const values = ["9", "8", "7", "8", "7", "6"];
  for (let i = 0; i < 6; i += 1) {
    await page.selectOption(`[data-manual="${i}"]`, values[i]);
  }
  await page.click('[data-topic="career"]');
  await page.fill("#ly-question", "这次项目推进能否顺利完成");
  await page.click("#ly-submit");
  await page.waitForSelector("#ly-view-result:not([hidden])");
  const overview = await page.locator("#ly-chapter").innerText();
  if (!overview.includes("水火既济") || !overview.includes("风山渐")) {
    throw new Error(`案例 B 卦名不符：${overview}`);
  }
  await assertNoOverflow(page);
  await page.screenshot({ path: join(ARTIFACTS, `${prefix}-liuyao-case-b.png`), fullPage: true });

  if (consoleErrors.length) throw new Error(`console 报错：${consoleErrors.join(" | ")}`);
  if (aiRequests.length) throw new Error(`出现外部 AI 请求：${aiRequests.join(", ")}`);
  await context.close();
}

const { server, port } = await startStaticServer();
const browser = await chromium.launch({ headless: true });
try {
  await runViewport(browser, port, { width: 1440, height: 900 }, "desktop");
  await runViewport(browser, port, { width: 393, height: 852 }, "mobile");
  console.log("Playwright 桌面与手机验收通过");
} finally {
  await browser.close();
  server.close();
}
