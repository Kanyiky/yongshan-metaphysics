export function $(selector: string, root: ParentNode = document) {
  return root.querySelector(selector) as HTMLElement | null;
}

export function $all(selector: string, root: ParentNode = document) {
  return Array.from(root.querySelectorAll(selector)) as HTMLElement[];
}

export function genderLabel(gender: string) {
  if (gender === "male") return "男";
  if (gender === "female") return "女";
  return "未选择";
}

export function elementClass(element: string) {
  return `bz-${element}`;
}
