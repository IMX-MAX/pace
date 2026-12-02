"use client";

import { IconCheck, IconSendFilled } from "@tabler/icons-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { quoteItems, quoteStart } from "@/content/landing";
import { useCountTo } from "@/hooks/use-count-to";
import { money, shortDate } from "@/lib/format";

const MAX_DAYS = quoteItems.reduce((a, i) => a + i.days, 0) + 6;

/* Toggle add-ons; total, finish date and payment split update live. */
export function QuoteBuilder() {
  const [selected, setSelected] = useState(() => quoteItems.map((it) => Boolean(it.locked || it.on)));

  const { total, days, finish, pay } = useMemo(() => {
    const chosen = quoteItems.filter((_, i) => selected[i]);
    const total = chosen.reduce((a, i) => a + i.price, 0);
    const days = chosen.reduce((a, i) => a + i.days, 0) + 6;
    const finish = new Date(quoteStart);
    finish.setDate(finish.getDate() + Math.round(days * 1.4));
    const deposit = 5000, roughIn = Math.round(total * 0.4);
    const pay: [string, number][] = [
      ["Deposit on approval", deposit],
      ["Rough-in complete", roughIn],
      ["Final walkthrough", total - deposit - roughIn],
    ];
    return { total, days, finish, pay };
  }, [selected]);

  const totalRef = useCountTo<HTMLDivElement>(total, { from: 0 });

  return (
    <div className="qb">
      <div className="card card--stack" data-reveal>
        <div className="addons">
          {quoteItems.map((it, i) => (
            <button
              key={it.name}
              type="button"
              className="addon"
              aria-pressed={selected[i]}
              disabled={it.locked}
              onClick={() => setSelected((s) => s.map((v, j) => (j === i ? !v : v)))}
            >
              <span className="addon__box">
                <IconCheck className="ti" size={16} aria-hidden />
              </span>
              <span>
                <b>{it.name}</b>
                <small>
                  {it.note} · {it.days} day{it.days > 1 ? "s" : ""}
                </small>
              </span>
              <span className="num">{it.locked ? money(it.price) : money(it.price, true)}</span>
            </button>
          ))}
        </div>
      </div>
      <div className="card qb__sum" data-reveal style={{ "--d": 1 } as React.CSSProperties}>
        <div className="row">
          <span className="t-ui">Quote total</span>
          <span className="spacer" />
          <span className="t-caption muted">incl. all selected items</span>
        </div>
        <div className="qb__total" ref={totalRef}>$0</div>
        <div className="stack" style={{ gap: 8 }}>
          <span className="t-caption muted">Schedule</span>
          <div className="daybar">
            <span className="daybar__fill" style={{ width: `${(days / MAX_DAYS) * 100}%` }} />
            <span className="daybar__label">
              <span>Oct 27</span>
              <span>
                Finish {shortDate(finish)} · {days} work days
              </span>
            </span>
          </div>
        </div>
        <div className="stack" style={{ gap: 8 }}>
          <span className="t-caption muted">Payment schedule</span>
          <div className="paybar">
            {pay.map(([label, v]) => (
              <span key={label} style={{ flexGrow: v }} />
            ))}
          </div>
          <div className="ledger" style={{ padding: 0, gap: 6 }}>
            {pay.map(([label, v]) => (
              <div key={label} className="ledger__row">
                <span>{label}</span>
                <b>{money(v)}</b>
              </div>
            ))}
          </div>
        </div>
        <Link className="squish squish--block" href="/product#quotes" style={{ textDecoration: "none" }}>
          <IconSendFilled className="ti" size={16} aria-hidden />
          Send a quote like this
        </Link>
      </div>
    </div>
  );
}
