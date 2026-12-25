import type { Block } from "@/content/resources";

export function ArticleBody({ blocks }: { blocks: Block[] }) {
  return (
    <div className="prose">
      {blocks.map((b, i) => {
        if (b.h) return <h2 key={i}>{b.h}</h2>;
        if (b.list)
          return (
            <ul key={i}>
              {b.list.map((li) => (
                <li key={li}>{li}</li>
              ))}
            </ul>
          );
        return <p key={i}>{b.p}</p>;
      })}
    </div>
  );
}
