const DIGITS = ["零", "一", "二", "三", "四", "五", "六", "七", "八", "九"];

export function formatQian(qian: number): string {
  if (!Number.isInteger(qian) || qian < 0) {
    throw new Error("骨重必须是非负整数钱。");
  }
  const liang = Math.floor(qian / 10);
  const rest = qian % 10;
  if (liang === 0) return `${DIGITS[rest]}钱`;
  if (rest === 0) return `${DIGITS[liang]}两`;
  return `${DIGITS[liang]}两${DIGITS[rest]}钱`;
}

export function genderLabel(gender: "male" | "female") {
  return gender === "male" ? "男" : "女";
}
