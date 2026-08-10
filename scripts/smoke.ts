import { generateRecommendation } from "@/lib/recommendation/engine";
import { checkCompatibility } from "@/lib/compatibility";
import type { BuildRequest } from "@/types";

const cases: Array<{ name: string; request: BuildRequest }> = [
  {
    name: "6000 大学生 2K + 3A 游戏",
    request: {
      budget: 6000,
      userType: "college_student",
      scenarios: ["gaming_2k", "aa_games"],
      allowUsed: false,
    },
  },
  {
    name: "3000 家庭用户 上网视频（全新）",
    request: {
      budget: 3000,
      userType: "family_user",
      scenarios: ["browsing_video", "office"],
      allowUsed: false,
    },
  },
  {
    name: "3000 家庭用户 上网视频（接受二手）",
    request: {
      budget: 3000,
      userType: "family_user",
      scenarios: ["browsing_video", "office"],
      allowUsed: true,
    },
  },
  {
    name: "4000 大学生 CS2（全新）",
    request: {
      budget: 4000,
      userType: "college_student",
      scenarios: ["cs2"],
      allowUsed: false,
    },
  },
  {
    name: "8000 AI 用户 本地大模型 + AI 绘图",
    request: {
      budget: 8000,
      userType: "ai_user",
      scenarios: ["local_llm", "ai_drawing"],
      allowUsed: false,
    },
  },
  {
    name: "10000 视频剪辑 Premiere",
    request: {
      budget: 10000,
      userType: "video_editor",
      scenarios: ["premiere", "3d_modeling"],
      allowUsed: false,
    },
  },
  {
    name: "3000 大学生 CS2（接受二手）",
    request: {
      budget: 3000,
      userType: "college_student",
      scenarios: ["cs2"],
      allowUsed: true,
    },
  },
  {
    name: "10000 程序员 编程 + 上网",
    request: {
      budget: 10000,
      userType: "programmer",
      scenarios: ["coding", "browsing_video"],
      allowUsed: false,
    },
  },
  {
    name: "12000 设计师 AI 绘图 + PS（接受二手）",
    request: {
      budget: 12000,
      userType: "designer",
      scenarios: ["ai_drawing", "photoshop"],
      allowUsed: true,
    },
  },
  {
    name: "15000 4K 游戏 + 3A",
    request: {
      budget: 15000,
      userType: "gamer",
      scenarios: ["gaming_4k", "aa_games"],
      allowUsed: false,
    },
  },
  {
    name: "2000 预算过低（接受二手）",
    request: {
      budget: 2000,
      userType: "family_user",
      scenarios: ["browsing_video"],
      allowUsed: true,
    },
  },
];

for (const t of cases) {
  const result = generateRecommendation(t.request);
  console.log(`\n=== ${t.name} ===`);
  if ("message" in result) {
    console.log("ERROR:", result.message, "min:", result.minimumBudget);
    continue;
  }
  console.log("类型:", result.systemLabel);
  console.log(
    "组件:",
    result.selections
      .map((s) => `${s.component.category}:${s.component.id}`)
      .join(", "),
  );
  for (const s of result.selections) {
    console.log(
      `  ${s.slotLabel}: ${s.component.brand} ${s.component.model} ¥${s.component.price}`,
    );
  }
  console.log(`总价: ¥${result.totalPrice}  预算: ¥${result.budget}  剩余: ¥${result.remaining}`);
  const compat = checkCompatibility(
    result.selections.map((s) => s.component),
  );
  console.log("兼容:", compat.ok ? "OK" : "有问题: " + compat.problems.join("; "));
  if (result.warnings.length) {
    console.log("提示:", result.warnings.map((w) => w.message).join(" | "));
  }
}
