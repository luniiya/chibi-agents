import { useEffect, useRef, useState, type Ref } from "react";
import { makeRoom } from "./play";
import { drawBehind, drawFront } from "./room";
import { worlds, type WorldId } from "./worlds";

/** A window onto the couch side of a small room, at one canvas pixel each. */
const room = makeRoom(200, 140);
const view = { x: 82, y: 0, w: 100, h: 70 };

function Preview({ world, dark }: { world: WorldId; dark: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const g = ref.current!.getContext("2d")!;
    g.imageSmoothingEnabled = false;
    g.setTransform(1, 0, 0, 1, -view.x, -view.y);
    drawBehind(g, room, world, dark, 8);
    drawFront(g, room, world, dark, 8, false);
  }, [world, dark]);
  return <canvas ref={ref} width={view.w} height={view.h} aria-hidden="true" />;
}

export function WorldPicker({
  value,
  dark,
  onPick,
  ref,
}: {
  value: WorldId;
  dark: boolean;
  onPick: (world: WorldId) => void;
  ref: Ref<HTMLDivElement>;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div
      ref={ref}
      className="worlds"
      popover="auto"
      role="group"
      aria-label="Pick a world"
      onToggle={(e) => setOpen(e.newState === "open")}
    >
      <h2>Repaint the world</h2>
      <div>
        {worlds.map(({ id, name }) => (
          <button
            key={id}
            aria-pressed={id === value}
            onClick={() => onPick(id)}
          >
            {open ? (
              <Preview world={id} dark={dark} />
            ) : (
              <canvas width={view.w} height={view.h} aria-hidden="true" />
            )}
            {name}
          </button>
        ))}
      </div>
    </div>
  );
}
