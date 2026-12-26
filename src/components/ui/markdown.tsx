import { Fragment, type ReactNode } from "react";

/* The Markdown a chat reply uses, as real elements. Nothing is ever set as HTML, and pictures
   aren't loaded, so a reply can't slip anything onto the page. */

const INLINE = /(`+)(.+?)\1|\*\*(.+?)\*\*|__(.+?)__|~~(.+?)~~|\*(?!\s)([^*\n]+?)\*|(?<!\w)_(?!\s)([^_\n]+?)_(?!\w)|!?\[([^\]\n]+)\]\(([^)\s]+)\)|(https?:\/\/[^\s<>()]+[^\s<>().,;:!?"'])|\\([\\`*_{}[\]()#+\-.!~|>])/g;
const SAFE = /^(https?:\/\/|mailto:|tel:|\/(?!\/))/i;

function inline(text: string): ReactNode[] {
  const out: ReactNode[] = [];
  let at = 0;
  for (const m of text.matchAll(INLINE)) {
    if (m.index > at) out.push(text.slice(at, m.index));
    at = m.index + m[0].length;
    const [all, , code, bold, bold2, strike, em, em2, label, href, bare, escaped] = m;
    const key = m.index;
    if (code) out.push(<code key={key}>{code}</code>);
    else if (bold ?? bold2) out.push(<strong key={key}>{inline((bold ?? bold2)!)}</strong>);
    else if (strike) out.push(<s key={key}>{inline(strike)}</s>);
    else if (em ?? em2) out.push(<em key={key}>{inline((em ?? em2)!)}</em>);
    else if (label) out.push(SAFE.test(href) ? <Out key={key} href={href}>{label}</Out> : label);
    else if (bare) out.push(<Out key={key} href={bare}>{bare}</Out>);
    else out.push(escaped ?? all);
  }
  if (at < text.length) out.push(text.slice(at));
  return out;
}

const Out = ({ href, children }: { href: string; children: string }) => (
  <a href={href} {...(href.startsWith("/") ? {} : { target: "_blank", rel: "noopener noreferrer" })}>{children}</a>
);

const ITEM = /^(\s*)([-*+•]|\d{1,3}[.)])\s+(.*)$/;
const RULE = /^\s*([-*_])(\s*\1){2,}\s*$/;
const DIVIDER = /^\s*\|?\s*:?-+:?\s*(\|\s*:?-+:?\s*)*\|?\s*$/;
const cells = (row: string) => row.trim().replace(/^\||\|$/g, "").split(/(?<!\\)\|/).map((c) => c.trim());
const indent = (line: string) => line.length - line.trimStart().length;

function blocks(lines: string[]): ReactNode[] {
  const out: ReactNode[] = [];
  let i = 0;
  const tableAt = (n: number) => lines[n]?.includes("|") && lines[n + 1]?.includes("-") && DIVIDER.test(lines[n + 1]) && cells(lines[n]).length === cells(lines[n + 1]).length;
  const starts = (n: number) => !lines[n].trim() || /^\s*(```|#{1,6}\s|>)/.test(lines[n]) || ITEM.test(lines[n]) || RULE.test(lines[n]) || tableAt(n);
  while (i < lines.length) {
    const line = lines[i];
    const key = i;
    if (!line.trim()) i++;
    else if (/^\s*```/.test(line)) {
      const body: string[] = [];
      for (i++; i < lines.length && !/^\s*```/.test(lines[i]); i++) body.push(lines[i]);
      i++;
      out.push(<pre key={key}><code>{body.join("\n")}</code></pre>);
    } else if (/^\s*#{1,6}\s/.test(line)) {
      out.push(<p key={key} className="md__head">{inline(line.replace(/^\s*#+\s+/, "").replace(/\s+#+\s*$/, ""))}</p>);
      i++;
    } else if (RULE.test(line)) {
      out.push(<hr key={key} />);
      i++;
    } else if (/^\s*>/.test(line)) {
      const body: string[] = [];
      for (; i < lines.length && /^\s*>/.test(lines[i]); i++) body.push(lines[i].replace(/^\s*>\s?/, ""));
      out.push(<blockquote key={key}>{blocks(body)}</blockquote>);
    } else if (ITEM.test(line)) {
      const first = line.match(ITEM)!;
      const [base, numbered] = [first[1].length, /\d/.test(first[2])];
      const items: string[][] = [];
      for (; i < lines.length; i++) {
        const m = lines[i].match(ITEM);
        if (m && m[1].length <= base + 1) {
          if (m[1].length < base || /\d/.test(m[2]) !== numbered) break;
          items.push([m[3]]);
        } else if (!lines[i].trim()) {
          // A gap only ends the list when what follows isn't part of it.
          const next = lines[i + 1];
          if (!next?.trim() || !(indent(next) > base + 1 || next.match(ITEM)?.[1].length === base)) break;
          items.at(-1)!.push("");
        } else if (m || indent(lines[i]) > base) items.at(-1)!.push(lines[i]);
        else break;
      }
      const list = items.map((body, n) => <li key={n}>{blocks(body)}</li>);
      out.push(numbered ? <ol key={key} start={parseInt(first[2], 10)}>{list}</ol> : <ul key={key}>{list}</ul>);
    } else if (tableAt(i)) {
      const head = cells(line);
      const right = cells(lines[i + 1]).map((c) => /^-+:$/.test(c));
      const rows: string[][] = [];
      for (i += 2; i < lines.length && lines[i].includes("|"); i++) rows.push(cells(lines[i]));
      const align = (n: number) => (right[n] ? { textAlign: "right" as const } : undefined);
      out.push(
        <div key={key} className="md__table">
          <table>
            <thead><tr>{head.map((c, n) => <th key={n} style={align(n)}>{inline(c)}</th>)}</tr></thead>
            <tbody>{rows.map((r, y) => <tr key={y}>{head.map((_, n) => <td key={n} style={align(n)}>{inline(r[n] ?? "")}</td>)}</tr>)}</tbody>
          </table>
        </div>,
      );
    } else {
      const body = [line.trim()];
      for (i++; i < lines.length && !starts(i); i++) body.push(lines[i].trim());
      out.push(<p key={key}>{body.map((l, n) => <Fragment key={n}>{n > 0 && <br />}{inline(l)}</Fragment>)}</p>);
    }
  }
  return out;
}

export function Markdown({ text }: { text: string }) {
  return <div className="md">{blocks(text.replace(/\r\n?/g, "\n").replace(/\t/g, "    ").split("\n"))}</div>;
}
