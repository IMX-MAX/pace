"""Splits the brand kit's Residence and Assembly drawings into layers the landing page can animate.

The two drawings are the same house with the upper floor lifted six rows. For each column this finds
the row where the lifted floor ends, which gives an `upper` layer that moves and a `lower` layer that
stays, and also pixel-traces the "record." wordmark from Social/Launch.svg.

Usage: python3 scripts/house-art.py <path to Pace-v2>
"""
import json
import re
import sys

KIT = sys.argv[1]
OUT = "src/components/landing/art"
COLS, ROWS, LIFT = 200, 86, 6


def drawing(name):
    text = open(f"{KIT}/Artwork/{name}.txt").read().split("\n")
    rows = [r.ljust(COLS)[:COLS] for r in text][:ROWS]
    svg = open(f"{KIT}/Artwork/{name}.svg").read()
    hot = {(round(float(x) / 8), round(float(y) / 12)) for x, y in re.findall(r'x="([\d.]+)" y="([\d.]+)" fill="#FF391A"', svg)}
    # The survey crosses are drawn separately so they stay put while the floor moves.
    cross = {(c, r) for r in range(0, ROWS, 6) for c in range(0, COLS, 10)}
    return [[(" " if (c, r) in cross else ch) for c, ch in enumerate(row)] for r, row in enumerate(rows)], hot - cross


res, hot = drawing("Residence")
asm, _ = drawing("Assembly")
upper = [[" "] * COLS for _ in range(ROWS)]
lower = [row[:] for row in asm]
span = []
for c in range(COLS):
    top = next((r for r in range(ROWS) if asm[r][c] != " "), None)
    best = None
    if 22 <= c <= 152 and top is not None and top < 45:
        for b in range(top + LIFT, ROWS):
            miss = sum(asm[r - LIFT][c] != res[r][c] for r in range(LIFT, b + 1)) + sum(asm[r][c] != res[r][c] for r in range(b + 1, ROWS))
            if best is None or miss < best[0]:
                best = (miss, b)
    if best is None or best[1] < top + LIFT + 1:
        span.append(None)
        continue
    bottom = best[1]
    span.append((top + LIFT, bottom))
    for r in range(top + LIFT, bottom + 1):
        upper[r][c] = res[r][c]
    for r in range(0, bottom - LIFT + 1):
        lower[r][c] = " "

rebuilt = sum(
    (upper[r][c] if span[c] and span[c][0] <= r <= span[c][1] else lower[r][c]) != res[r][c] for r in range(ROWS) for c in range(COLS)
)
print("cells that differ from Residence:", rebuilt)
json.dump(
    {
        "upper": ["".join(r).rstrip() for r in upper],
        "lower": ["".join(r).rstrip() for r in lower],
        "span": [list(s) if s else 0 for s in span],
        "hot": sorted(r * COLS + c for c, r in hot),
    },
    open(f"{OUT}/house.json", "w"),
    separators=(",", ":"),
)

launch = open(f"{KIT}/Social/Launch.svg").read()
word = launch[launch.rindex("<g transform") :]
cells = {(int(x), int(y)) for x, y in re.findall(r"M(\d+) (\d+)h1\.04", word)}
print("word:", max(x for x, _ in cells) + 1, "x", max(y for _, y in cells) + 1, "min", min(x for x, _ in cells), min(y for _, y in cells))
path = ""
for y in sorted({y for _, y in cells}):
    xs = sorted(x for x, yy in cells if yy == y)
    start = prev = xs[0]
    for x in xs[1:] + [None]:
        if x is not None and x == prev + 1:
            prev = x
            continue
        path += f"M{start} {y}h{prev - start + 1}v1H{start}z"
        start = prev = x
open(f"{OUT}/record-word.ts", "w").write(f'/* "record." traced from the brand kit by scripts/house-art.py. */\nexport const recordWord =\n  "{path}";\n')
