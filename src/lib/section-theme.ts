export type SiteSection = "study" | "divination" | "archive";

function normalizePath(pathname: string): string {
  if (!pathname) return "/";
  const trimmed = pathname.split("?")[0]?.split("#")[0] || "/";
  if (trimmed === "/") return "/";
  return trimmed.endsWith("/") ? trimmed : `${trimmed}/`;
}

export function resolveSiteSection(pathname: string): SiteSection | null {
  const path = normalizePath(pathname);

  if (path === "/study/" || path.startsWith("/study/")) return "study";
  if (path === "/divination/" || path.startsWith("/divination/")) return "divination";
  if (
    path === "/library/" ||
    path.startsWith("/library/") ||
    path === "/archive/" ||
    path.startsWith("/archive/") ||
    path === "/classics/" ||
    path.startsWith("/classics/")
  ) {
    return "archive";
  }

  return null;
}
