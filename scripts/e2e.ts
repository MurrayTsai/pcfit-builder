import { createRequire } from "module";

const require = createRequire(import.meta.url);
const { chromium } = require(
  "C:/Users/59173/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core",
);

async function main() {
  const browser = await chromium.launch({
    executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe",
    headless: true,
  });
  const page = await browser.newPage({
    viewport: { width: 1280, height: 900 },
  });

  await page.goto("http://localhost:3000", { waitUntil: "networkidle" });
  await page.screenshot({ path: "screenshots/01-home.png", fullPage: true });

  // 预算：6000 预设
  await page.getByRole("button", { name: "¥6,000" }).click();
  await page.getByRole("button", { name: "下一步" }).click();

  // 用户类型：大学生
  await page.getByRole("button", { name: /大学生/ }).click();
  await page.getByRole("button", { name: "下一步" }).click();

  // 场景：2K 游戏 + 3A 大作
  await page.getByRole("button", { name: /2K 分辨率游戏/ }).click();
  await page.getByRole("button", { name: /3A 大作/ }).click();
  await page.getByRole("button", { name: "生成配置" }).click();

  await page.waitForSelector("text=推荐类型", { timeout: 15000 });
  await page.waitForTimeout(500);
  await page.screenshot({ path: "screenshots/02-result.png", fullPage: true });

  const body = await page.locator("body").innerText();
  const totalMatch = body.match(/整机总价\s*\n\s*¥([\d,]+)/);
  const remainingMatch = body.match(/预算剩余\s*\n\s*¥([\d,]+)/);
  console.log("整机总价:", totalMatch?.[1] ?? "未找到");
  console.log("预算剩余:", remainingMatch?.[1] ?? "未找到");
  for (const key of ["CPU 处理器", "显卡", "主板", "内存", "固态硬盘", "电源", "CPU 散热器", "机箱"]) {
    const idx = body.indexOf(key);
    if (idx >= 0) {
      const line = body.slice(idx, idx + 80).split("\n").filter(Boolean).slice(0, 2).join(" / ");
      console.log(`${key}:`, line);
    }
  }

  // 错误状态：预算过低
  await page.getByRole("button", { name: /重新填写/ }).first().click();
  await page.locator('input[type="number"]').fill("1500");
  await page.getByRole("button", { name: "下一步" }).click();
  await page.getByRole("button", { name: /大学生/ }).click();
  await page.getByRole("button", { name: "下一步" }).click();
  await page.getByRole("button", { name: /2K 分辨率游戏/ }).click();
  await page.getByRole("button", { name: "生成配置" }).click();
  await page.waitForSelector("text=暂时无法生成", { timeout: 15000 });
  console.log("低预算错误提示:", (await page.locator("body").innerText()).includes("至少"));
  await page.screenshot({ path: "screenshots/03-error.png", fullPage: true });

  // 天梯榜
  await page.goto("http://localhost:3000/ladder", { waitUntil: "networkidle" });
  const ladderBody = await page.locator("body").innerText();
  console.log("天梯榜含 CPU 天梯:", ladderBody.includes("CPU 天梯"));
  console.log("天梯榜含 GPU 天梯:", ladderBody.includes("GPU 天梯"));
  console.log("天梯榜含 旗舰:", ladderBody.includes("旗舰"));
  console.log("天梯榜含 锐龙 7 9800X3D:", ladderBody.includes("9800X3D"));
  console.log("天梯榜含 新品价:", ladderBody.includes("新品价"));
  console.log("天梯榜含 估算价:", ladderBody.includes("估算价"));
  console.log("天梯榜显示总条数:", ladderBody.includes("共 990 款"));
  await page.getByRole("button", { name: "全部" }).last().click();
  await page.waitForTimeout(500);
  console.log("切换到全部后含前 100 按钮:", (await page.locator("body").innerText()).includes("前 100"));
  await page.getByRole("button", { name: "GPU 天梯" }).click();
  await page.getByText("共 371 款", { exact: false }).waitFor({ timeout: 15000 });
  const gpuBody = await page.locator("body").innerText();
  console.log("GPU 天梯含 RTX 5090:", gpuBody.includes("RTX 5090"));
  await page.getByRole("button", { name: "只看二手" }).click();
  const usedLadder = await page.locator("body").innerText();
  console.log("只看二手含 二手价:", usedLadder.includes("二手价"));
  await page.screenshot({ path: "screenshots/04-ladder.png", fullPage: true });

  // 二手模式完整流程：3000 元 → 大学生 → CS2 → 接受二手 → 生成
  await page.goto("http://localhost:3000", { waitUntil: "networkidle" });
  await page.waitForTimeout(1000);
  await page.locator('input[type="number"]').fill("3000");
  await page.waitForTimeout(300);
  await page.getByRole("button", { name: "下一步" }).click();
  await page.waitForSelector("text=你属于哪类用户", { timeout: 10000 });
  await page.getByRole("button", { name: /大学生/ }).click();
  await page.getByRole("button", { name: "下一步" }).click();
  await page.waitForSelector("text=你主要用它做什么", { timeout: 10000 });
  await page.getByRole("button", { name: /CS2/ }).click();
  await page.locator("button[aria-pressed]").click();
  await page.getByRole("button", { name: "生成配置" }).click();
  await page.waitForSelector("text=推荐类型", { timeout: 15000 });
  const usedBody = await page.locator("body").innerText();
  console.log("二手模式生成成功:", usedBody.includes("接受二手硬件"));
  console.log("结果含二手参考价:", usedBody.includes("二手参考价"));
  await page.screenshot({ path: "screenshots/05-used-build.png", fullPage: true });

  await browser.close();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
