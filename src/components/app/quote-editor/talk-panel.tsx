"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Select } from "@/components/ui/select";
import { SidePanel } from "@/components/ui/side-panel";
import { IconMicrophone, IconSquare, IconX } from "@/lib/icons";
import { cents, parseCents } from "@/lib/money";
import { type SpokenLine, spokenLines } from "@/lib/spoken-lines";
import type { ActionResult } from "@/server/result";

const EXAMPLE = "Demo the kitchen for 1800, six pot lights at 150 each, 58 square feet of backsplash tile at 22 a foot, paint the walls for 900";
const BARS = 32;
const LONGEST = 240;

type Written = { said: string; lines: SpokenLine[] };
async function ask(form: FormData): Promise<ActionResult<Written>> {
  try {
    return (await (await fetch("/api/voice", { method: "POST", body: form })).json()) as ActionResult<Written>;
  } catch {
    return { ok: false, error: "We couldn't reach Pace. Check your connection and try again." };
  }
}

/* -- The offer above a draft quote, until it's skipped ------------------------------ */

const SKIP = "pace-talk-skip";
const subscribe = (fn: () => void) => {
  window.addEventListener(SKIP, fn);
  return () => window.removeEventListener(SKIP, fn);
};

export function TalkOffer({ onStart }: { onStart: () => void }) {
  const skipped = useSyncExternalStore(subscribe, () => localStorage.getItem(SKIP) === "1", () => true);
  if (skipped) return null;
  return (
    <div className="talk-offer">
      <span className="talk-offer__mic"><IconMicrophone className="ti" size={20} aria-hidden /></span>
      <span className="talk-offer__text">
        <b>Talk it through</b>
        <span>Walk the room, say what it needs, then fix the prices.</span>
      </span>
      <button type="button" className="btn btn--ghost" onClick={() => (localStorage.setItem(SKIP, "1"), window.dispatchEvent(new Event(SKIP)))}>Skip</button>
      <button type="button" className="btn btn--outline" onClick={onStart}>Start</button>
    </div>
  );
}

/* -- Microphone: its level, and a small recording ------------------------------------------- */

function useMic() {
  const [state, setState] = useState<"idle" | "on" | "denied">("idle");
  const [levels, setLevels] = useState<number[]>(() => Array(BARS).fill(0));
  const [seconds, setSeconds] = useState(0);
  const close = useRef<(() => void) | null>(null);
  const run = useRef(0);
  const tape = useRef<{ rec: MediaRecorder; parts: Blob[] } | null>(null);

  /** Stops listening and hands back what was recorded. */
  const finish = () =>
    new Promise<Blob | null>((done) => {
      const t = tape.current;
      if (!t || t.rec.state === "inactive") return (stop(), done(null));
      t.rec.onstop = () => (stop(), done(new Blob(t.parts, { type: t.rec.mimeType })));
      t.rec.stop();
    });

  /** Stops listening and throws the recording away. */
  const stop = () => {
    run.current++;
    tape.current = null;
    close.current?.();
    close.current = null;
    setState((s) => (s === "on" ? "idle" : s));
    setLevels(Array(BARS).fill(0));
  };

  async function start(onLimit: () => void) {
    const mine = ++run.current;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (mine !== run.current) return stream.getTracks().forEach((t) => t.stop());
      const audio = new AudioContext();
      const meter = audio.createAnalyser();
      meter.fftSize = 512;
      audio.createMediaStreamSource(stream).connect(meter);
      const rec = new MediaRecorder(stream, { audioBitsPerSecond: 32_000 });
      const parts: Blob[] = [];
      rec.ondataavailable = (e) => e.data.size && parts.push(e.data);
      rec.start();
      tape.current = { rec, parts };
      const data = new Uint8Array(meter.fftSize);
      const began = Date.now();
      const tick = window.setInterval(() => {
        meter.getByteTimeDomainData(data);
        const loud = Math.min(1, Math.sqrt(data.reduce((a, v) => a + (v - 128) ** 2, 0) / data.length) / 34);
        setLevels((l) => [...l.slice(1), loud]);
        const now = Math.floor((Date.now() - began) / 1000);
        setSeconds(now);
        if (now >= LONGEST) {
          window.clearInterval(tick);
          onLimit();
        }
      }, 80);
      close.current = () => {
        window.clearInterval(tick);
        stream.getTracks().forEach((t) => t.stop());
        void audio.close();
      };
      setSeconds(0);
      setState("on");
    } catch {
      if (mine === run.current) setState("denied");
    }
  }

  useEffect(() => () => {
    run.current++;
    close.current?.();
  }, []);
  return { state, levels, seconds, start, stop, finish };
}

/* -- The panel: say or type it, check the lines, add them --------------------------------- */

type Row = SpokenLine & { key: number };
type Props = { taxed: boolean; open: boolean; connected: boolean; onClose: () => void; sections: { key: string; title: string }[]; onAdd: (section: string, lines: SpokenLine[]) => void };
let seq = 0;

export function TalkPanel({ taxed, open, connected, onClose, sections, onAdd }: Props) {
  const mic = useMic();
  const [text, setText] = useState("");
  const [rows, setRows] = useState<Row[] | null>(null);
  const [section, setSection] = useState("");
  const [note, setNote] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const asked = useRef(0);
  const [was, setWas] = useState(open);
  if (open !== was) {
    setWas(open);
    if (open) {
      setBusy(false);
      setText("");
      setRows(null);
      setNote(null);
      setSection(sections[0]?.key ?? "new");
    }
  }
  const { stop } = mic;
  const running = mic.state === "on";
  useEffect(() => {
    if (!open && running) stop();
    if (!open) asked.current++;
  }, [open, running, stop]);

  const set = (key: number, patch: Partial<SpokenLine>) => setRows((r) => r!.map((x) => (x.key === key ? { ...x, ...patch } : x)));
  const ready = (rows ?? []).filter((r) => r.description.trim());
  const total = ready.reduce((a, r) => a + Math.round((Number(r.quantity) || 0) * (parseCents(r.price) ?? 0)), 0);

  function show(lines: SpokenLine[]) {
    if (!lines.length) return setNote("Say or type at least one item, like \"six pot lights at 150 each\".");
    setNote(null);
    setRows(lines.map((l) => ({ ...l, key: ++seq })));
  }

  async function write(field: "audio" | "text", from: Blob | string) {
    const mine = ++asked.current;
    setNote(null);
    setBusy(true);
    const form = new FormData();
    form.set(field, from);
    const r = await ask(form);
    if (mine !== asked.current) return;
    setBusy(false);
    if (r.ok) {
      setText(r.data.said);
      return show(r.data.lines);
    }
    // Typed words can still be split up by the plain rules when the model doesn't answer.
    const plain = typeof from === "string" ? spokenLines(from) : [];
    if (plain.length) show(plain);
    else setNote(r.error);
  }

  async function stopTalking() {
    const heard = await mic.finish();
    if (!connected) return setNote("That worked, but speech isn't connected yet, so nothing was written down. The recording wasn't kept.");
    if (heard?.size) void write("audio", heard);
    else setNote("We didn't catch anything. Try again, a little closer to the mic.");
  }

  return (
    <SidePanel
      open={open}
      onClose={onClose}
      width={600}
      title={rows ? "Check the lines" : "Talk it through"}
      sub={rows ? "Nothing is on the quote until you add it." : "Say each item, how many, and the price if you know it."}
      footer={
        rows ? (
          <>
            <span className="t-caption muted" style={{ marginRight: "auto" }}>Total <b className="num" style={{ color: "var(--foreground)" }}>{cents(total)}</b>{taxed && " before tax"}</span>
            <button type="button" className="btn btn--ghost" onClick={() => setRows(null)}>Back</button>
            <button type="button" className="btn btn--primary" disabled={!ready.length} onClick={() => { onAdd(section, ready.map(({ description, quantity, unit, price }) => ({ description, quantity, unit, price }))); onClose(); }}>
              Add {ready.length} {ready.length === 1 ? "line" : "lines"}
            </button>
          </>
        ) : (
          <>
            <button type="button" className="btn btn--ghost" style={{ marginRight: "auto" }} onClick={onClose}>Skip</button>
            <button type="button" className="btn btn--primary" disabled={!text.trim() || running || busy} onClick={() => (connected ? void write("text", text) : show(spokenLines(text)))}>{busy ? "Writing…" : "Write the lines"}</button>
          </>
        )
      }
    >
      {rows ? (
        <div className="talk-rows">
          <label className="field">
            <span className="field__label">Add to</span>
            <Select value={section} onChange={setSection} aria-label="Add to section" options={[...sections.map((s) => ({ value: s.key, label: s.title || "Untitled" })), { value: "new", label: "A new section" }]} />
          </label>
          {rows.map((r) => (
            <div key={r.key} className="talk-row" data-unpriced={parseCents(r.price) ? undefined : ""}>
              <input className="input" value={r.description} onChange={(e) => set(r.key, { description: e.target.value })} aria-label="Description" maxLength={200} />
              <button type="button" className="icon-btn" aria-label={`Remove ${r.description}`} onClick={() => setRows((all) => all!.filter((x) => x.key !== r.key))}><IconX className="ti" size={14} aria-hidden /></button>
              <div className="talk-row__nums">
                <input className="input num" value={r.quantity} onChange={(e) => set(r.key, { quantity: e.target.value })} inputMode="decimal" aria-label="Quantity" />
                <input className="input" value={r.unit} onChange={(e) => set(r.key, { unit: e.target.value })} placeholder="ea" aria-label="Unit" maxLength={16} />
                <input className="input num" value={r.price} onChange={(e) => set(r.key, { price: e.target.value })} inputMode="decimal" placeholder="Needs a price" aria-label="Unit price" />
                <b className="num">{cents(Math.round((Number(r.quantity) || 0) * (parseCents(r.price) ?? 0)))}</b>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="talk">
          <div className="talk__stage" data-on={running ? "" : undefined} data-busy={busy ? "" : undefined}>
            <div className="talk__bars" aria-hidden>{mic.levels.map((l, i) => <i key={i} style={{ height: `${6 + l * 94}%` }} />)}</div>
            <button type="button" className="talk__mic" data-autofocus disabled={busy} aria-label={running ? "Stop and write the lines" : "Start talking"} onClick={() => (running ? void stopTalking() : (setNote(null), void mic.start(() => void stopTalking())))}>
              {running ? <IconSquare className="ti" size={22} aria-hidden /> : <IconMicrophone className="ti" size={26} aria-hidden />}
            </button>
            <span role="status">{running ? `Listening ${Math.floor(mic.seconds / 60)}:${String(mic.seconds % 60).padStart(2, "0")}` : busy ? "Writing the lines…" : "Tap to talk"}</span>
            {connected ? <small>Up to {LONGEST / 60} minutes at a time. The recording isn&apos;t kept.</small> : <small>Preview: this tests your mic, but speech isn&apos;t turned into text yet. Type below, or use your keyboard&apos;s mic.</small>}
          </div>
          {mic.state === "denied" && <div className="notice" role="alert">Pace can&apos;t use your microphone. Allow it in your browser, or type below.</div>}
          {note && <div className="notice" role="status">{note}</div>}
          <label className="field">
            <span className="field__label">What you said</span>
            <textarea className="input" rows={6} value={text} maxLength={4000} onChange={(e) => setText(e.target.value)} placeholder={EXAMPLE} />
          </label>
          <button type="button" className="btn btn--ghost btn--sm self-start" onClick={() => setText(EXAMPLE)}>Try an example</button>
        </div>
      )}
    </SidePanel>
  );
}
