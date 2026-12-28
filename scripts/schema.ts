import { z } from "zod";
const label = z.string().trim().min(1);
export const spriteSchema = z
  .strictObject({
    id: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
    name: label,
    family: label,
    category: z.enum(["classic", "pastel-chibi"]),
    size: z.strictObject({ width: z.number(), height: z.number() }),
    author: label,
    license: z.literal("MIT"),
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
  .superRefine(({ category, size, frames, palette }, ctx) => {
    const [w, h] = category === "classic" ? [16, 16] : [32, 34];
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
