/** Shared helpers for divination entry forms. No calculation rules live here. */

export const FALLBACK_TIME_ZONE = "Asia/Shanghai";

export function detectLocalTimeZone(): string {
  try {
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (zone) {
      new Intl.DateTimeFormat("en-US", { timeZone: zone }).format(new Date());
      return zone;
    }
  } catch {
    /* use fallback */
  }
  return FALLBACK_TIME_ZONE;
}

export function autosizeTextarea(el: HTMLTextAreaElement, maxHeight = 180) {
  el.style.height = "auto";
  el.style.height = `${Math.min(el.scrollHeight, maxHeight)}px`;
}

export function setFieldError(errorId: string, control: HTMLElement | null, message: string) {
  const error = document.getElementById(errorId);
  if (error) error.textContent = message;
  if (control) control.classList.toggle("is-invalid", Boolean(message));
}
