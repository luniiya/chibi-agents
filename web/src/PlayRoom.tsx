import {
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
  type Ref,
} from "react";
import type { Accessory, Sprite } from "../../scripts/schema";
import { facingAnimation, frameAt, type Facing } from "./library";
import { equip } from "./accessories";
import { drawBubble, messageFor, type BubbleSetting } from "./bubble.ts";
import { activitiesFor, clipDrop, renderClip, tickMs } from "./activities";
import { reducedMotion } from "./motion";
import { pixels } from "./pixels";
import {
  drawnAt,
  gesture,
  interact,
  makeRoom,
  nearby,
  overBucket,
  perform,
  refit,
  spawn,
  spotAt,
  step,
  useSpot,
  walkTo,
  type Gesture,
  type Point,
  type Room,
  type SpotId,
  type State,
} from "./play";
import {
  drawBehind,
  drawBucket,
  drawFront,
  drawGlyph,
  drawShadow,
  drawSplash,
  labelAt,
  paints,
  type Glyph,
} from "./room";
import { headOf } from "./handheld";
import { activityAt } from "./spots";
import { worlds, type WorldId } from "./worlds";
import { WorldPicker } from "./WorldPicker";

export type PlayHandle = {
  gesture: (kind: Gesture) => void;
  use: (spot: SpotId) => void;
  /** Plays an animation or emotion until the character walks off. */
  perform: (id: string) => void;
  /** The activity being performed, if any. */
  performing: () => string | undefined;
};
type Particle = Point & {
  vx: number;
  vy: number;
  age: number;
  life: number;
  glyph: Glyph;
  color: string;
  /** Pulls paint back down. */
  fall?: number;
};

const keys: Record<string, Facing> = {
  KeyZ: "up",
  KeyW: "up",
  ArrowUp: "up",
  KeyS: "down",
  ArrowDown: "down",
  KeyQ: "left",
  KeyA: "left",
  ArrowLeft: "left",
  KeyD: "right",
  ArrowRight: "right",
  // Vim keys walk too.
  KeyK: "up",
  KeyJ: "down",
  KeyH: "left",
  KeyL: "right",
};
const confetti = ["#ffd34d", "#ff9ec4", "#a99bf5", "#7fd8f5", "#8fdc9a"];
const codeInk = ["#5fc9a8", "#8f80ec", "#f09a5a"];
const SPLASH_SECONDS = 0.9;
/** How far along the character is into the desk chair, from 0 to 1. */
function atDesk({ seat, hop }: State, room: Room) {
  const { x, y } = room.spots.desk.seat;
  if (!hop) return Number(seat === "desk");
  if (seat === "desk") return hop.t;
  return hop.from.x === x && hop.from.y === y ? 1 - hop.t : 0;
}
const pick = <T,>(list: readonly T[]) =>
  list[Math.floor(Math.random() * list.length)];
const between = (a: number, b: number) => a + Math.random() * (b - a);

export function PlayRoom({
  sprite: plain,
  bubble,
  accessory,
  /** Feet of a 16px sprite are drawn at double size, to match pastel ones. */
  spriteScale,
  dark,
  name,
  place,
  onPlace,
  ref,
}: {
  sprite: Sprite;
  bubble?: BubbleSetting;
  accessory?: Accessory;
  spriteScale: number;
  dark: boolean;
  name: string;
  /** The world the room is painted as. */
  place: WorldId;
  onPlace: (world: WorldId) => void;
  ref: Ref<PlayHandle>;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const world = useRef<{ room: Room; state: State; zoom: number } | null>(null);
  const picker = useRef<HTMLDivElement>(null);
  /** The last frame of the previous world, while paint washes it away. */
  const splash = useRef<{ old: HTMLCanvasElement; t: number } | null>(null);
  const particles = useRef<Particle[]>([]);
  const joystick = useRef<HTMLDivElement>(null);
  const stick = useRef<{
    id: number;
    center: Point;
    radius: number;
    input: Point;
  } | null>(null);
  const sprite = useMemo(() => equip(plain, accessory), [plain, accessory]);
  const look = useMemo(() => {
    const cache = new Map<
      string,
      { canvas: HTMLCanvasElement; head: number }
    >();
    const clips = new Map<string, Sprite>();
    const idle = sprite.frames.idle;
    const lastRow = idle.findLastIndex((row) => /[^.]/.test(row));
    return {
      feet: (lastRow + 1) * spriteScale,
      /** Short characters sit up, to eat over the table instead of under it. */
      boost: Math.max(
        0,
        Math.min(8, 18 - (lastRow + 1 - headOf(plain).mouth) * spriteScale),
      ),
      under: (idle.length - 1 - lastRow) * spriteScale,
      /** Scenes are drawn on a taller canvas, `drop` rows deeper at the feet. */
      drop: (id: string) => clipDrop(plain, id) * spriteScale,
      can: (id: string) => activitiesFor(plain).some((a) => a.id === id),
      clip(id: string, seconds: number) {
        const anim = activitiesFor(plain).find((a) => a.id === id)!;
        if (!clips.has(id))
          clips.set(id, renderClip(plain, anim, accessory, true));
        const pose = frameAt(anim, Math.floor((seconds * 1000) / tickMs));
        return this.frame(pose, false, clips.get(id));
      },
      frame(pose: string, flip: boolean, art = sprite) {
        const key = [pose, flip, art === sprite].join();
        let frame = cache.get(key);
        if (!frame) {
          const drawn = pixels(art, pose, spriteScale, flip);
          const canvas = document.createElement("canvas");
          canvas.width = drawn.width;
          canvas.height = drawn.height;
          canvas
            .getContext("2d")!
            .putImageData(
              new ImageData(drawn.data, drawn.width, drawn.height),
              0,
              0,
            );
          frame = {
            canvas,
            head:
              art.frames[pose].findIndex((row) => /[^.]/.test(row)) *
              spriteScale,
          };
          cache.set(key, frame);
        }
        return frame;
      },
    };
  }, [plain, accessory, sprite, spriteScale]);
  // The loop reads these, so restyling the character never restarts it.
  const live = useRef({ sprite, look, dark, bubble, place });
  live.current = { sprite, look, dark, bubble, place };

  function act(change: (s: State, room: Room) => State) {
    if (world.current)
      world.current.state = change(world.current.state, world.current.room);
  }
  function burst() {
    const w = world.current;
    if (!w) return;
    const at = drawnAt(w.state);
    for (let i = 0; i < 16; i++) {
      const angle = (i / 16) * Math.PI * 2;
      particles.current.push({
        x: at.x + Math.cos(angle) * 12,
        y: at.y - 18 + Math.sin(angle) * 12,
        vx: Math.cos(angle) * between(14, 32),
        vy: Math.sin(angle) * between(14, 32),
        age: 0,
        life: between(0.6, 1.2),
        glyph: i % 3 ? "plus" : "dot",
        color: pick(confetti),
      });
    }
  }
  function signal(kind: Gesture) {
    act((s, room) => gesture(s, room, kind));
    if (kind === "sparkle") burst();
  }
  function openPicker(toggle = false) {
    const card = picker.current;
    if (!card) return;
    const open = card.matches(":popover-open");
    if (!open) card.showPopover();
    else if (toggle) card.hidePopover();
  }
  function repaint(next: WorldId) {
    picker.current?.hidePopover();
    canvasRef.current?.focus({ preventScroll: true });
    const w = world.current,
      canvas = canvasRef.current;
    if (next === place || !w || !canvas) return;
    if (!reducedMotion()) {
      const old = document.createElement("canvas");
      old.width = canvas.width;
      old.height = canvas.height;
      old.getContext("2d")!.drawImage(canvas, 0, 0);
      splash.current = { old, t: 0 };
    }
    const { bucket } = w.room;
    for (let i = 0; i < 72; i++) {
      const angle = -Math.PI * between(0.05, 0.95);
      const force = between(30, 150);
      particles.current.push({
        x: bucket.x + between(-6, 6),
        y: bucket.y - 16,
        vx: Math.cos(angle) * force,
        vy: Math.sin(angle) * force,
        fall: 170,
        age: 0,
        life: between(0.7, 1.6),
        glyph: pick(["blob", "splat", "plus", "dot"] as const),
        color: paints[i % paints.length],
      });
    }
    onPlace(next);
  }
  function use() {
    const w = world.current;
    if (w && nearby(w.state, w.room) === "bucket") openPicker(true);
    act(interact);
    if (world.current?.state.gesture?.kind === "sparkle") burst();
  }
  useImperativeHandle(ref, () => ({
    gesture(kind) {
      signal(kind);
      canvasRef.current?.focus({ preventScroll: true });
    },
    use(spot) {
      act((s, room) => useSpot(s, room, spot));
      canvasRef.current?.focus({ preventScroll: true });
    },
    perform(id) {
      // An animation plays once, a state loops until something else.
      const anim = activitiesFor(plain).find((a) => a.id === id);
      const once =
        anim && !anim.loop ? (anim.sequence.length * tickMs) / 1000 : undefined;
      act((s, room) => perform(s, room, id, once));
      canvasRef.current?.focus({ preventScroll: true });
    },
    performing() {
      const s = world.current?.state;
      return s?.activity?.id ?? activityAt(place, s?.seat ?? null)?.clip;
    },
  }));

  useEffect(() => {
    const canvas = canvasRef.current!,
      wrap = wrapRef.current!;
    const g = canvas.getContext("2d")!;
    canvas.focus({ preventScroll: true });

    function resize() {
      const { clientWidth, clientHeight } = wrap;
      if (!clientWidth || !clientHeight) return;
      const zoom = Math.min(
        6,
        Math.max(
          2,
          Math.floor(Math.min(clientWidth / 220, clientHeight / 165)),
        ),
      );
      const room = makeRoom(
        Math.ceil(clientWidth / zoom),
        Math.ceil(clientHeight / zoom),
        // Keep the feet clear of the buttons along the bottom.
        Math.round((clientWidth >= 640 ? 100 : 76) / zoom),
      );
      // The saved frame no longer fits.
      splash.current = null;
      canvas.width = room.w;
      canvas.height = room.h;
      canvas.style.width = room.w * zoom + "px";
      canvas.style.height = room.h * zoom + "px";
      const old = world.current;
      world.current = {
        room,
        zoom,
        state: old ? refit(old.state, old.room, room) : spawn(room),
      };
      // Resizing clears the canvas, so fill it before the next paint.
      draw(world.current.state, room);
    }
    let last = performance.now(),
      clock = 0,
      seatedAt = 0,
      nextParticle = 0,
      raf = 0;

    /** Code drifts off the keyboard. Everything else is in the animation. */
    function emit(s: State) {
      if (clock < nextParticle || s.hop) return;
      if (activityAt(live.current.place, s.seat)?.clip !== "working") return;
      nextParticle = clock + 0.3;
      particles.current.push({
        x: s.x + between(-20, 18),
        y: s.y - between(8, 26),
        vx: between(-3, 3),
        vy: between(-16, -9),
        age: 0,
        life: between(0.9, 1.5),
        glyph: pick(["lt", "gt", "slash", "plus", "dot"] as const),
        color: pick(codeInk),
      });
    }

    // Clouds, steam and code hold still for people who prefer that.
    const calm = matchMedia("(prefers-reduced-motion: reduce)");
    function draw(s: State, room: Room) {
      const { sprite, look, dark, bubble, place } = live.current;
      g.imageSmoothingEnabled = false;
      const scenery = calm.matches ? 1 : clock;
      const at = drawnAt(s);
      at.y -= Math.round(look.boost * atDesk(s, room));
      const spot = activityAt(place, s.hop ? null : s.seat);
      const anim = facingAnimation(
        sprite,
        s.moving ? "walk" : "idle",
        s.facing,
      );
      const tick = Math.floor(clock / (s.moving ? 0.14 : 0.2));
      const activity =
        !s.hop && s.activity && look.can(s.activity.id) ? s.activity : null;
      // Seats play the same animations as the menu, only on the furniture.
      const playing = spot ? { id: spot.clip, t: clock - seatedAt } : activity;
      const { canvas: image, head } = playing
        ? look.clip(playing.id, playing.t)
        : look.frame(frameAt(anim, tick), !!anim.flip);
      // Both canvases end the same distance below the feet, plus the drop.
      const above = playing
        ? image.height - look.drop(playing.id) - look.under
        : look.feet;
      // Drifting Zs must not push the speech bubble around.
      const crown = spot
        ? look.feet - look.frame("idle", false).head
        : above - head;
      const sway = s.gesture ? [0, 1, 0, -1][tick % 4] : 0;
      const bob = s.gesture && tick % 2 ? 1 : 0;

      const paintCharacter = () =>
        g.drawImage(
          image,
          at.x - Math.floor(image.width / 2) + sway,
          at.y - above - bob,
        );
      drawBehind(g, room, place, dark, scenery);
      if (s.seat) paintCharacter();
      drawFront(g, room, place, dark, scenery, !!spot && s.seat === "desk");
      const ground = s.hop ? s.hop.to.y : at.y;
      const inFront = ground >= room.bucket.y;
      if (inFront) drawBucket(g, room);
      if (!s.seat) {
        drawShadow(g, place, at.x, ground);
        paintCharacter();
      }
      if (!inFront) drawBucket(g, room);
      const near = nearby(s, room);
      if (near && !s.hop && !s.target && !s.gesture && !activity) {
        const label = labelAt(room, near);
        drawBubble(
          g,
          { kind: "speech", text: "E" },
          label.x,
          label.y - (tick % 4 < 2 ? 0 : 1),
          dark,
        );
      }
      const message = messageFor(
        bubble,
        activity?.id,
        s.gesture
          ? {
              kind: "speech" as const,
              text: s.gesture.kind === "wave" ? "hi" : "♥",
            }
          : undefined,
      );
      if (message) drawBubble(g, message, at.x, at.y - crown - 3 - bob, dark);
      if (splash.current)
        drawSplash(g, room, splash.current.old, splash.current.t);
      for (const p of particles.current) {
        // Fade by blinking out, so every pixel stays fully opaque.
        const left = 1 - p.age / p.life;
        if (left < 0.3 && Math.floor(p.age * 16) % 2) continue;
        drawGlyph(g, p.glyph, p.color, p.x, p.y);
      }
    }

    // A quick key tap can start and end between animation frames.
    const taps = new Set<Facing>();
    const pressed = new Map<string, Facing>();
    const active = (dir: Facing) =>
      taps.has(dir) || Array.from(pressed.values()).includes(dir);
    function loop(now: number) {
      // The first frame can be stamped before this effect ran.
      const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
      last = now;
      clock += dt;
      const w = world.current;
      if (w) {
        w.state = step(
          w.state,
          w.room,
          stick.current?.input ?? {
            x: Number(active("right")) - Number(active("left")),
            y: Number(active("down")) - Number(active("up")),
          },
          dt,
        );
        taps.clear();
        if (!w.state.seat || w.state.hop) seatedAt = clock;
        emit(w.state);
        if (splash.current) {
          splash.current.t += dt / SPLASH_SECONDS;
          if (splash.current.t >= 1) splash.current = null;
        }
        const still = reducedMotion();
        particles.current = particles.current
          .map((p) => ({
            ...p,
            age: p.age + dt,
            x: still ? p.x : p.x + p.vx * dt,
            y: still ? p.y : p.y + p.vy * dt,
            vy: p.vy + (p.fall ?? 0) * dt,
          }))
          .filter((p) => p.age < p.life);
        draw(w.state, w.room);
      }
      raf = requestAnimationFrame(loop);
    }
    const observer = new ResizeObserver(resize);
    observer.observe(wrap);
    resize();

    raf = requestAnimationFrame(loop);

    const typing = (e: KeyboardEvent) =>
      e.target instanceof Element &&
      !!e.target.closest("input, textarea, select");
    function down(e: KeyboardEvent) {
      if (e.ctrlKey || e.metaKey || e.altKey || typing(e)) return;
      const direction =
        keys[e.code] ?? keys["Key" + e.key.toUpperCase()] ?? keys[e.key];
      if (direction) {
        pressed.set(e.code || e.key, direction);
        if (!e.repeat) taps.add(direction);
        e.preventDefault();
      } else if (e.code === "KeyE" || e.code === "Space") {
        // Space keeps its normal meaning on a focused button.
        if (
          e.code === "Space" &&
          e.target instanceof Element &&
          e.target.closest("button, a, summary")
        )
          return;
        e.preventDefault();
        if (!e.repeat) use();
      }
    }
    function up(e: KeyboardEvent) {
      pressed.delete(e.code || e.key);
    }
    const release = () => {
      resetStick();
      taps.clear();
      pressed.clear();
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", release);
    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", release);
    };
    // The loop only touches refs.
  }, []);

  function pointAt(e: ReactMouseEvent<HTMLCanvasElement>, zoom: number) {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: (e.clientX - rect.left) / zoom,
      y: (e.clientY - rect.top) / zoom,
    };
  }
  function tap(e: ReactPointerEvent<HTMLCanvasElement>) {
    const w = world.current;
    if (!w) return;
    const point = pointAt(e, w.zoom);
    if (overBucket(w.room, point)) return;
    const spot = spotAt(w.room, point);
    act((s, room) => (spot ? useSpot(s, room, spot) : walkTo(s, room, point)));
  }
  function steer(e: ReactPointerEvent<HTMLDivElement>) {
    const drag = stick.current;
    if (!drag || drag.id !== e.pointerId) return;
    const dx = e.clientX - drag.center.x;
    const dy = e.clientY - drag.center.y;
    const scale = Math.max(drag.radius, Math.hypot(dx, dy));
    const x = dx / scale;
    const y = dy / scale;
    drag.input = Math.hypot(dx, dy) < 3 ? { x: 0, y: 0 } : { x, y };
    e.currentTarget.style.setProperty("--x", x * drag.radius + "px");
    e.currentTarget.style.setProperty("--y", y * drag.radius + "px");
  }

  function resetStick(e?: ReactPointerEvent<HTMLDivElement>) {
    if (e && stick.current?.id !== e.pointerId) return;
    stick.current = null;
    joystick.current?.removeAttribute("data-dragging");
    joystick.current?.style.removeProperty("--x");
    joystick.current?.style.removeProperty("--y");
  }

  return (
    <div className="playroom" ref={wrapRef}>
      <canvas
        ref={canvasRef}
        tabIndex={0}
        role="application"
        aria-label={`${name} in the ${worlds.find((w) => w.id === place)!.name}. Walk with WASD, ZQSD or the arrow keys, press E to interact. The paint bucket changes the world.`}
        onPointerDown={tap}
        onClick={(e) => {
          // Opening on the click keeps the same tap from dismissing the card.
          const w = world.current;
          if (w && overBucket(w.room, pointAt(e, w.zoom))) openPicker();
        }}
      />
      <div
        ref={joystick}
        className="joystick"
        role="group"
        aria-label="Drag to walk"
        onPointerDown={(e) => {
          if (stick.current || e.button !== 0) return;
          const ring = e.currentTarget;
          ring.setPointerCapture(e.pointerId);
          const rect = ring.getBoundingClientRect();
          stick.current = {
            id: e.pointerId,
            center: {
              x: rect.left + rect.width / 2,
              y: rect.top + rect.height / 2,
            },
            radius: (rect.width - ring.firstElementChild!.clientWidth) / 2,
            input: { x: 0, y: 0 },
          };
          ring.dataset.dragging = "";
          steer(e);
        }}
        onPointerMove={steer}
        onPointerUp={resetStick}
        onPointerCancel={resetStick}
        onLostPointerCapture={resetStick}
        onContextMenu={(e) => e.preventDefault()}
      >
        <span />
      </div>
      <button className="interact" aria-label="Interact" onClick={use}>
        E
      </button>
      <WorldPicker ref={picker} value={place} dark={dark} onPick={repaint} />
    </div>
  );
}
