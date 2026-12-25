import { DitherScene } from "./dither-scene";
import type { SceneName } from "./scenes";

/** The picture above an empty state: the same drawn scenes as the rest of Pace, fading into the card. */
export function EmptyArt({ scene }: { scene: SceneName }) {
  return (
    <div className="empty-art" aria-hidden>
      <DitherScene scene={scene} />
    </div>
  );
}
