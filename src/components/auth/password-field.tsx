"use client";

import { IconEye, IconEyeOff } from "@tabler/icons-react";
import { useState } from "react";

export function PasswordField({ autoComplete }: { autoComplete: "current-password" | "new-password" }) {
  const [shown, setShown] = useState(false);
  return (
    <div className="input-affix">
      <input className="input" name="password" type={shown ? "text" : "password"} autoComplete={autoComplete} required minLength={8} placeholder="••••••••" />
      <button type="button" className="input-affix__btn" onClick={() => setShown((s) => !s)} aria-label={shown ? "Hide password" : "Show password"} aria-pressed={shown}>
        {shown ? <IconEyeOff size={16} aria-hidden /> : <IconEye size={16} aria-hidden />}
      </button>
    </div>
  );
}
