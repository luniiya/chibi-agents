import { memo, useLayoutEffect, useRef } from "react";
import type { Sprite } from "../../scripts/schema";
import { pixels } from "./pixels";

type Props = {
  sprite: Sprite;
  pose: string;
  scale: number;
  flip?: boolean;
  /** Offset in native sprite pixels, so motion stays on the pixel grid. */
  x?: number;
  y?: number;
  label?: string;
};

/** Draws one frame at native size and scales it with nearest-neighbor CSS. */
export const Art = memo(function Art({
  sprite,
  pose,
  scale,
  flip = false,
  x = 0,
  y = 0,
  label,
}: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const { width, height } = sprite.size;
  useLayoutEffect(() => {
    const { data } = pixels(sprite, pose, 1, flip);
    ref
      .current!.getContext("2d")!
      .putImageData(new ImageData(data, width, height), 0, 0);
  }, [sprite, pose, flip, width, height]);
  return (
    <canvas
      ref={ref}
      width={width}
      height={height}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      style={{
        width: width * scale,
        height: height * scale,
        transform:
          x || y ? `translate(${x * scale}px, ${y * scale}px)` : undefined,
      }}
    />
  );
});

/** Scale that brings 16px and 32px sprites to a similar on-screen size. */
export const fit = (sprite: Sprite, pastelScale: number) =>
  sprite.category === "classic" ? pastelScale * 2 : pastelScale;
