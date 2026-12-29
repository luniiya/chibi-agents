import {
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  type PointerEvent as ReactPointerEvent,
  type Ref,
} from "react";
import type { Accessory, Sprite } from "../../scripts/schema";
import {
  facingAnimation,
  frameAt,
  poseAnimation,
  type Facing,
} from "./library";
import { equip } from "./accessories";
import { drawBubble, messageFor, type BubbleMessage } from "./bubble.ts";
import { activitiesFor, clipDrop, renderClip, tickMs } from "./activities";
import { reducedMotion } from "./motion";
import { pixels } from "./pixels";
import {
  drawnAt,
  gesture,
  interact,
  makeRoom,
  nearbySpot,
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
  drawFront,
  drawGlyph,
  drawRoom,
  drawShadow,
  spotLabel,
  themeFor,
  type Glyph,
} from "./room";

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
};
const confetti = ["#ffd34d", "#ff9ec4", "#a99bf5", "#7fd8f5", "#8fdc9a"];
const codeInk = ["#5fc9a8", "#8f80ec", "#f09a5a"];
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
  ref,
}: {
  sprite: Sprite;
  bubble?: BubbleMessage;
  accessory?: Accessory;
  spriteScale: number;
  dark: boolean;
  name: string;
  ref: Ref<PlayHandle>;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const world = useRef<{ room: Room; state: State; zoom: number } | null>(null);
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
    const firstRow = idle.findIndex((row) => /[^.]/.test(row));
    return {
      feet: (lastRow + 1) * spriteScale,
      under: (idle.length - 1 - lastRow) * spriteScale,
      tall: (lastRow + 1 - firstRow) * spriteScale,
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
  const live = useRef({ sprite, look, dark, bubble });
  live.current = { sprite, look, dark, bubble };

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
  function use() {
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
      act((s, room) => perform(s, room, id));
      canvasRef.current?.focus({ preventScroll: true });
    },
    performing: () => world.current?.state.activity?.id,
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
      nextParticle = 0,
      raf = 0;

    function emit(s: State) {
      if (clock < nextParticle || s.hop) return;
      if (s.seat === "couch") {
        nextParticle = clock + 0.9;
        particles.current.push({
          x: s.x + 14,
          y: s.y - live.current.look.tall - 1,
          vx: 5,
          vy: -11,
          age: 0,
          life: 2,
          glyph: "z",
          color: live.current.dark ? "#b9aefa" : "#7a6bd0",
        });
      } else if (s.seat === "desk") {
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
    }

    function draw(s: State, room: Room) {
      const { sprite, look, dark, bubble } = live.current;
      const c = themeFor(dark);
      const at = drawnAt(s);
      const seated = s.seat && !s.hop;
      const anim = seated
        ? poseAnimation(sprite, s.seat === "desk" ? "work" : "sleep")
        : facingAnimation(sprite, s.moving ? "walk" : "idle", s.facing);
      const tick = Math.floor(clock / (s.moving ? 0.14 : 0.2));
      const activity =
        !s.hop && s.activity && look.can(s.activity.id) ? s.activity : null;
      const { canvas: image, head } = activity
        ? look.clip(activity.id, activity.t)
        : look.frame(frameAt(anim, tick), !!anim.flip);
      // Both canvases end the same distance below the feet, plus the drop.
      const above = activity
        ? image.height - look.drop(activity.id) - look.under
        : look.feet;
      const sway = s.gesture ? [0, 1, 0, -1][tick % 4] : 0;
      const bob = s.gesture && tick % 2 ? 1 : 0;

      const paintCharacter = () =>
        g.drawImage(
          image,
          at.x - Math.floor(image.width / 2) + sway,
          at.y - above - bob,
        );
      drawRoom(g, room, c);
      drawBehind(g, room, c);
      if (s.seat) paintCharacter();
      drawFront(g, room, c, s.seat === "desk" && tick % 2 === 0);
      const near = nearbySpot(s, room);
      if (near && !s.hop && !s.target && !s.gesture && !activity) {
        const label = spotLabel(room, near);
        drawBubble(
          g,
          { kind: "speech", text: "E" },
          label.x,
          label.y - (tick % 4 < 2 ? 0 : 1),
          dark,
        );
      }
      if (!s.seat) {
        const ground = s.hop ? s.hop.to.y : at.y;
        drawShadow(g, c, at.x, ground);
        paintCharacter();
      }
      const message =
        messageFor(bubble, activity?.id) ??
        (s.gesture
          ? {
              kind: "speech" as const,
              text: s.gesture.kind === "wave" ? "hi" : "♥",
            }
          : undefined);
      if (message)
        drawBubble(g, message, at.x, at.y - above + head - 3 - bob, dark);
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
        emit(w.state);
        const still = reducedMotion();
        particles.current = particles.current
          .map((p) => ({
            ...p,
            age: p.age + dt,
            x: still ? p.x : p.x + p.vx * dt,
            y: still ? p.y : p.y + p.vy * dt,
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

  function tap(e: ReactPointerEvent<HTMLCanvasElement>) {
    const w = world.current;
    if (!w) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const point = {
      x: (e.clientX - rect.left) / w.zoom,
      y: (e.clientY - rect.top) / w.zoom,
    };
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
        aria-label={`${name} in a small office. Walk with WASD, ZQSD or the arrow keys, press E to interact.`}
        onPointerDown={tap}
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
    </div>
  );
}
