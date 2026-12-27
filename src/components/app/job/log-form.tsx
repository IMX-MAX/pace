"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState, useState } from "react";
import { saveLog } from "@/app/actions/logs";
import { Shot } from "@/components/photos/marks-layer";
import { MentionBox } from "@/components/team/mention-box";
import { DatePicker } from "@/components/ui/date-picker";
import { Stepper } from "@/components/ui/stepper";
import { useToast } from "@/components/ui/toast";
import { WEATHER } from "@/content/worksite";
import { fmtDay } from "@/lib/dates";
import { IconAlertCircleFilled, IconDroplet, IconFlame, IconSunFilled, IconCloud, type Icon, IconSnowflake, IconTemperatureMinus } from "@/lib/icons";
import type { Marks } from "@/lib/marks";
import type { Person } from "@/lib/mentions";
import { submitWith } from "@/lib/submit";
import type { ActionResult } from "@/server/result";
import type { LogItem } from "./money";

const SKY: Record<(typeof WEATHER)[number], Icon> = { Clear: IconSunFilled, Cloudy: IconCloud, Rain: IconDroplet, Snow: IconSnowflake, "Extreme cold": IconTemperatureMinus, "Extreme heat": IconFlame };

type LogFormProps = {
  projectId: string;
  first: string;
  today: string;
  log?: LogItem;
  /** Other days already written up, to point out a second log for the same day. */
  logged: { id: string; day: string }[];
  photos: { id: string; caption: string | null; day: string; marks: Marks | null }[];
  /** Teammates who can be tagged. */
  people: Person[];
};

/** One day on site, on its own page: the writing on the left, the facts of the day on the right. */
export function LogForm({ projectId, first, today, log, logged, photos, people }: LogFormProps) {
  const router = useRouter();
  const toast = useToast();
  const back = `/app/projects/${projectId}?tab=log`;
  const [day, setDay] = useState(log?.day ?? today);
  const [weather, setWeather] = useState(log?.weather ?? "");
  const [work, setWork] = useState(log?.work ?? "");
  const [tell, setTell] = useState("");
  const [delayed, setDelayed] = useState(Boolean(log?.delays));
  const [state, action, pending] = useActionState(async (prev: ActionResult | null, form: FormData) => {
    const r = await saveLog(prev, form).catch((): ActionResult => ({ ok: false, error: "We couldn't reach Pace. Check your connection and try again." }));
    if (r.ok) {
      toast(r.message ?? "Log saved");
      router.push(back);
    }
    return r;
  }, null);
  const twin = logged.find((l) => l.day === day);
  const shots = photos.filter((x) => x.day === day);

  return (
    <form action={action} onSubmit={submitWith(action)} className="daylog">
      <input type="hidden" name="projectId" value={projectId} />
      {log && <input type="hidden" name="logId" value={log.id} />}
      <input type="hidden" name="weather" value={weather} />

      <div className="daylog__main">
        <section className="card">
          <label className="daylog__write">
            <h3>What got done</h3>
            <textarea name="work" required maxLength={1200} rows={9} value={work} onChange={(e) => setWork(e.target.value)} placeholder={"Set the uppers and levelled the window wall.\nPlumber roughed in the island sink."} />
          </label>
          <div className="daylog__count num" data-near={work.length > 1100 ? "" : undefined}>{work.length} / 1,200</div>
        </section>
        <section className="card daylog__delay">
          <label className="share-row"><h3>Something held us up</h3><input type="checkbox" className="switch-input" checked={delayed} onChange={(e) => setDelayed(e.target.checked)} /></label>
          {/* eslint-disable-next-line jsx-a11y/no-autofocus -- it appears because the switch was just turned on */}
          {delayed && <input className="input" name="delays" autoFocus={!log?.delays} required maxLength={400} defaultValue={log?.delays ?? ""} placeholder="Countertop delivery moved to Thursday" aria-label="What held you up" />}
        </section>
        {!log && people.length > 0 && (
          <section className="card daylog__tell">
            <h3>Note to your team</h3>
            <MentionBox name="tell" value={tell} onChange={setTell} people={people} rows={2} label="Note to your team" placeholder={`Type @ to tag someone. ${first} never sees this.`} />
          </section>
        )}
        <section className="card daylog__shots">
          <h3>Photos from {day === today ? "today" : fmtDay(day)}</h3>
          {shots.length ? (
            <div className="log__photos">
              {shots.map((x) => <Shot key={x.id} src={`/api/photos/${x.id}`} alt={x.caption ?? "Site photo"} marks={x.marks} />)}
            </div>
          ) : (
            <p className="muted">None posted for this day. Photos you post on the job show up here by date.</p>
          )}
        </section>
      </div>

      <aside className="card daylog__side">
        <div className="daylog__part">
          <h3>Day</h3>
          <DatePicker name="day" value={day} onChange={setDay} aria-label="Day" />
          {twin && <p className="daylog__twin">This day already has a log. <Link href={`/app/projects/${projectId}/log/${twin.id}`}>Open it</Link></p>}
        </div>
        <div className="daylog__part">
          <h3>People on site</h3>
          <Stepper name="crew" min={0} max={99} defaultValue={log?.crew ?? 2} unit="people" aria-label="People on site" />
        </div>
        <div className="daylog__part">
          <h3 id="sky">Weather</h3>
          <div className="daylog__sky" role="group" aria-labelledby="sky">
            {WEATHER.map((w) => {
              const Sky = SKY[w];
              return <button key={w} type="button" aria-pressed={weather === w} onClick={() => setWeather(weather === w ? "" : w)}><Sky size={16} aria-hidden />{w}</button>;
            })}
          </div>
        </div>
        <label className="share-row daylog__part"><span><b>Share with {first}</b><span className="t-caption muted">They see everything written here.</span></span><input type="checkbox" className="switch-input" name="shared" defaultChecked={log?.shared ?? false} /></label>
        <div className="daylog__save">
          {state && !state.ok && <div className="notice notice--danger" role="alert"><IconAlertCircleFilled className="ti" size={16} aria-hidden /><span>{state.error}</span></div>}
          <button type="submit" className="btn btn--primary" disabled={pending}>{pending ? "Saving…" : "Save log"}</button>
          <Link className="btn btn--outline" href={back}>Cancel</Link>
        </div>
      </aside>
    </form>
  );
}
