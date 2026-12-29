import { useLayoutEffect, useRef } from "react";
import { bubbleLayout, drawBubble, type BubbleMessage } from "./bubble.ts";
export function Bubble({
  kind,
  text,
  dark = false,
  maxWidth = 142,
  scale = 2,
}: BubbleMessage & { dark?: boolean; maxWidth?: number; scale?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const layout = bubbleLayout(text, maxWidth);
  const width = layout.width,
    height = layout.height + (kind === "speech" ? 3 : 6);
  useLayoutEffect(() => {
    const g = ref.current!.getContext("2d")!;
    g.clearRect(0, 0, width, height);
    drawBubble(g, { kind, text }, width / 2, height, dark, maxWidth);
  }, [kind, text, dark, width, height, maxWidth]);
  return (
    <canvas
      role="img"
      aria-label={text}
      ref={ref}
      width={width}
      height={height}
      style={{
        display: "block",
        imageRendering: "pixelated",
        width: width * scale,
        height: height * scale,
      }}
    />
  );
}
