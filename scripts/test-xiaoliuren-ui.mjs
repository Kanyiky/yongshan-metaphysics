import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
import { createServer } from "node:http";
import { readFileSync, existsSync, statSync } from "node:fs";
import { extname, join } from "node:path";

const ROOT = "/agent/repos/yongshan-metaphysics/dist";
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

  await page.goto(`http://127.0.0.1:${port}/divination/xiaoliuren/`, { waitUntil: "networkidle" });
  await page.waitForSelector("#xlr-now-label");
  const nowLabel = await page.locator("#xlr-now-label").innerText();
  if (!/当前起课时刻/.test(nowLabel) || !/本地时区/.test(nowLabel)) {
    throw new Error(`未自动读取当前本地时间：${nowLabel}`);
  }
  const lunarLabel = await page.locator("#xlr-lunar-label").innerText();
  if (!/农历核对/.test(lunarLabel)) throw new Error(`农历核对缺失：${lunarLabel}`);
  const topicButtons = await page.locator("#xlr-topics [data-topic]").count();
  if (topicButtons !== 6) throw new Error(`默认主题不是 6 个：${topicButtons}`);
  await assertNoOverflow(page);
  await page.screenshot({ path: join(ARTIFACTS, `${prefix}-xiaoliuren-form.png`), fullPage: true });

  await page.click('[data-topic="career"]');
  await page.fill("#xlr-question", "这次岗位调整能否顺利落实");
  await page.click("#xlr-submit");
  await page.waitForSelector("#xlr-view-result:not([hidden])");
  const headline = await page.locator(".xlr-hero-name").innerText();
  if (!/^最终落宫 /.test(headline)) throw new Error(`首屏未突出最终落宫：${headline}`);
  const process = await page.locator("#xlr-process").innerText();
  if (!/月宫/.test(process) || !/日宫/.test(process) || !/时宫/.test(process)) {
    throw new Error(`时间起课过程不是月日时三宫：${process}`);
  }
  const palmCount = await page.locator("#xlr-palm .xlr-palace").count();
  if (palmCount !== 6) throw new Error(`掌诀图不是六宫：${palmCount}`);
  const finalCount = await page.locator("#xlr-palm .xlr-palace.is-final").count();
  if (finalCount !== 1) throw new Error("最终落宫未高亮");
  await assertNoOverflow(page);
  await page.screenshot({ path: join(ARTIFACTS, `${prefix}-xiaoliuren-time-result.png`), fullPage: true });

  for (const section of ["01", "02", "03", "04", "05"]) {
    await page.click(`#xlr-section-nav button[data-section="${section}"]`);
    const title = await page.locator("#xlr-chapter h2").innerText();
    if (!title.startsWith(section)) throw new Error(`章节切换失败：${title}`);
  }

  await page.locator("[data-site-back]:visible").first().click();
  await page.click("#xlr-records summary");
  await page.waitForSelector("#xlr-record-list .xlr-record");
  const historyText = await page.locator("#xlr-record-list").innerText();
  if (!/时间起课/.test(historyText)) throw new Error(`历史记录未写入时间起课：${historyText}`);
  const stored = await page.evaluate(() => localStorage.getItem("ys_xiaoliuren_history_v1"));
  if (!stored) throw new Error("localStorage key ys_xiaoliuren_history_v1 为空");
  await page.screenshot({ path: join(ARTIFACTS, `${prefix}-xiaoliuren-history.png`), fullPage: true });

  await page.click('[data-method="number"]');
  await page.fill("#xlr-n1", "8");
  await page.fill("#xlr-n2", "3");
  await page.fill("#xlr-n3", "5");
  await page.selectOption("#xlr-topic-more", "find");
  await page.fill("#xlr-question", "钥匙还能找到吗");
  await page.click("#xlr-submit");
  await page.waitForSelector("#xlr-view-result:not([hidden])");
  const numberHeadline = await page.locator(".xlr-hero-name").innerText();
  if (numberHeadline !== "最终落宫 留连") throw new Error(`数字起课最终落宫不符：${numberHeadline}`);
  const numberProcess = await page.locator("#xlr-process").innerText();
  if (numberProcess !== "第一次留连 → 第二次赤口 → 第三次留连") {
    throw new Error(`数字起课过程不符：${numberProcess}`);
  }
  if (/月宫|日宫|时宫/.test(numberProcess)) throw new Error("数字起课被伪装成月日时");
  await page.click('#xlr-section-nav button[data-section="03"]');
  const chapter3 = await page.locator("#xlr-chapter").innerText();
  if (!/第一次/.test(chapter3) || !/第二次/.test(chapter3) || !/第三次/.test(chapter3) || /月宫|日宫|时宫/.test(chapter3)) {
    throw new Error(`数字起课过程章节不符：${chapter3}`);
  }
  await assertNoOverflow(page);
  await page.screenshot({ path: join(ARTIFACTS, `${prefix}-xiaoliuren-number-result.png`), fullPage: true });

  await page.locator("[data-site-back]:visible").first().click();
  await page.click('[data-method="number"]');
  await page.fill("#xlr-n1", "0");
  await page.fill("#xlr-n2", "3");
  await page.fill("#xlr-n3", "5.5");
  await page.click('[data-topic="other"]');
  await page.click("#xlr-submit");
  const n1Error = await page.locator("#xlr-error-n1").innerText();
  if (!n1Error) throw new Error("数字 0 未被拦截");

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
