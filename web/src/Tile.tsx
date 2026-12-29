import { type Outfit } from "./accessories";
import { useMemo, type CSSProperties, type ReactNode } from "react";
import { Check } from "lucide-react";
import type { Sprite } from "../../scripts/schema";
import { renderClip } from "./activities";
import { Art, fit } from "./Art";
import { replayFrameAt, type Animation } from "./library";

export const at = (i: number) => ({ "--i": i }) as CSSProperties;

export function Tile({
  index,
  active,
  label,
  note,
  badge,
  children,
  onClick,
  onDoubleClick,
}: {
  index: number;
  active: boolean;
  label: string;
  note?: ReactNode;
  badge?: boolean;
  children: ReactNode;
  onClick: () => void;
  onDoubleClick?: () => void;
}) {
  return (
    <button
      className="tile"
      style={at(index)}
      aria-pressed={active}
      onClick={onClick}
      onDoubleClick={onDoubleClick}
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
  accessory,
  anims,
  tick,
  active,
  onPick,
  corner,
  onFavorite,
  labels = {},
  closeUp = false,
  children,
}: {
  sprite: Sprite;
  accessory?: Outfit;
  anims: Animation[];
  tick: number;
  active?: string;
  onPick: (id: string) => void;
  onFavorite?: (id: string) => void;
  /** An extra control on top of each tile. */
  corner?: (id: string, label: string) => ReactNode;
  /** Names that differ from the activity's own, by id. */
  labels?: Record<string, string>;
  /** Twice the size, to read a face. Only for clips without a scene. */
  closeUp?: boolean;
  children?: ReactNode;
}) {
  const clips = useMemo(
    () =>
      anims.map((anim) => ({
        anim,
        clip: renderClip(sprite, anim, accessory),
      })),
    [sprite, accessory, anims],
  );
  return (
    <div className={"tiles activities" + (closeUp ? " close-up" : "")}>
      {clips.map(({ anim, clip }, i) => (
        <div key={anim.id} className="slot">
          <Tile
            index={i}
            label={labels[anim.id] ?? anim.label}
            active={active === anim.id}
            onClick={() => onPick(anim.id)}
            onDoubleClick={onFavorite && (() => onFavorite(anim.id))}
          >
            {!anim.loop && (
              <span className="once" title="Plays once, then back to idle">
                Once
              </span>
            )}
            <Art
              sprite={clip}
              pose={replayFrameAt(anim, tick)}
              scale={fit(sprite, closeUp ? 2 : 1)}
            />
          </Tile>
          {corner?.(anim.id, labels[anim.id] ?? anim.label)}
        </div>
      ))}
      {children}
    </div>
  );
}
