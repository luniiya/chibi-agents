import { useMemo, type CSSProperties, type ReactNode } from "react";
import { Check } from "lucide-react";
import type { Sprite } from "../../scripts/schema";
import { activities, renderClip } from "./activities";
import { Art, fit } from "./Art";
import { frameAt } from "./library";

export const at = (i: number) => ({ "--i": i }) as CSSProperties;

export function Tile({
  index,
  active,
  label,
  note,
  badge,
  children,
  onClick,
}: {
  index: number;
  active: boolean;
  label: string;
  note?: ReactNode;
  badge?: boolean;
  children: ReactNode;
  onClick: () => void;
}) {
  return (
    <button
      className="tile"
      style={at(index)}
      aria-pressed={active}
      onClick={onClick}
    >
      {badge && (
        <span className="in-pack" title="In your pack">
          <Check />
        </span>
      )}
      <span className="portrait">{children}</span>
      <b>{label}</b>
      {note && <small>{note}</small>}
    </button>
  );
}

/** Square tiles that play each activity on the given character. */
export function ClipTiles({
  sprite,
  ids,
  tick,
  active,
  onPick,
  corner,
  labels = {},
  children,
}: {
  sprite: Sprite;
  ids: string[];
  tick: number;
  active?: string;
  onPick: (id: string) => void;
  /** An extra control on top of each tile. */
  corner?: (id: string, label: string) => ReactNode;
  /** Names that differ from the activity's own, by id. */
  labels?: Record<string, string>;
  children?: ReactNode;
}) {
  const clips = useMemo(
    () =>
      ids.map((id) => {
        const anim = activities.find((a) => a.id === id)!;
        return { anim, clip: renderClip(sprite, anim) };
      }),
    [sprite, ids],
  );
  return (
    <div className="tiles activities">
      {clips.map(({ anim, clip }, i) => (
        <div key={anim.id} className="slot">
          <Tile
            index={i}
            label={labels[anim.id] ?? anim.label}
            active={active === anim.id}
            onClick={() => onPick(anim.id)}
          >
            <Art
              sprite={clip}
              pose={frameAt(anim, tick)}
              scale={fit(sprite, 1)}
            />
          </Tile>
          {corner?.(anim.id, labels[anim.id] ?? anim.label)}
        </div>
      ))}
      {children}
    </div>
  );
}
