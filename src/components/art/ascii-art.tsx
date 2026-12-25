"use client";

import { useEffect, useRef, useState } from "react";

/* Small drawings in type, for places with nothing in them yet. Each is a few hand-set frames
   that change about once a second. */
const art = {
  /** A house going up: footing, framing, roof, lights on. */
  house: [
    ["              ", "              ", "              ", "              ", "              ", " ____________ "],
    ["              ", "              ", "              ", "  |  |  |  |  ", "  |  |  |  |  ", " _|__|__|__|_ "],
    ["              ", "      /\\      ", "    /    \\    ", "  /__|__|__\\  ", "  |  |  |  |  ", " _|__|__|__|_ "],
    ["       __     ", "      /\\ |    ", "    /    \\    ", "  /________\\  ", "  | []  _  |  ", " _|____| |_|_ "],
    ["       _~     ", "      /\\ |    ", "    /    \\    ", "  /________\\  ", "  | ##  _  |  ", " _|____| |_|_ "],
    ["       _ ~~   ", "      /\\ |    ", "    /    \\    ", "  /________\\  ", "  | ##  _  |  ", " _|____| |_|_ "],
  ],
  crane: [
    ["  _|\\_________ ", " [_|___|______]", "   |   |       ", "   X  [=]      ", "   X           ", " __X__________ "],
    ["  _|\\_________ ", " [_|_____|____]", "   |     |     ", "   X     |     ", "   X    [=]    ", " __X__________ "],
    ["  _|\\_________ ", " [_|_______|__]", "   |       |   ", "   X       |   ", "   X       |   ", " __X______[=]_ "],
    ["  _|\\_________ ", " [_|_______|__]", "   |       |   ", "   X      [ ]  ", "   X           ", " __X______[=]_ "],
  ],
  photo: [
    ["+------------+", "|            |", "|   /\\       |", "|  /  \\  /\\ o|", "| /    \\/  \\ |", "+------------+"],
    ["+------------+", "|          o |", "|   /\\       |", "|  /  \\  /\\  |", "| /    \\/  \\ |", "+------------+"],
    ["+------------+", "|       O    |", "|   /\\       |", "|  /  \\  /\\  |", "| /    \\/  \\ |", "+------------+"],
    ["+------------+", "|  o         |", "|   /\\       |", "|  /  \\  /\\  |", "| /    \\/  \\ |", "+------------+"],
  ],
  chat: [
    [" .---------.   ", " |         |   ", " '--.  ----'   ", "     \\| .----. ", "        |    | ", "        '--.-' "],
    [" .---------.   ", " | .       |   ", " '--.  ----'   ", "     \\| .----. ", "        |    | ", "        '--.-' "],
    [" .---------.   ", " | . .     |   ", " '--.  ----'   ", "     \\| .----. ", "        |    | ", "        '--.-' "],
    [" .---------.   ", " | ------- |   ", " '--.  ----'   ", "     \\| .----. ", "        | ok | ", "        '--.-' "],
  ],
  quote: [
    [" .----------. ", " | ----     | ", " |          | ", " |          | ", " |          | ", " '----------' "],
    [" .----------. ", " | ----   $ | ", " | ------   | ", " |          | ", " |          | ", " '----------' "],
    [" .----------. ", " | ----   $ | ", " | ------ $ | ", " | ---      | ", " |          | ", " '----------' "],
    [" .----------. ", " | ----   $ | ", " | ------ $ | ", " | ---    $ | ", " | ====  $$ | ", " '----------' "],
    [" .----------. ", " | ----   $ | ", " | ------ $ | ", " | ---    $ | ", " | ==== [ok]| ", " '----------' "],
  ],
  calendar: [
    [" _|________|_ ", "|            |", "| ==         |", "|            |", "|            |", "|____________|"],
    [" _|________|_ ", "|            |", "| =====      |", "|     .      |", "|            |", "|____________|"],
    [" _|________|_ ", "|            |", "| #####      |", "|     ==     |", "|            |", "|____________|"],
    [" _|________|_ ", "|            |", "| #####      |", "|     ####   |", "|         == |", "|____________|"],
    [" _|________|_ ", "|            |", "| #####      |", "|     ####   |", "|         ###|", "|____________|"],
  ],
} satisfies Record<string, string[][]>;

export type AsciiName = keyof typeof art;

export function AsciiArt({ name, className = "" }: { name: AsciiName; className?: string }) {
  const frames = art[name];
  // The last frame is the finished drawing, so it is what shows without scripts or motion.
  const [at, setAt] = useState(frames.length - 1);
  const ref = useRef<HTMLPreElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let timer = 0;
    const view = new IntersectionObserver(([e]) => {
      window.clearInterval(timer);
      if (e.isIntersecting) timer = window.setInterval(() => setAt((n) => (n + 1) % frames.length), 1100);
    });
    view.observe(el);
    return () => {
      window.clearInterval(timer);
      view.disconnect();
    };
  }, [frames]);

  return (
    <pre ref={ref} className={`ascii ${className}`} aria-hidden>
      {frames[at].join("\n")}
    </pre>
  );
}
