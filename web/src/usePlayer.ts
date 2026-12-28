import { useEffect, useMemo, useState } from "react";
import type { Choice } from "./export";
import {
  allFrames,
  animationsOf,
  baseOf,
  frameAt,
  type Animation,
} from "./library";
import { reducedMotion } from "./motion";

const TICK_MS = 200;
export const motions = {
  native: "Native",
  bounce: "Idle bounce",
  bob: "Walk bob",
  flip: "Flip",
  wave: "Wave",
};
export type Motion = keyof typeof motions;
/** What is on stage, in the form that share links carry. */
export type View = {
  anim: string;
  /** Only set when it differs from the animation's own motion. */
  motion?: Motion;
  /** Frame of the animation to stay paused on, counting from 1. */
  hold?: number;
};

function offsetFor(motion: Motion, tick: number) {
  if (motion === "bounce") return { x: 0, y: tick % 6 < 3 ? 0 : -1 };
  if (motion === "wave") return { x: [0, 1, 0, -1][tick % 4], y: 0 };
  if (motion === "bob")
    return { x: [0, 1, 0, -1][tick % 4], y: tick % 2 ? -1 : 0 };
  return { x: 0, y: 0 };
}

/** Plays the chosen animation and keeps the exported pose in step with it. */
export function usePlayer(
  item: Choice,
  onChange: (patch: Partial<Choice>) => void,
  enabled = true,
  initial?: View,
) {
  const { sprite, pose, flip = false } = item;
  const [playing, setPlaying] = useState(
    () => !initial?.hold && !reducedMotion(),
  );
  const [speed, setSpeed] = useState(1);
  const [tick, setTick] = useState(0);
  const [auto, setAuto] = useState(false);
  const [selection, setSelection] = useState<{
    sprite: string;
    anim: string;
    motion?: Motion;
  } | null>(initial ? { sprite: sprite.id, ...initial } : null);
  const animations = useMemo(
    () => [...animationsOf(sprite), allFrames(sprite)],
    [sprite],
  );
  // A selection only counts for the sprite it was made on.
  const current = selection?.sprite === sprite.id ? selection : null;
  const animId = current?.anim ?? (flip ? "walk_right" : baseOf(pose));
  const anim = animations.find((a) => a.id === animId)!;
  // Single-frame poses get a gentle bounce unless another preview is chosen.
  const defaultMotion = anim.frames.length > 1 ? "native" : "bounce";
  const motion = current?.motion ?? defaultMotion;

  useEffect(() => {
    if (!playing || !enabled) return;
    const id = setInterval(() => setTick((t) => t + 1), TICK_MS / speed);
    return () => clearInterval(id);
  }, [playing, speed, enabled]);

  // Auto walks through every animation, two loops each.
  const loops = Math.floor(tick / anim.sequence.length);
  useEffect(() => {
    if (!auto || !playing || loops < 2) return;
    const list = animations.filter((a) => a.id !== "all");
    const next = list[(list.indexOf(anim) + 1) % list.length];
    setSelection({ sprite: sprite.id, anim: next.id });
    setTick(0);
  }, [auto, playing, loops, animations, anim, sprite.id]);

  const shown = playing ? frameAt(anim, tick) : pose;
  // Reduced motion pauses everything, which is not a frame someone picked.
  const held = !playing && !(reducedMotion() && pose === anim.frames[0]);
  const view: View = {
    anim: animId,
    motion: motion === defaultMotion ? undefined : motion,
    hold: held ? anim.frames.indexOf(pose) + 1 : undefined,
  };
  return {
    animations,
    anim,
    animId,
    auto,
    motion,
    playing,
    speed,
    tick,
    seconds: TICK_MS / speed / 1000,
    shown,
    mirrored: playing
      ? !!anim.flip !== (motion === "flip" && tick % 10 >= 5)
      : flip,
    offset: playing ? offsetFor(motion, tick) : { x: 0, y: 0 },
    edited:
      auto ||
      speed !== 1 ||
      animId !== "idle" ||
      pose !== "idle" ||
      flip ||
      motion !== defaultMotion,
    /** Auto tours every animation, so it has no single view to share. */
    view: auto ? undefined : view,
    restore(spriteId: string, next?: View) {
      setSelection(next ? { sprite: spriteId, ...next } : null);
      setPlaying(!next?.hold && !reducedMotion());
      setTick(0);
      setAuto(false);
    },
    reset() {
      this.restore(sprite.id);
      setSpeed(1);
    },
    setSpeed,
    toggleAuto() {
      setAuto(!auto);
      setTick(0);
      if (!auto) setPlaying(true);
    },
    setMotion(next: Motion) {
      setSelection({ sprite: sprite.id, anim: animId, motion: next });
      setPlaying(true);
    },
    toggle() {
      // Pausing keeps the frame on screen, and that is the frame we export.
      if (playing) onChange({ pose: shown, flip: anim.flip });
      setPlaying(!playing);
    },
    pickAnimation(a: Animation) {
      setAuto(false);
      setSelection({ sprite: sprite.id, anim: a.id });
      setTick(0);
      setPlaying(true);
      onChange({ pose: a.frames[0], flip: a.flip });
    },
    pickFrame(frame: string) {
      setAuto(false);
      setSelection({ sprite: sprite.id, anim: baseOf(frame) });
      setPlaying(false);
      onChange({ pose: frame, flip: undefined });
    },
  };
}
export type Player = ReturnType<typeof usePlayer>;
