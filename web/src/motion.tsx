import {
  useLayoutEffect,
  useRef,
  type CSSProperties,
  type ReactNode,
} from "react";

export const reducedMotion = () =>
  matchMedia("(prefers-reduced-motion: reduce)").matches;

const inks = ["#ffd34d", "#ff9ec4", "#a99bf5", "#7fd8f5", "#8fdc9a"];
const bits = Array.from({ length: 12 }, (_, i) => {
  const angle = (i / 12) * Math.PI * 2 + (i % 2) * 0.2;
  const reach = i % 2 ? 1 : 0.68;
  return {
    "--x": (Math.cos(angle) * reach).toFixed(2),
    "--y": (Math.sin(angle) * reach).toFixed(2),
    "--c": inks[i % inks.length],
    "--s": i % 3 ? "4px" : "6px",
  } as CSSProperties;
});

/** Square sparkles that pop outward each time `run` goes up. */
export function Burst({ run }: { run: number }) {
  if (!run) return null;
  return (
    <span key={run} className="burst" aria-hidden="true">
      {bits.map((style, i) => (
        <i key={i} style={style} />
      ))}
    </span>
  );
}

/** A row of toggles with an indicator that slides to the active one. */
export function Pills<T extends string | number>({
  label,
  options,
  value,
  className = "",
  onPick,
}: {
  label: string;
  /** Value, content and an accessible name for icon-only content. */
  options: readonly (readonly [T, ReactNode, string?])[];
  value: T;
  className?: string;
  onPick: (value: T) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = ref.current!;
    const measure = () => {
      const on = el.querySelector<HTMLElement>('[aria-pressed="true"]');
      el.style.setProperty("--left", (on?.offsetLeft ?? 0) + "px");
      el.style.setProperty("--width", (on?.offsetWidth ?? 0) + "px");
    };
    measure();
    // Only animate moves, not the first placement.
    const frame = requestAnimationFrame(() => (el.dataset.ready = ""));
    const observer = new ResizeObserver(measure);
    for (const child of el.querySelectorAll("button")) observer.observe(child);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [value, options.length]);
  return (
    <div
      ref={ref}
      className={"pills " + className}
      role="group"
      aria-label={label}
    >
      <span className="thumb" aria-hidden="true" />
      {options.map(([id, content, name]) => (
        <button
          key={id}
          aria-label={name}
          title={name}
          aria-pressed={id === value}
          onClick={() => onPick(id)}
        >
          {content}
        </button>
      ))}
    </div>
  );
}
