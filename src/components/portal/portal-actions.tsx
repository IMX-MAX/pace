"use client";

import { IconExternalLink, IconPhotoOff, IconX } from "@/lib/icons";
import { useEffect, useState, useTransition } from "react";
import { answerDecision, approveQuote, decideChange, markQuoteViewed, pickSelection } from "@/app/actions/portal";
import { ActionButton } from "@/components/app/action-button";
import { SignDialog } from "@/components/signing/sign-dialog";
import { cents } from "@/lib/money";
import { useToast } from "@/components/ui/toast";

/** What one change or quote needs before it can be signed. `seen` is the fingerprint of exactly what's shown. */
export function ChangeButtons({ token, id, seen, name, amount, newTotal, days }: { token: string; id: string; seen: string; name: string; amount: string; newTotal: string; days: string | null }) {
  return (
    <>
      <ActionButton run={() => decideChange(token, id, "declined")} className="btn btn--outline" confirm={{ title: "Decline this change?", body: "Your contractor will see that you said no.", confirmLabel: "Decline", tone: "danger" }} success="Change declined. Your contractor has been told">
        <IconX className="ti" size={16} aria-hidden />Decline
      </ActionButton>
      <SignDialog trigger="Sign and approve" title="Approve this change" name={name} submitLabel="Sign and approve" agree="By signing, you agree to this change, its price and any extra days." run={(s) => decideChange(token, id, "approved", seen, s)}>
        <div className="sign__sum"><b>{amount}</b><span>Your total becomes {newTotal}{days ? `, and the finish date moves ${days}` : ""}</span></div>
      </SignDialog>
    </>
  );
}

export function SignQuote({ token, quoteId, seen, name, number, total, taxed, terms }: { token: string; quoteId: string; seen: string; name: string; number: string; total: number; taxed: boolean; terms: string | null }) {
  return (
    <SignDialog trigger="Sign and approve" title="Approve your quote" name={name} submitLabel="Sign and approve" agree={`By signing, you agree to quote ${number}, its payment schedule${terms ? " and the terms above" : ""}. After this, the total only changes when you sign a change.`} run={(s) => approveQuote(token, quoteId, seen, s)}>
      <div className="sign__sum"><b>{cents(total, { exact: true })}</b><span>Quote {number}{taxed ? ", tax included" : ""}</span></div>
      {terms && <div className="sign__terms" tabIndex={0} role="region" aria-label="Terms"><b>Terms</b>{terms}</div>}
    </SignDialog>
  );
}

export type PickOption = { id: string; name: string; price: string; difference: string | null; url: string | null; picture: string | null };

const storeOf = (url: string) => new URL(url).hostname.replace(/^www\./, "");

/** Options for one selection. A pick that differs from the allowance says so before it's made. */
export function PickButtons({ token, id, options, preview }: { token: string; id: string; options: PickOption[]; preview: boolean }) {
  const pictured = options.some((o) => o.picture);
  return (
    <div className="picks" data-pictured={pictured ? "" : undefined}>
      {options.map((o) => (
        <div key={o.id} className="picks__cell">
        <ActionButton
          run={() => pickSelection(token, id, o.id)}
          disabled={preview}
          className="picks__opt"
          confirm={{ title: `Pick ${o.name}?`, body: o.difference ? `It's ${o.price}, which is ${o.difference} against the allowance. You'll get that as a change to approve before it counts.` : "It's covered by your quote, so your total stays the same.", confirmLabel: "Pick this", tone: "good" }}
          success={o.difference ? "Saved. Approve the price difference above" : "Saved. Your total stays the same"}
        >
          {pictured && (
            <span className="picks__pic">
              {/* eslint-disable-next-line @next/next/no-img-element -- bytes come from our own access-checked route */}
              {o.picture ? <img src={o.picture} alt="" loading="lazy" /> : <IconPhotoOff size={20} aria-hidden />}
            </span>
          )}
          <b>{o.name}</b>
          <span className="num">{o.price}</span>
          <span className="t-caption muted num">{o.difference ?? "Covered by your quote"}</span>
        </ActionButton>
        {o.url && <a className="picks__link" href={o.url} target="_blank" rel="noopener noreferrer nofollow">See it at {storeOf(o.url)}<IconExternalLink size={13} aria-hidden /></a>}
        </div>
      ))}
    </div>
  );
}

const SWATCH = /^#[0-9a-f]{3,8}$/i;

export function ChoiceButtons({ token, id, options }: { token: string; id: string; options: string[] }) {
  const [picked, setPicked] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const toast = useToast();

  function pick(choice: string) {
    setPicked(choice);
    start(async () => {
      try {
        const r = await answerDecision(token, id, choice);
        if (r.ok) toast(`Saved: ${choice}`);
        else {
          setPicked(null);
          toast(r.error);
        }
      } catch {
        setPicked(null);
        toast("We couldn't save that. Check your connection and try again.");
      }
    });
  }

  return (
    <div className="choice" role="radiogroup">
      {options.map((o) => {
        const [label, color] = o.split("|");
        return (
          <button key={o} type="button" role="radio" aria-checked={picked === o} disabled={pending} onClick={() => pick(o)}>
            {color && SWATCH.test(color) && <i style={{ background: color }} />}
            {label}
          </button>
        );
      })}
    </div>
  );
}

/** Tells the contractor the quote was opened, once per page load. */
export function ViewedPing({ token }: { token: string }) {
  useEffect(() => {
    markQuoteViewed(token).catch(() => {});
  }, [token]);
  return null;
}
