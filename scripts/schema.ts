import { z } from "zod";
// The site's CSP forbids eval, and zod would otherwise probe for it with
// Function(""), which logs a violation on every page load.
z.config({ jitless: true });
const label = z
  .string()
  .max(40)
  .regex(/^[a-zA-Z0-9 ·+_./()-]+$/)
  .trim()
  .min(1);
const categorySchema = z.enum(["classic", "pastel-chibi"]);
export const spriteSchema = z
  .strictObject({
    id: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
    name: label,
    family: label,
    category: categorySchema,
    size: z.strictObject({ width: z.number(), height: z.number() }),
    author: label,
    license: z.enum(["MIT", "CC-BY-NC-SA-4.0"]),
    tags: z.array(label).min(1),
    palette: z.record(
      z
        .string()
        .regex(/^[!-~]$/)
        .refine((k) => k !== "."),
      z.string().regex(/^#[\da-f]{6}$/i),
    ),
    frames: z.record(
      z.string().regex(/^[a-z]+(_[a-z]+)*\d*$/),
      z.array(z.string()),
    ),
  })
  .superRefine(({ family, category, size, frames, palette, license }, ctx) => {
    const capybara = family === "qwen" && category === "classic";
    if (license !== (capybara ? "CC-BY-NC-SA-4.0" : "MIT"))
      fail("Incorrect sprite license");
    const [w, h] = capybara
      ? [32, 40]
      : category === "classic"
        ? [16, 16]
        : [32, 34];
    function fail(message: string) {
      ctx.addIssue({ code: "custom", message });
    }
    if (size.width !== w || size.height !== h) fail("Expected " + w + "×" + h);
    if (!frames.idle) fail("Missing idle");
    for (const [pose, rows] of Object.entries(frames)) {
      if (rows.length !== h || rows.some((row) => row.length !== w))
        fail(pose + " has incorrect dimensions");
      if (!rows.join("").replaceAll(".", "")) fail(pose + " is empty");
      for (const k of new Set(rows.join("")))
        if (k !== "." && !Object.hasOwn(palette, k))
          fail(pose + " missing color " + k);
    }
  });
export type Sprite = z.infer<typeof spriteSchema>;
export type Entry = Omit<Sprite, "palette" | "frames"> & { poses: string[] };

const spot = z.tuple([z.int(), z.int()]);
const headSchema = z.strictObject({
  top: spot,
  tuft: spot.optional(),
  ears: z.tuple([spot, spot]),
  pin: spot,
  eyes: z.tuple([spot, spot]).optional(),
  /** The sprite already draws its own cheeks. */
  blush: z.boolean().optional(),
});
const layerSchema = z.strictObject({
  category: categorySchema.optional(),
  at: z.enum([
    "top",
    "tuft",
    "pin",
    "ear_left",
    "ear_right",
    "eye_left",
    "eye_right",
    "bridge",
  ]),
  dx: z.int(),
  dy: z.int(),
  rows: z.array(z.string().min(1)).min(1),
  /** Used on every other walk step. */
  alt: z.array(z.string().min(1)).optional(),
  /** Additional frames after rows, in playback order. */
  cycle: z.array(z.array(z.string().min(1)).min(1)).optional(),
  views: z.array(z.enum(["front", "side", "back"])).optional(),
  icon: z.boolean().optional(),
});
const inks = z.record(
  z.string().regex(/^[!-~]$/),
  z.string().regex(/^#[\da-f]{6}$/i),
);
const ink = z.string().regex(/^[!-~]$/);
/**
 * Clothes for the lower body. They recolor the sprite's own pixels from the
 * waist down, so they follow every body shape, pose and step.
 */
const waistSchema = z.strictObject({
  /** The belt, and the buckle on its front. */
  belt: ink,
  buckle: ink,
  /** Its shaded edge on fine sprites. */
  buckleShade: ink,
  /** Highlight, cloth and shadow of the pants. */
  pants: z.tuple([ink, ink, ink]),
  /** The same in a darker cloth, for bodies already close to the first. */
  darkPants: z.tuple([ink, ink, ink]),
  /** How it looks on its own, in the Wear tab. */
  icon: z.array(z.string().min(1)).min(1),
});
const accessorySchema = z
  .strictObject({
    id: z.string().regex(/^[a-z]+(_[a-z]+)*$/),
    name: label,
    palette: inks,
    /** Replaces the palette on characters with dark or busy eyes. */
    brightPalette: inks.optional(),
    exclude: z.array(z.string()).optional(),
    layers: z.array(layerSchema),
    waist: waistSchema.optional(),
  })
  .superRefine(({ layers, palette, waist }, ctx) => {
    const missing = (k: string) =>
      k !== "." &&
      !Object.hasOwn(palette, k) &&
      ctx.addIssue({ code: "custom", message: "Missing color " + k });
    if (!layers.length && !waist)
      ctx.addIssue({ code: "custom", message: "Nothing to wear" });
    for (const { rows, alt = [], cycle = [] } of layers)
      for (const k of new Set([...rows, ...alt, ...cycle.flat()].join("")))
        missing(k);
    if (waist) {
      const { icon, pants, darkPants, belt, buckle, buckleShade } = waist;
      for (const k of new Set([
        ...icon.join(""),
        ...pants,
        ...darkPants,
        belt,
        buckle,
        buckleShade,
      ]))
        missing(k);
    }
  });
/** Coordinates are on a 16px grid, relative to the first row of the head. */
export const accessoriesSchema = z.strictObject({
  accessories: z.array(accessorySchema),
  /** Keyed by sprite id, or by category as a fallback. */
  heads: z.record(
    z.string(),
    z.strictObject({
      front: headSchema,
      side: headSchema.optional(),
      brightRims: z.boolean().optional(),
      /** Dedicated eye colors that should show through rims and blush. */
      eyeInk: z.string().optional(),
    }),
  ),
});
export type Head = z.infer<typeof headSchema>;
export type Layer = z.infer<typeof layerSchema>;
export type Accessory = z.infer<typeof accessorySchema>;
