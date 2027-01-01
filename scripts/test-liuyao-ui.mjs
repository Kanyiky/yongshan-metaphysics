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

async function readPreviewRows(page) {
  return page.evaluate(() =>
    [...document.querySelectorAll("#ly-preview .ly-preview-row")].map((row) => ({
      name: row.getAttribute("data-yao-name") || row.querySelector("span")?.textContent || "",
      yao: Number(row.getAttribute("data-yao")),
      current: row.classList.contains("is-current"),
      done: row.classList.contains("is-done"),
      pending: row.classList.contains("is-pending"),
      top: row.getBoundingClientRect().top
    }))
  );
}

async function assertBottomUpPreview(page, doneCount) {
  const rows = await readPreviewRows(page);
  if (rows.length !== 6) throw new Error(`预览爻数不是 6：${rows.length}`);
  const names = rows.map((row) => row.name);
  const expected = ["上爻", "五爻", "四爻", "三爻", "二爻", "初爻"];
  if (names.join(",") !== expected.join(",")) {
    throw new Error(`预览视觉顺序不是上爻在顶、初爻在底：${names.join("、")}`);
  }
  for (let i = 1; i < rows.length; i += 1) {
    if (!(rows[i].top > rows[i - 1].top)) {
      throw new Error(`预览未按自上而下排列：${JSON.stringify(rows)}`);
    }
  }
  const byIndex = Object.fromEntries(rows.map((row) => [row.yao, row]));
  if (byIndex[0].top <= byIndex[5].top) throw new Error("初爻应位于上爻下方");
  for (let i = 0; i < 6; i += 1) {
    const row = byIndex[i];
    if (i < doneCount) {
      if (!row.done) throw new Error(`${row.name} 应已完成`);
    } else if (i === doneCount && doneCount < 6) {
      if (!row.current) throw new Error(`当前应高亮 ${row.name}`);
    } else if (!row.pending) {
      throw new Error(`${row.name} 应仍为未完成`);
    }
  }
}

async function tossOnce(page, index) {
  await page.click("#ly-toss");
  await page.waitForSelector(`#ly-preview [data-yao="${index}"].is-done`);
  await page.waitForTimeout(620);
}

async function shotPreview(page, path) {
  await page.locator("#ly-preview").scrollIntoViewIfNeeded();
  await page.locator("#ly-preview").screenshot({ path });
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

  await page.locator("#ly-preview").scrollIntoViewIfNeeded();
  await assertBottomUpPreview(page, 0);
  await page.screenshot({ path: join(ARTIFACTS, `${prefix}-liuyao-form.png`), fullPage: true });
  await shotPreview(page, join(ARTIFACTS, `${prefix}-liuyao-preview-start.png`));

  await tossOnce(page, 0);
  await tossOnce(page, 1);
  await page.locator("#ly-preview").scrollIntoViewIfNeeded();
  await assertBottomUpPreview(page, 2);
  const afterTwo = await readPreviewRows(page);
  if (!afterTwo[5].done || afterTwo[5].name !== "初爻") throw new Error("第 1 次摇卦应填入最底部初爻");
  if (!afterTwo[4].done || afterTwo[4].name !== "二爻") throw new Error("第 2 次摇卦应填入初爻上方的二爻");
  if (!afterTwo[3].current || afterTwo[3].name !== "三爻") throw new Error("摇完两爻后应高亮三爻");
  if (afterTwo[0].name !== "上爻" || !afterTwo[0].pending) throw new Error("上爻应仍在最顶且未完成");
  await page.screenshot({ path: join(ARTIFACTS, `${prefix}-liuyao-two-lines.png`), fullPage: true });
  await shotPreview(page, join(ARTIFACTS, `${prefix}-liuyao-preview-two-lines.png`));

  for (let i = 2; i < 6; i += 1) {
    await tossOnce(page, i);
  }
  await assertBottomUpPreview(page, 6);
  const preview = await page.locator("#ly-preview").innerText();
  if (!/初爻/.test(preview) || /未完成/.test(preview)) {
    throw new Error(`铜钱摇卦未完成：${preview}`);
  }
  await page.locator("#ly-preview").scrollIntoViewIfNeeded();
  await page.screenshot({ path: join(ARTIFACTS, `${prefix}-liuyao-six-lines.png`), fullPage: true });
  await shotPreview(page, join(ARTIFACTS, `${prefix}-liuyao-preview-six-lines.png`));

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
  const chartNames = await page.locator("#ly-chart-board tbody tr td:first-child").allInnerTexts();
  if (chartNames.join(",") !== "上爻,五爻,四爻,三爻,二爻,初爻") {
    throw new Error(`排盘爻序不是上爻在顶、初爻在底：${chartNames.join("、")}`);
  }
  await page.screenshot({ path: join(ARTIFACTS, `${prefix}-liuyao-report.png`), fullPage: true });

  await page.locator("[data-site-back]:visible").first().click();
  await page.click('[data-method="manual"]');
  const manualNames = await page.locator("#ly-manual .ly-manual-row span:first-child").allInnerTexts();
  if (manualNames.join(",") !== "上爻,五爻,四爻,三爻,二爻,初爻") {
    throw new Error(`手动录入视觉顺序错误：${manualNames.join("、")}`);
  }
  await page.locator("#ly-manual").scrollIntoViewIfNeeded();
  await page.locator("#ly-manual").screenshot({ path: join(ARTIFACTS, `${prefix}-liuyao-manual-order.png`) });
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
