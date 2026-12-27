"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { type FormEvent, useEffect, useRef, useState, useSyncExternalStore, useTransition } from "react";
import { createPortal } from "react-dom";
import { addFile } from "@/app/actions/files";
import { saveLog } from "@/app/actions/logs";
import { postPhoto } from "@/app/actions/photos";
import { addTodo } from "@/app/actions/todos";
import { Select } from "@/components/ui/select";
import { Stepper } from "@/components/ui/stepper";
import { useToast } from "@/components/ui/toast";
import { FILE_TYPES, fmtBytes, MAX_FILE_BYTES, WEATHER } from "@/content/worksite";
import { IconAlertCircleFilled, IconFile, IconCamera, IconChecklist, IconClock, IconNote, IconPlus, IconReceipt, IconX } from "@/lib/icons";
import { resizePhoto } from "@/lib/resize-photo";
import { Field } from "./form-dialog";
import { type PanelMode, ReceiptPanel } from "./receipts/receipt-panel";

export type QuickJob = { id: string; label: string; first: string };
type Result = { ok: boolean; error?: string; message?: string };

const EVENT = "pace:quick-add";
const LAST = "pace-last-job";
const CREW = "pace-crew";
const LOST = { ok: false, error: "We couldn't reach Pace. Check your connection and try again." };
const noop = () => () => {};

export const openQuickAdd = () => window.dispatchEvent(new Event(EVENT));

const typing = (t: EventTarget | null) => t instanceof HTMLElement && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));

/** One sheet for everything that happens on site. It opens on the job you're looking at, or the last one you added to. */
export function QuickAdd({ jobs, photos, costs, clock }: { jobs: QuickJob[]; photos: boolean; costs: boolean; clock: "on" | "off" | null }) {
  const path = usePathname();
  const router = useRouter();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<"menu" | "log" | "todo">("menu");
  const [jobId, setJobId] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<PanelMode | null>(null);
  const [crew, setCrew] = useState(2);
  const [, start] = useTransition();
  const sheet = useRef<HTMLDivElement>(null);
  const photo = useRef<HTMLInputElement>(null);
  const scan = useRef<HTMLInputElement>(null);
  const file = useRef<HTMLInputElement>(null);
  const mounted = useSyncExternalStore(noop, () => true, () => false);
  const job = jobs.find((j) => j.id === jobId) ?? jobs[0];

  useEffect(() => {
    const show = () => {
      const here = path.match(/^\/app\/projects\/([^/]+)/)?.[1];
      const known = (id?: string | null) => (jobs.some((j) => j.id === id) ? id! : null);
      setJobId(known(here) ?? known(localStorage.getItem(LAST)) ?? jobs[0]?.id ?? "");
      setCrew(Number(localStorage.getItem(CREW)) || 2);
      setView("menu");
      setError(null);
      setOpen(true);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
      if (e.key.toLowerCase() === "a" && !e.ctrlKey && !e.metaKey && !e.altKey && !typing(e.target) && !document.querySelector("[aria-modal=true][data-open]")) {
        e.preventDefault();
        show();
      }
    };
    window.addEventListener(EVENT, show);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener(EVENT, show);
      window.removeEventListener("keydown", onKey);
    };
  }, [jobs, path]);

  useEffect(() => {
    if (!open) return;
    const t = window.setTimeout(() => !typing(document.activeElement) && sheet.current?.querySelector<HTMLElement>(view === "menu" ? ".qadd__tile, .qadd__new" : "textarea, .qadd__form .input")?.focus(), 60);
    return () => window.clearTimeout(t);
  }, [open, view]);

  function done(message: string) {
    localStorage.setItem(LAST, job.id);
    toast(`${message} · ${job.label}`);
    router.refresh();
  }

  /** Sends each picked file in turn, then closes. Anything refused stays on screen with the reason. */
  function send(list: FileList | null, verb: string, one: (f: File, form: FormData) => Promise<Result>) {
    const files = Array.from(list ?? []);
    if (!files.length) return;
    setError(null);
    start(async () => {
      let sent = 0;
      let failed = false;
      for (const [i, f] of files.entries()) {
        setBusy(files.length > 1 ? `${verb} ${i + 1} of ${files.length}…` : `${verb}…`);
        const form = new FormData();
        form.set("projectId", job.id);
        const r = await one(f, form).catch(() => LOST as Result);
        if (r.ok) sent++;
        else {
          failed = true;
          setError(r.error ?? LOST.error);
        }
      }
      setBusy(null);
      if (sent) done(sent > 1 ? `${sent} added` : "Added");
      if (!failed) setOpen(false);
    });
  }

  const sendPhotos = (l: FileList | null) =>
    send(l, "Posting", async (f, form) => {
      const small = await resizePhoto(f).catch(() => null);
      if (!small) return { ok: false, error: `${f.name} isn't an image we can read.` };
      form.set("photo", small);
      return postPhoto(null, form);
    });

  const sendFiles = (l: FileList | null) =>
    send(l, "Adding", async (f, form) => {
      if (f.size > MAX_FILE_BYTES) return { ok: false, error: `${f.name} is ${fmtBytes(f.size)}. Files can be up to 4 MB.` };
      form.set("kind", "other");
      form.set("file", f);
      return addFile(form);
    });

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    form.set("projectId", job.id);
    setError(null);
    setBusy("Saving…");
    start(async () => {
      const r: Result = await (view === "log" ? saveLog(null, form) : addTodo(job.id, { title: String(form.get("title")), punch: form.get("punch") === "on", assigneeId: null, dueOn: null })).catch(() => LOST);
      setBusy(null);
      if (!r.ok) return setError(r.error ?? LOST.error);
      if (view === "log") localStorage.setItem(CREW, String(form.get("crew")));
      done(view === "log" ? "Today logged" : "To-do added");
      setOpen(false);
    });
  }

  function pick(go: string) {
    if (go === "log" || go === "todo") return setView(go);
    if (go === "clock") return setOpen(false), router.push("/app/hours");
    (go === "photo" ? photo : go === "scan" ? scan : file).current?.click();
  }

  if (!mounted) return null;
  const tiles = [
    ...(clock ? [{ label: clock === "on" ? "Your clock" : "Clock in", note: clock === "on" ? "Take a break or stop" : "Start your hours", icon: IconClock, go: "clock" }] : []),
    ...(photos ? [{ label: "Photo", note: job && `${job.first} sees it`, icon: IconCamera, go: "photo" }] : []),
    ...(costs ? [{ label: "Receipt", note: "Snap it, only you see it", icon: IconReceipt, go: "scan" }] : []),
    { label: "Today's log", note: "What got done", icon: IconNote, go: "log" },
    { label: "To-do", note: "Or a punch list item", icon: IconChecklist, go: "todo" },
    { label: "File", note: "Private until you share", icon: IconFile, go: "file" },
  ];

  return createPortal(
    <>
      <div className="scrim" data-open={open ? "" : undefined} onClick={() => !busy && setOpen(false)} />
      <div ref={sheet} className="dialog qadd" role="dialog" aria-modal="true" aria-label="Add to a job" data-open={open ? "" : undefined} inert={!open}>
        <div className="qadd__head">
          <h3>{view === "log" ? "Today on site" : view === "todo" ? "New to-do" : "Add to a job"}</h3>
          <button type="button" className="icon-btn" aria-label="Close" onClick={() => setOpen(false)}>
            <IconX className="ti" size={16} aria-hidden />
          </button>
        </div>
        {job && <Select value={job.id} onChange={setJobId} aria-label="Job" options={jobs.map((j) => ({ value: j.id, label: j.label }))} />}
        {error && (
          <div className="notice notice--danger" role="alert">
            <IconAlertCircleFilled className="ti" size={16} aria-hidden />
            <span>{error}</span>
          </div>
        )}
        {view === "menu" ? (
          <>
            {job ? (
              <div className="qadd__tiles" aria-busy={Boolean(busy)}>
                {tiles.map(({ label, note, icon: Icon, go }) => (
                  <button key={label} type="button" className="qadd__tile" disabled={Boolean(busy)} onClick={() => pick(go)}>
                    <Icon className="ti" size={20} aria-hidden />
                    <b>{label}</b>
                    <span>{note}</span>
                  </button>
                ))}
              </div>
            ) : (
              <p>Start your first job, then add photos, receipts and logs to it from here.</p>
            )}
            <div className="qadd__foot">
              {busy ? <span role="status">{busy}</span> : (
                <Link className="qadd__new" href="/app/projects/new" onClick={() => setOpen(false)}>
                  <IconPlus className="ti" size={15} aria-hidden />
                  Start a new job
                </Link>
              )}
              <kbd className="kbd">A</kbd>
            </div>
          </>
        ) : (
          <form key={view} className="stack form-stack qadd__form" onSubmit={submit}>
            {view === "log" ? (
              <>
                <Field label="What got done"><textarea className="input" name="work" required maxLength={1200} rows={4} placeholder="Set the uppers and levelled the window wall." /></Field>
                <div className="field-row">
                  <Field label="People on site"><Stepper name="crew" min={0} max={99} defaultValue={crew} aria-label="People on site" /></Field>
                  <Field label="Weather"><Select name="weather" defaultValue="" aria-label="Weather" options={[{ value: "", label: "Not noted" }, ...WEATHER.map((w) => ({ value: w, label: w }))]} /></Field>
                </div>
                <Field label="Delays"><input className="input" name="delays" maxLength={400} placeholder="Optional" /></Field>
                <label className="share-row"><b>Share with {job?.first}</b><input type="checkbox" className="switch-input" name="shared" /></label>
              </>
            ) : (
              <>
                <Field label="What needs doing"><input className="input" name="title" required maxLength={160} placeholder="Order the hood vent" /></Field>
                <label className="share-row"><b>Put it on the punch list</b><input type="checkbox" className="switch-input" name="punch" /></label>
              </>
            )}
            <div className="dialog__footer">
              <button type="button" className="btn btn--outline" onClick={() => setView("menu")}>Back</button>
              <button type="submit" className="btn btn--primary" disabled={Boolean(busy)}>{busy ?? (view === "log" ? "Save log" : "Add to-do")}</button>
            </div>
          </form>
        )}
        <input ref={photo} type="file" accept="image/*" multiple hidden aria-label="Photos" onChange={(e) => { sendPhotos(e.target.files); e.target.value = ""; }} />
        <input ref={file} type="file" multiple hidden aria-label="Files" accept={Object.keys(FILE_TYPES).map((e) => `.${e}`).join(",")} onChange={(e) => { sendFiles(e.target.files); e.target.value = ""; }} />
        <input ref={scan} type="file" accept="image/jpeg,image/png,image/webp,application/pdf" capture="environment" hidden aria-label="Receipt" onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (!f) return;
          localStorage.setItem(LAST, job.id);
          setOpen(false);
          setReceipt({ kind: "scan", file: f });
        }} />
      </div>
      {job && <ReceiptPanel projectId={job.id} mode={receipt} onClose={() => setReceipt(null)} />}
    </>,
    document.body,
  );
}
