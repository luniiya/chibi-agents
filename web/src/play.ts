import type { Facing } from "./library";

/** Playground rules, free of any drawing. Positions are feet, in room pixels. */
export type SpotId = "desk" | "couch";
/** Everything E can reach. The paint bucket opens the world picker. */
export type Thing = SpotId | "bucket";
export type Point = { x: number; y: number };
export type Room = {
  w: number;
  h: number;
  /** Where the back wall meets the floor. */
  wall: number;
  /** Lowest row the feet can reach. */
  floor: number;
  spots: Record<SpotId, { seat: Point; approach: Point; w: number }>;
  /** Where the paint bucket stands. */
  bucket: Point;
};
export type Gesture = "sparkle" | "wave";
export type State = Point & {
  facing: Facing;
  moving: boolean;
  seat: SpotId | null;
  hop: { from: Point; to: Point; t: number } | null;
  gesture: { kind: Gesture; t: number } | null;
  /**
   * A state loops until the character moves on. An animation has a length,
   * plays once and then hands back to the state it interrupted, if any.
   */
  activity: Activity | null;
  target: (Point & { spot?: SpotId }) | null;
};

export type Activity = {
  id: string;
  t: number;
  /** Seconds a one-shot lasts. States have none and loop. */
  length?: number;
  /** The state to go back to once a one-shot is over. */
  then?: Activity | null;
};

const SPEED = 64;
const HOP_SECONDS = 0.28;
const GESTURE_SECONDS = 1.6;
const REACH = 26;
const MARGIN = 16;

export function makeRoom(w: number, h: number, reserve = 6): Room {
  const floor = h - reserve;
  const wall = Math.round(floor * 0.38);
  const spot = (at: number, width: number) => {
    const x = Math.round(w * at);
    return {
      seat: { x, y: wall + 15 },
      approach: { x, y: Math.min(floor, wall + 38) },
      w: width,
    };
  };
  return {
    w,
    h,
    wall,
    floor,
    spots: { desk: spot(0.26, 64), couch: spot(0.73, 70) },
    bucket: {
      x: Math.round(w * 0.87),
      y: Math.round(wall + (floor - wall) * 0.6),
    },
  };
}

const clampTo = (room: Room, p: Point): Point => ({
  x: Math.min(room.w - MARGIN, Math.max(MARGIN, p.x)),
  y: Math.min(room.floor, Math.max(Math.min(room.floor, room.wall + 34), p.y)),
});

export function spawn(room: Room): State {
  return {
    ...clampTo(room, { x: room.w / 2, y: (room.wall + room.floor) / 2 + 14 }),
    facing: "down",
    moving: false,
    seat: null,
    hop: null,
    gesture: null,
    activity: null,
    target: null,
  };
}

/** Keeps the character in place when the room changes size. */
export function refit(s: State, from: Room, to: Room): State {
  const p = s.seat
    ? to.spots[s.seat].seat
    : clampTo(to, { x: (s.x / from.w) * to.w, y: (s.y / from.h) * to.h });
  return { ...s, ...p, hop: null, target: null, moving: false };
}

function hopTo(s: State, to: Point): State {
  return {
    ...s,
    ...to,
    hop: { from: { x: s.x, y: s.y }, to, t: 0 },
    facing: "down",
    moving: false,
    target: null,
    gesture: null,
    activity: null,
  };
}
const stand = (s: State, room: Room): State =>
  s.seat ? { ...hopTo(s, room.spots[s.seat].approach), seat: null } : s;

export function walkTo(s: State, room: Room, point: Point): State {
  return {
    ...stand(s, room),
    gesture: null,
    activity: null,
    target: clampTo(room, point),
  };
}

export function useSpot(s: State, room: Room, spot: SpotId): State {
  if (s.seat === spot) return s;
  return {
    ...stand(s, room),
    gesture: null,
    activity: null,
    target: { ...room.spots[spot].approach, spot },
  };
}

export function gesture(s: State, room: Room, kind: Gesture): State {
  return {
    ...stand(s, room),
    moving: false,
    target: null,
    facing: "down",
    gesture: { kind, t: 0 },
    activity: null,
  };
}

/**
 * Performs an activity on the spot, getting up first. Idle just stops.
 * Give a one-shot its length in seconds, so it ends on its own.
 */
export function perform(
  s: State,
  room: Room,
  id: string,
  length?: number,
): State {
  const resting = s.activity?.length ? s.activity.then : s.activity;
  return {
    ...stand(s, room),
    moving: false,
    target: null,
    facing: "down",
    gesture: null,
    activity:
      id === "idle"
        ? null
        : length
          ? { id, t: 0, length, then: s.seat ? null : (resting ?? null) }
          : { id, t: 0 },
  };
}

/** The closest thing in reach of a standing character. */
export function nearby(s: State, room: Room): Thing | null {
  if (s.seat) return null;
  let best: Thing | null = null;
  let reach = REACH;
  for (const id of ["desk", "couch", "bucket"] as const) {
    const p = id === "bucket" ? room.bucket : room.spots[id].approach;
    const distance = Math.hypot(s.x - p.x, s.y - p.y);
    if (distance < reach) [best, reach] = [id, distance];
  }
  return best;
}

/** E or Space: get up, use what is in reach, or sparkle. */
export function interact(s: State, room: Room): State {
  if (s.seat) return stand(s, room);
  const thing = nearby(s, room);
  // The picker is up to the view, the character only stops for it.
  if (thing === "bucket") return { ...s, moving: false, target: null };
  return thing ? useSpot(s, room, thing) : gesture(s, room, "sparkle");
}

/** Whether a point is on the paint bucket, with some room for thumbs. */
export function overBucket({ bucket }: Room, p: Point) {
  return (
    Math.abs(p.x - bucket.x) <= 13 && p.y > bucket.y - 28 && p.y < bucket.y + 6
  );
}

/** The furniture under a point, if any. */
export function spotAt(room: Room, p: Point): SpotId | null {
  for (const id of ["desk", "couch"] as const) {
    const { seat, w } = room.spots[id];
    if (
      Math.abs(p.x - seat.x) <= w / 2 &&
      p.y > seat.y - 34 &&
      p.y < seat.y + 14
    )
      return id;
  }
  return null;
}

function facingOf(dx: number, dy: number): Facing {
  if (Math.abs(dx) >= Math.abs(dy)) return dx < 0 ? "left" : "right";
  return dy < 0 ? "up" : "down";
}

export function step(s: State, room: Room, input: Point, dt: number): State {
  if (s.hop) {
    const t = s.hop.t + dt / HOP_SECONDS;
    return { ...s, hop: t < 1 ? { ...s.hop, t } : null };
  }
  const steering = input.x !== 0 || input.y !== 0;
  if (steering && s.seat) return stand(s, room);
  if (s.gesture && !steering) {
    const t = s.gesture.t + dt / GESTURE_SECONDS;
    return { ...s, gesture: t < 1 ? { ...s.gesture, t } : null };
  }
  if (s.activity && !steering) {
    const t = s.activity.t + dt;
    const { length, then = null } = s.activity;
    // A one-shot is over, so the state it interrupted carries on.
    if (length && t >= length) return { ...s, activity: then };
    return { ...s, activity: { ...s.activity, t } };
  }
  const target = steering ? null : s.target;
  const dx = target ? target.x - s.x : input.x;
  const dy = target ? target.y - s.y : input.y;
  const distance = Math.hypot(dx, dy);
  if (!steering && !target) return s.moving ? { ...s, moving: false } : s;
  // Preserve partial stick deflection while capping diagonal keyboard speed.
  const reach = SPEED * dt * (target ? 1 : Math.min(1, distance));
  if (target && distance <= reach) {
    const arrived = { ...s, x: target.x, y: target.y, target: null };
    return target.spot
      ? { ...hopTo(arrived, room.spots[target.spot].seat), seat: target.spot }
      : { ...arrived, moving: false };
  }
  return {
    ...s,
    ...clampTo(room, {
      x: s.x + (dx / distance) * reach,
      y: s.y + (dy / distance) * reach,
    }),
    facing: facingOf(dx, dy),
    moving: true,
    gesture: null,
    activity: null,
    target,
  };
}

/** Where the feet are drawn, including the arc of a hop. */
export function drawnAt({ x, y, hop }: State): Point {
  if (!hop) return { x: Math.round(x), y: Math.round(y) };
  const { from, to, t } = hop;
  return {
    x: Math.round(from.x + (to.x - from.x) * t),
    y: Math.round(from.y + (to.y - from.y) * t - Math.sin(Math.PI * t) * 12),
  };
}
