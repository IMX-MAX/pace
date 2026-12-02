import { IconCheck } from "@tabler/icons-react";

/** Numbered progress for multi-step flows; done steps get a check. */
export function Steps({ steps, current }: { steps: string[]; current: number }) {
  return (
    <ol className="steps" aria-label="Progress">
      {steps.map((s, i) => (
        <li key={s} className="steps__item" data-state={i < current ? "done" : i === current ? "current" : "todo"} aria-current={i === current ? "step" : undefined}>
          <span className="steps__dot">{i < current ? <IconCheck className="ti" size={12} aria-hidden /> : i + 1}</span>
          <span className="steps__label">{s}</span>
        </li>
      ))}
    </ol>
  );
}
