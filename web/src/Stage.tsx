import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  ArrowLeft,
  Hand,
  Laptop,
  Monitor,
  Moon,
  Play,
  RotateCcw,
  Sparkles,
  Sun,
} from "lucide-react";
import { activities, renderClip } from "./activities";
import { equip } from "./accessories";
import { Art } from "./Art";
import type { Choice } from "./export";
import { PromptButton, ShareButton, ZipButton } from "./ExportActions";
import { Burst, Pills } from "./motion";
import { PlayRoom, type PlayHandle } from "./PlayRoom";
import type { Player } from "./usePlayer";

export type Mode = "studio" | "play";
export type Backdrop = "Auto" | "Light" | "Dark";
export type Zoom = number | "auto";

const GitHubMark = () => (
  <svg width="15" height="15" viewBox="0 0 16 16" fill="currentColor">
    <path d="M8 0a8 8 0 0 0-2.53 15.59c.4.07.55-.17.55-.38l-.01-1.49c-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82a7.6 7.6 0 0 1 4 0c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48l-.01 2.2c0 .21.15.46.55.38A8 8 0 0 0 8 0Z" />
  </svg>
);

export function Brand() {
  return (
    <h1>
      <span className="buddies" role="img" aria-label="Pip, Codex and Gemini">
        {["claude", "codex", "gemini"].map((id) => (
          <img
            key={id}
            src={`/agents/${id}-classic/1x.png`}
            width="32"
            height="32"
            alt=""
          />
        ))}
      </span>
      chibi-agents
    </h1>
  );
}
const themes = [
  ["Auto", <Monitor />, "Auto theme"],
  ["Light", <Sun />, "Light theme"],
  ["Dark", <Moon />, "Dark theme"],
] as const;
export function HeaderTools({
  repo,
  backdrop,
  onBackdrop,
  children,
}: {
  repo: string;
  backdrop: Backdrop;
  onBackdrop: (value: Backdrop) => void;
  children?: ReactNode;
}) {
  return (
    <div className="bar">
      {children}
      <a
        className="glass round compact"
        aria-label="GitHub"
        href={repo}
        target="_blank"
        rel="noreferrer"
      >
        <GitHubMark />
        <span>GitHub</span>
      </a>
      <Pills
        className="round theme"
        label="Theme"
        options={themes}
        value={backdrop}
        onPick={onBackdrop}
      />
    </div>
  );
}
export function Stage({
  title,
  item,
  player,
  mode,
  light,
  grid,
  backdrop,
  zoom,
  burst,
  repo,
  toast,
  summary,
  onGallery,
  canReset,
  onReset,
  onShare,
  onMode,
  onBackdrop,
  notify,
}: {
  title: string;
  item: Choice;
  player: Player;
  mode: Mode;
  light: boolean;
  grid: boolean;
  backdrop: Backdrop;
  zoom: Zoom;
  /** Goes up whenever the character changes, to celebrate it. */
  burst: number;
  repo: string;
  toast: ReactNode;
  /** One line about the whole library. */
  summary: string;
  onGallery: () => void;
  canReset: boolean;
  onReset: () => void;
  onShare: () => string;
  onMode: (mode: Mode) => void;
  onBackdrop: (backdrop: Backdrop) => void;
  notify: (message: string, ok?: boolean) => void;
}) {
  const ref = useRef<HTMLElement>(null);
  const room = useRef<PlayHandle>(null);
  const [resets, setResets] = useState(0);
  const [box, setBox] = useState({ width: 0, height: 0 });
  const { sprite, accessory } = item;
  const worn = useMemo(() => equip(sprite, accessory), [sprite, accessory]);
  const clip = useMemo(
    () =>
      activities.includes(player.anim) && player.anim.id !== "idle"
        ? renderClip(worn, player.anim)
        : worn,
    [worn, player.anim],
  );
  const items = useMemo(() => [item], [item]);
  useLayoutEffect(() => {
    const el = ref.current!;
    const measure = () =>
      setBox({ width: el.clientWidth, height: el.clientHeight });
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (mode !== "play") return;
    const leave = (e: KeyboardEvent) => {
      if (e.key === "Escape") onMode("studio");
    };
    window.addEventListener("keydown", leave);
    return () => window.removeEventListener("keydown", leave);
  }, [mode, onMode]);

  const { width, height } = sprite.size;
  // Leaves headroom for the tallest accessory, so equipping never resizes.
  const headroom = (width / 16) * 6;
  const normalScale =
    zoom === "auto"
      ? Math.max(
          1,
          Math.floor(
            Math.min(
              (box.height - (box.height > 560 ? 190 : 130)) /
                (height + headroom),
              (box.width - 48) / (width * 1.35),
            ),
          ),
        )
      : zoom;
  const scale =
    clip !== worn && zoom === "auto"
      ? Math.max(
          1,
          Math.floor(
            Math.min(
              (box.height - (box.height > 560 ? 208 : 128)) / clip.size.height,
              (box.width - 24) / clip.size.width,
            ),
          ),
        )
      : normalScale;
  const idle = sprite.frames.idle;
  const gap = idle.length - 1 - idle.findLastIndex((row) => /[^.]/.test(row));
  const head = idle.findIndex((row) => /[^.]/.test(row));
  // Centers the drawn body, ignoring empty rows and whatever is worn.
  const centered = (box.height - (height - gap - head) * scale) / 2;
  // Tall headwear pushes the character down, away from the header.
  const wornHead = worn.frames.idle.findIndex((row) => /[^.]/.test(row));
  const wornTall = (worn.size.height - gap - wornHead) * scale;
  const lowest = Math.min(centered, box.height > 560 ? 112 : 66);
  const feet = Math.max(lowest, Math.min(centered, box.height - 64 - wornTall));
  const bottom = Math.round(
    clip === worn
      ? feet - gap * scale
      : (box.height - clip.size.height * scale) / 2,
  );
  const top = box.height - bottom - (height - head) * scale;

  return (
    <section
      ref={ref}
      className={`stage ${grid && mode === "studio" ? "Grid" : ""} ${mode}`}
      aria-label="Character stage"
    >
      {mode === "studio" ? (
        <div key="studio" className="view">
          <div
            key={sprite.id + (accessory?.id ?? "")}
            className="character"
            style={{ bottom }}
          >
            <Art
              sprite={clip}
              pose={player.shown}
              scale={scale}
              flip={player.mirrored}
              {...player.offset}
              label={title}
            />
          </div>
          {player.playing && player.motion === "wave" && (
            <span
              className="hello"
              style={{
                top: Math.max(56, top - 18),
                left: `calc(50% + ${width * scale * 0.36}px)`,
              }}
            >
              hi!
            </span>
          )}
          <Burst run={burst} />
        </div>
      ) : (
        <div key="play" className="view">
          <PlayRoom
            ref={room}
            sprite={worn}
            spriteScale={sprite.category === "classic" ? 2 : 1}
            dark={!light}
            name={title}
          />
        </div>
      )}

      <header>
        {mode === "play" ? (
          <button
            key="studio"
            className="glass round"
            onClick={() => onMode("studio")}
          >
            <ArrowLeft />
            Back to Studio
          </button>
        ) : (
          <div className="bar">
            <Brand />
            <button key="gallery" className="glass round" onClick={onGallery}>
              <ArrowLeft />
              All Agents
            </button>
          </div>
        )}
        <HeaderTools repo={repo} backdrop={backdrop} onBackdrop={onBackdrop}>
          {mode === "studio" && (
            <button
              className="glass round compact"
              aria-label="Reset"
              title="Reset to default"
              disabled={!canReset}
              onClick={() => {
                setResets((n) => n + 1);
                onReset();
              }}
            >
              <RotateCcw key={resets} className={resets ? "unwind" : ""} />
              <span>Reset</span>
            </button>
          )}
          <ShareButton link={onShare} notify={notify} />
        </HeaderTools>
      </header>

      {toast}

      {mode === "play" ? (
        <footer key="play-controls" className="game">
          <div className="stage-actions">
            <button className="glass" onClick={() => room.current?.use("desk")}>
              <Laptop />
              Work
            </button>
            <button
              className="glass"
              onClick={() => room.current?.use("couch")}
            >
              <Moon />
              Sleep
            </button>
            <button
              className="glass"
              onClick={() => room.current?.gesture("wave")}
            >
              <Hand />
              Wave
            </button>
            <button
              className="glass"
              onClick={() => room.current?.gesture("sparkle")}
            >
              <Sparkles />
              Sparkle
            </button>
          </div>
          <p>
            <kbd>WASD</kbd>, <kbd>ZQSD</kbd> or <kbd>Arrows</kbd> to walk{" "}
            <kbd>E</kbd> to interact <kbd>Esc</kbd> to leave
          </p>
        </footer>
      ) : (
        <footer key="studio-controls">
          <div className="stage-actions">
            <PromptButton
              className="glass"
              items={items}
              label="Copy Prompt"
              notify={notify}
            />
            <button className="primary cta" onClick={() => onMode("play")}>
              <Play className="solid" />
              Play in Mini-Office
            </button>
            <ZipButton
              className="glass"
              items={items}
              label="Download ZIP"
              notify={notify}
            />
          </div>
          <p>{summary}</p>
        </footer>
      )}
    </section>
  );
}
