"use client";

import { useEffect } from "react";

type Control = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;

const isControl = (el: EventTarget | null): el is Control =>
  el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement || el instanceof HTMLSelectElement;

function message(el: Control) {
  const v = el.validity;
  const email = el instanceof HTMLInputElement && el.type === "email";
  if (v.valueMissing) return el.dataset.missing ?? (email ? "Enter an email." : "This is required.");
  if (v.typeMismatch) return email ? "Enter a valid email, like you@company.com." : "Check this value.";
  if (v.tooShort && "minLength" in el) return `Use at least ${el.minLength} characters.`;
  if (v.tooLong && "maxLength" in el) return `Keep it under ${el.maxLength} characters.`;
  if (v.rangeUnderflow && "min" in el) return `Use ${el.min} or more.`;
  if (v.rangeOverflow && "max" in el) return `Use ${el.max} or less.`;
  if (v.patternMismatch) return "Check the format.";
  return "Check this value.";
}

const host = (el: Element) => el.closest<HTMLElement>(".field, [data-error-host]");

/** Clears the in-app error on a control, e.g. after a custom picker sets its value. */
export function clearInvalid(el: Element | null) {
  if (!el?.hasAttribute("aria-invalid")) return;
  el.removeAttribute("aria-invalid");
  host(el)?.removeAttribute("data-error");
}

/** Swaps the browser's validation bubbles for the kit's inline field errors, app-wide. */
export function FormGuard() {
  useEffect(() => {
    let focused = false;
    const onInvalid = (e: Event) => {
      if (!isControl(e.target)) return;
      const el = e.target;
      e.preventDefault();
      el.setAttribute("aria-invalid", "true");
      host(el)?.setAttribute("data-error", message(el));
      if (focused) return;
      focused = true;
      queueMicrotask(() => (focused = false));
      const proxyFor = el.closest("[data-proxy-host]")?.querySelector<HTMLElement>("button");
      (proxyFor ?? el).focus();
    };
    const onEdit = (e: Event) => isControl(e.target) && e.target.validity.valid && clearInvalid(e.target);
    document.addEventListener("invalid", onInvalid, true);
    document.addEventListener("input", onEdit, true);
    document.addEventListener("change", onEdit, true);
    return () => {
      document.removeEventListener("invalid", onInvalid, true);
      document.removeEventListener("input", onEdit, true);
      document.removeEventListener("change", onEdit, true);
    };
  }, []);
  return null;
}
