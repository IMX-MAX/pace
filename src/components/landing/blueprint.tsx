const strokes = [
  "M20 470H740",
  "M160 470V250H580V470",
  "M126 264L370 88L614 264",
  "M470 160V108H510V189",
  "M370 190m-22 0a22 22 0 1 0 44 0a22 22 0 1 0-44 0",
  "M240 470V362H306V470",
  "M380 300H460V372H380ZM420 300V372M380 336H460",
  "M492 300H560V372H492ZM526 300V372M492 336H560",
  "M200 340H346M212 340V470M334 340V470",
];

const dim = ["M580 470V316H700V470M580 316L640 280L700 316", "M160 500H580M160 492V508M580 492V508", "M630 250H650M640 250V470M630 470H650"];

/* A house elevation that draws itself in behind the hero. */
export function Blueprint() {
  return (
    <svg className="blueprint" viewBox="0 0 760 540">
      {strokes.map((d, i) => (
        <path key={d} pathLength={1} style={{ "--i": i } as React.CSSProperties} d={d} />
      ))}
      {dim.map((d) => (
        <path key={d} className="dim" pathLength={1} d={d} />
      ))}
      <text x="340" y="524">8.4 m</text>
      <text x="658" y="364">4.2 m</text>
      <text x="596" y="300">PROPOSED · CO-4</text>
      <text x="160" y="232">ELEVATION A — 41 LINDEN AVE</text>
    </svg>
  );
}
