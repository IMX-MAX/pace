import { type FormEvent, startTransition } from "react";

/** Runs a form action without React's reset afterwards, so a refused form keeps what was typed. */
export const submitWith = (action: (form: FormData) => void) => (e: FormEvent<HTMLFormElement>) => {
  if (e.defaultPrevented) return;
  e.preventDefault();
  const form = new FormData(e.currentTarget, (e.nativeEvent as SubmitEvent).submitter);
  startTransition(() => action(form));
};
