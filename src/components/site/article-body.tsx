import type { Block } from "@/content/guides";
import { CopyBlock, TickList } from "./article-tools";

export const headingId = (h: string) =>
  h
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

export function ArticleBody({ blocks }: { blocks: Block[] }) {
  return (
    <div className="prose">
      {blocks.map((b, i) => (
        <Piece key={i} block={b} />
      ))}
    </div>
  );
}

function Piece({ block: b }: { block: Block }) {
  if (b.h) return <h2 id={headingId(b.h)}>{b.h}</h2>;
  if (b.note) return <p className="prose__note">{b.note}</p>;
  if (b.copy) return <CopyBlock {...b.copy} />;
  if (b.check) return <TickList items={b.check} />;
  if (b.table) return <Table {...b.table} />;
  if (b.steps)
    return (
      <ol>
        {b.steps.map((s) => (
          <li key={s}>{s}</li>
        ))}
      </ol>
    );
  if (b.list)
    return (
      <ul>
        {b.list.map((li) => (
          <li key={li}>{li}</li>
        ))}
      </ul>
    );
  return <p>{b.p}</p>;
}

function Table({ head, rows, total }: NonNullable<Block["table"]>) {
  // Prices and counts line up on the right.
  const isNumber = (v: string) => /^[+−-]?[$\d]/.test(v);
  const right = head.map((_, c) => c > 0 && rows.every((r) => isNumber(r[c])));
  return (
    <div className="prose__table">
      <table>
        <thead>
          <tr>
            {head.map((h, c) => (
              <th key={h || c} scope="col" data-right={right[c] || undefined}>
                {h || <span className="sr-only">Item</span>}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={r[0]} data-total={(total && i === rows.length - 1) || undefined}>
              {r.map((v, c) =>
                c === 0 ? (
                  <th key={c} scope="row">{v}</th>
                ) : (
                  <td key={c} data-right={right[c] || undefined}>{v}</td>
                ),
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
