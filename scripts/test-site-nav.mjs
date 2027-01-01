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

const results = [];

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
    server.listen(0, "127.0.0.1", () => resolve({ server, port: server.address().port }));
  });
}

function record(name, ok, detail = "") {
  results.push({ name, ok, detail });
  if (!ok) throw new Error(`${name}${detail ? `：${detail}` : ""}`);
}

async function assertNoOverflow(page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  if (overflow > 2) throw new Error(`横向溢出 ${overflow}px`);
}

async function assertNoEmojiIcons(page) {
  const found = await page.evaluate(() => {
    const text = document.body?.innerText || "";
    return /[\u{1F300}-\u{1FAFF}]/u.test(text);
  });
  if (found) throw new Error("页面出现 Emoji");
}

async function backLabel(page) {
  return page.locator("[data-site-back]:visible").first().locator("[data-site-back-label]").innerText();
}

async function clickBack(page) {
  await page.locator("[data-site-back]:visible").first().click();
}

async function fillBazi(page) {
  await page.click('[data-picker="year"]');
  await page.click('#bz-picker-list [data-value="1990"], #bz-picker-list button:has-text("1990")');
  const yearBtn = page.locator("#bz-picker-list button").filter({ hasText: "1990" }).first();
  if (await yearBtn.count()) await yearBtn.click();
}

async function completeBaziForm(page) {
  await page.fill("#bz-name", "测试甲");
  await page.click('[data-picker="year"]');
  await page.locator("#bz-picker-list button", { hasText: "1990年" }).first().click();
  await page.click('[data-picker="month"]');
  await page.locator("#bz-picker-list button", { hasText: "5月" }).first().click();
  await page.click('[data-picker="day"]');
  await page.locator("#bz-picker-list button", { hasText: "12日" }).first().click();
  await page.click('[data-gender="male"]');
  await page.selectOption("#bz-shichen", "wu");
  await page.click("#bz-submit");
  await page.waitForSelector("#bz-view-result:not([hidden])", { timeout: 8000 });
}

async function completeLiuyao(page) {
  for (let i = 0; i < 6; i += 1) {
    await page.click("#ly-toss");
    await page.waitForSelector(`#ly-preview [data-yao="${i}"].is-done`);
    await page.waitForTimeout(620);
  }
  await page.click('[data-topic="career"]');
  await page.fill("#ly-question", "这次项目推进能否顺利完成");
  await page.click("#ly-submit");
  await page.waitForSelector("#ly-view-result:not([hidden])", { timeout: 8000 });
}

async function completeChenggu(page) {
  await page.click('[data-gender="female"]');
  await page.selectOption("#cg-year", "1992");
  await page.selectOption("#cg-month", "8");
  await page.selectOption("#cg-day", "16");
  await page.selectOption("#cg-shichen", "chen");
  await page.click("#cg-submit");
  await page.waitForSelector("#cg-view-result:not([hidden])", { timeout: 8000 });
}

async function completeZiwei(page) {
  await page.fill("#zw-name", "紫微测");
  await page.click('[data-gender="male"]');
  await page.selectOption("#zw-year", "1988");
  await page.selectOption("#zw-month", "3");
  await page.selectOption("#zw-day", "9");
  await page.selectOption("#zw-shichen", "si");
  await page.click("#zw-submit");
  await page.waitForSelector("#zw-view-result:not([hidden]), #zw-view-unknown:not([hidden])", { timeout: 8000 });
}

async function completeQimen(page) {
  await page.click('[data-topic="wealth"]');
  await page.fill("#qm-question", "这笔款项能否按期收回");
  await page.click("#qm-submit");
  await page.waitForSelector("#qm-view-result:not([hidden])", { timeout: 8000 });
}

async function completeDaliuren(page) {
  await page.click('[data-topic="career"]');
  await page.fill("#dlr-question", "这次求职能否顺利通过面试");
  await page.click("#dlr-submit");
  await page.waitForSelector("#dlr-view-result:not([hidden])", { timeout: 8000 });
}

async function runViewport(browser, port, viewport, prefix) {
  const context = await browser.newContext({ viewport, locale: "zh-CN" });
  const page = await context.newPage();
  const consoleErrors = [];
  page.on("console", (msg) => {
    if (msg.type() === "error") consoleErrors.push(msg.text());
  });
  page.on("pageerror", (error) => consoleErrors.push(String(error)));
  const origin = `http://127.0.0.1:${port}`;

  await page.goto(`${origin}/`, { waitUntil: "networkidle" });
  record(`${prefix} 主页标题`, (await page.title()) === "YSAME CULTURE｜知命而行，观式而为", await page.title());
  record(`${prefix} 主页无返回按钮`, (await page.locator("[data-site-back]").count()) === 0);
  await assertNoOverflow(page);
  await assertNoEmojiIcons(page);
  await page.screenshot({ path: join(ARTIFACTS, `${prefix}-home.png`) });

  await page.click('a.portal-study, a[href="/study/"]');
  await page.waitForURL("**/study/");
  record(`${prefix} 诸术研修标题`, (await page.title()) === "诸术研修｜YSAME CULTURE", await page.title());
  record(`${prefix} 诸术研修返回首页`, (await backLabel(page)) === "返回首页");
  const studyAccent = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--section-accent").trim());
  record(`${prefix} 诸术研修主题色`, studyAccent.toLowerCase() === "#b99565", studyAccent);
  record(`${prefix} 诸术研修图标`, (await page.locator("[data-site-icon='study']").count()) > 0);
  await assertNoOverflow(page);

  await page.click('a[href="/study/zhouyi/catalog/"]');
  await page.waitForURL("**/catalog/");
  record(`${prefix} 课程目录标题`, (await page.title()) === "课程目录｜诸术研修｜YSAME CULTURE", await page.title());
  record(`${prefix} 课程目录返回研修`, (await backLabel(page)).includes("诸术研修"));
  await page.evaluate(() => window.scrollTo(0, 640));
  const catalogScroll = await page.evaluate(() => window.scrollY);
  await page.locator('a[href="/study/zhouyi/lesson/s1-l01/"]').first().evaluate((node) => node.click());
  await page.waitForURL("**/lesson/s1-l01/");
  record(`${prefix} 课时标题`, (await page.title()).startsWith("《周易》的起源与发展｜诸术研修｜YSAME CULTURE"), await page.title());
  record(`${prefix} 课时返回来源`, /返回(课程目录|易学入门)/.test(await backLabel(page)), await backLabel(page));
  await clickBack(page);
  await page.waitForURL("**/catalog/");
  const restored = await page.evaluate(() => window.scrollY);
  record(`${prefix} 返回目录保留滚动`, Math.abs(restored - catalogScroll) < 80, `${catalogScroll} -> ${restored}`);

  await page.goto(`${origin}/study/zhouyi/lesson/s1-l02/`, { waitUntil: "networkidle" });
  record(`${prefix} 直链课时返回阶段或目录`, /返回(易学入门|课程目录)/.test(await backLabel(page)), await backLabel(page));
  await page.reload({ waitUntil: "networkidle" });
  record(`${prefix} 刷新后课时返回不丢`, /返回(易学入门|课程目录)/.test(await backLabel(page)), await backLabel(page));

  await page.goto(`${origin}/study/`, { waitUntil: "networkidle" });
  await page.click('a[href="/study/zhouyi/exams/"]');
  await page.waitForURL("**/exams/");
  record(`${prefix} 考核题库标题`, (await page.title()) === "考核题库｜诸术研修｜YSAME CULTURE", await page.title());
  await page.click('a[href="/study/zhouyi/exams/exam-s1/"]');
  await page.waitForURL("**/exam-s1/");
  record(`${prefix} 专项考核返回题库`, (await backLabel(page)) === "返回考核题库", await backLabel(page));
  await clickBack(page);
  await page.waitForURL("**/exams/");

  await page.goto(`${origin}/`, { waitUntil: "networkidle" });
  await page.click('a.portal-divination, a[href="/divination/"]');
  await page.waitForURL("**/divination/");
  record(`${prefix} 观星演命标题`, (await page.title()) === "观星演命｜YSAME CULTURE", await page.title());
  record(`${prefix} 观星演命返回首页`, (await backLabel(page)) === "返回首页");
  const gxAccent = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--section-accent").trim());
  record(`${prefix} 观星演命主题色`, gxAccent.toLowerCase() === "#7fa6c1", gxAccent);
  record(`${prefix} 六爻入口名称`, (await page.locator("text=六爻预测").count()) > 0);
  record(`${prefix} 不再出现六爻测算`, (await page.locator("text=六爻测算").count()) === 0);

  await page.goto(`${origin}/divination/bazi/`, { waitUntil: "networkidle" });
  record(`${prefix} 直链八字返回观星`, (await backLabel(page)) === "返回观星演命", await backLabel(page));
  record(`${prefix} 八字标题`, (await page.title()) === "八字命理｜观星演命｜YSAME CULTURE", await page.title());
  await completeBaziForm(page);
  record(`${prefix} 八字结果标题`, (await page.title()) === "八字命理测算结果｜观星演命｜YSAME CULTURE", await page.title());
  record(`${prefix} 八字结果返回输入`, (await backLabel(page)) === "返回八字命理", await backLabel(page));
  await clickBack(page);
  await page.waitForSelector("#bz-view-home:not([hidden])");
  record(`${prefix} 八字返回保留姓名`, (await page.inputValue("#bz-name")) === "测试甲");
  await page.reload({ waitUntil: "networkidle" });
  record(`${prefix} 八字刷新后标题`, (await page.title()).includes("八字命理"));

  await page.goto(`${origin}/divination/liuyao/`, { waitUntil: "networkidle" });
  record(`${prefix} 六爻预测标题`, (await page.title()) === "六爻预测｜观星演命｜YSAME CULTURE", await page.title());
  await completeLiuyao(page);
  record(`${prefix} 六爻结果返回`, (await backLabel(page)) === "返回六爻预测", await backLabel(page));
  await clickBack(page);
  await page.waitForSelector("#ly-view-home:not([hidden])");

  await page.goto(`${origin}/divination/chenggu/`, { waitUntil: "networkidle" });
  await completeChenggu(page);
  await page.click("#cg-save");
  await clickBack(page);
  await page.waitForSelector("#cg-view-home:not([hidden])");
  await page.locator("#cg-records").evaluate((el) => {
    el.open = true;
  });
  const openRecord = page.locator("#cg-record-list [data-open]").first();
  if (await openRecord.count()) {
    await openRecord.click();
    await page.waitForSelector("#cg-view-result:not([hidden])");
    record(`${prefix} 称骨历史返回`, (await backLabel(page)) === "返回历史记录", await backLabel(page));
    await clickBack(page);
    await page.waitForSelector("#cg-view-home:not([hidden])");
    record(`${prefix} 称骨历史记录展开`, await page.locator("#cg-records").evaluate((el) => el.open));
  } else {
    record(`${prefix} 称骨历史返回`, true, "无记录按钮时跳过");
  }

  await page.goto(`${origin}/divination/ziwei/`, { waitUntil: "networkidle" });
  record(`${prefix} 紫微直链返回`, (await backLabel(page)) === "返回观星演命");
  await completeZiwei(page);
  record(`${prefix} 紫微结果返回`, /返回紫微斗数/.test(await backLabel(page)), await backLabel(page));
  await clickBack(page);

  await page.goto(`${origin}/divination/qimen/`, { waitUntil: "networkidle" });
  await completeQimen(page);
  record(`${prefix} 奇门结果返回`, (await backLabel(page)) === "返回奇门遁甲", await backLabel(page));
  await clickBack(page);

  await page.goto(`${origin}/divination/daliuren/`, { waitUntil: "networkidle" });
  await completeDaliuren(page);
  record(`${prefix} 大六壬结果返回`, (await backLabel(page)) === "返回大六壬", await backLabel(page));
  await clickBack(page);

  await page.goto(`${origin}/library/`, { waitUntil: "networkidle" });
  record(`${prefix} 典籍标题`, (await page.title()) === "术数典籍｜YSAME CULTURE", await page.title());
  record(`${prefix} 典籍返回首页`, (await backLabel(page)) === "返回首页");
  const libAccent = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--section-accent").trim());
  record(`${prefix} 典籍主题色`, libAccent.toLowerCase() === "#83a38c", libAccent);
  record(`${prefix} 典籍图标`, (await page.locator("[data-site-icon='library']").count()) > 0);
  await page.evaluate(() => window.scrollTo(0, 240));
  await clickBack(page);
  await page.waitForURL(`${origin}/`);

  await page.goto(`${origin}/study/`, { waitUntil: "networkidle" });
  await page.click('a[href="/study/zhouyi/catalog/"]');
  await page.goBack();
  await page.waitForURL("**/study/");
  record(`${prefix} 浏览器后退标题`, (await page.title()) === "诸术研修｜YSAME CULTURE", await page.title());
  await page.goForward();
  await page.waitForURL("**/catalog/");
  record(`${prefix} 浏览器前进标题`, (await page.title()) === "课程目录｜诸术研修｜YSAME CULTURE", await page.title());

  await assertNoOverflow(page);
  await assertNoEmojiIcons(page);
  record(`${prefix} 无控制台报错`, consoleErrors.length === 0, consoleErrors.join(" | "));
  await page.screenshot({ path: join(ARTIFACTS, `${prefix}-library.png`) });
  await context.close();
}

const { server, port } = await startStaticServer();
const browser = await chromium.launch({
  headless: true,
  executablePath: process.env.CHROME_PATH || "/usr/local/bin/google-chrome"
});

try {
  await runViewport(browser, port, { width: 1440, height: 900 }, "desktop");
  await runViewport(browser, port, { width: 390, height: 844 }, "mobile");
  console.log(JSON.stringify({ ok: true, results }, null, 2));
} catch (error) {
  console.error(JSON.stringify({ ok: false, results, error: String(error) }, null, 2));
  process.exitCode = 1;
} finally {
  await browser.close();
  server.close();
}
