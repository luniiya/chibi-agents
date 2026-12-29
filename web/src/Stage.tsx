import { wordmark } from "./wordmark";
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
  BookOpen,
  Hand,
  Monitor,
  Moon,
  Play,
  RotateCcw,
  Smile,
  Star,
  Sun,
} from "lucide-react";
import { activitiesFor, clipDrop, renderClip, sceneDrop } from "./activities";
import { spinningIdle } from "./library";
import { equip, spins, itemsOf } from "./accessories";
import { Bubble } from "./Bubble.tsx";
import { bubbleLayout, messageFor } from "./bubble.ts";
import { Art, fit } from "./Art";
import type { Choice } from "./export";
import { PromptButton, ShareButton, ZipButton } from "./ExportActions";
import { Burst, Pills } from "./motion";
import { PlayRoom, type PlayHandle } from "./PlayRoom";
import { ClipTiles } from "./Tile";
import { maxFavorites } from "./favorites";
import { spots } from "./spots";
import type { Player } from "./usePlayer";
import type { WorldId } from "./worlds";

export type Mode = "studio" | "play";
export type Backdrop = "Auto" | "Light" | "Dark";

const GitHubMark = () => (
  <svg width="15" height="15" viewBox="0 0 16 16" fill="currentColor">
    <path d="M8 0a8 8 0 0 0-2.53 15.59c.4.07.55-.17.55-.38l-.01-1.49c-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82a7.6 7.6 0 0 1 4 0c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48l-.01 2.2c0 .21.15.46.55.38A8 8 0 0 0 8 0Z" />
  </svg>
);

const lettering = wordmark.runs
  .map(({ x, y, width }) => `M${x} ${y}h${width}v1h-${width}z`)
  .join("");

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
      <svg
        role="img"
        aria-label="chibi-agents"
        width={wordmark.width * 2}
        height={wordmark.height * 2}
        viewBox={`0 0 ${wordmark.width} ${wordmark.height}`}
        fill="currentColor"
        shapeRendering="crispEdges"
      >
        <path d={lettering} />
      </svg>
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
      {location.pathname.split("/")[1] !== "docs" && (
        <a className="glass round compact" href="/docs" aria-label="Docs">
          <BookOpen />
          <span>Docs</span>
        </a>
      )}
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
  backdrop,
  burst,
  repo,
  toast,
  summary,
  favorites,
  world,
  onWorld,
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
  backdrop: Backdrop;
  /** Goes up whenever the character changes, to celebrate it. */
  burst: number;
  repo: string;
  toast: ReactNode;
  /** One line about the whole library. */
  summary: string;
  /** Up to nine animations for the office menu. */
  favorites: string[];
  /** The world the office is painted as. */
  world: WorldId;
  onWorld: (world: WorldId) => void;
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
  const menu = useRef<HTMLDivElement>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [resets, setResets] = useState(0);
  const [box, setBox] = useState({ width: 0, height: 0 });
  const { sprite, accessory } = item;
  const worn = useMemo(() => equip(sprite, accessory), [sprite, accessory]);
  const clip = useMemo(
    () =>
      player.animations.includes(player.anim) && player.anim.id !== "idle"
        ? renderClip(sprite, player.anim, accessory, true)
        : worn,
    [worn, sprite, accessory, player.anim, player.animations],
  );
  const moves = useMemo(() => activitiesFor(sprite), [sprite]);
  const starred = useMemo(
    () => moves.filter((a) => favorites.includes(a.id)),
    [moves, favorites],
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
      // The first Escape only closes an open menu.
      if (
        e.key === "Escape" &&
        !document.querySelector(":popover-open:not(.vim)")
      )
        onMode("studio");
    };
    window.addEventListener("keydown", leave);
    return () => window.removeEventListener("keydown", leave);
  }, [mode, onMode]);

  const { height } = sprite.size;
  // Every clip shares one canvas, so sizing the stage to it instead of to the
  // current frame keeps the character still while props come and go.
  const drop = sceneDrop(sprite);
  const envelope = drop * 8;
  const roomy = box.height > 560;
  const message = messageFor(
    item.bubble,
    player.anim.id,
    player.playing && player.motion === "wave"
      ? { kind: "speech" as const, text: "hi!" }
      : undefined,
  );
  const bubbleScale = roomy ? 3 : 2;
  const maxWidth = Math.min(
    142,
    Math.max(16, Math.floor((box.width - 24) / bubbleScale)),
  );
  // Reserve the entire message above the scene, even on the tallest rebound.
  const clearance = message
    ? (bubbleLayout(message.text, maxWidth).height + 6) * bubbleScale + 10
    : 0;
  const over = (roomy ? 64 : 52) + clearance;
  const under = roomy ? 100 : 50;
  const scale = Math.max(
    1,
    Math.floor(
      Math.min(
        (box.height - over - under) / envelope,
        (box.width - 24) / (drop * 9),
      ),
    ),
  );
  const idle = sprite.frames.idle;
  const gap = idle.length - 1 - idle.findLastIndex((row) => /[^.]/.test(row));
  const head = idle.findIndex((row) => /[^.]/.test(row));
  // Centers the drawn body, then keeps the props clear of the header and footer.
  const centered = (box.height - (height - gap - head) * scale) / 2;
  const lowest = under + (gap + drop) * scale;
  const highest = box.height - over - (envelope - drop - gap) * scale;
  const feet = Math.max(lowest, Math.min(centered, highest));
  const bottom = Math.round(
    feet - (gap + clipDrop(sprite, player.anim.id)) * scale,
  );
  const shown =
    spins(accessory) && player.playing && player.anim.id === "idle"
      ? spinningIdle.frames[
          spinningIdle.sequence[player.tick % spinningIdle.sequence.length]
        ]
      : player.shown;
  const rows = clip.frames[shown] ?? idle;
  const first = rows.findIndex((row) => /[^.]/.test(row));
  const bubbleBottom =
    bottom + (rows.length - first - player.offset.y) * scale + 6;

  return (
    <section ref={ref} className={"stage " + mode} aria-label="Character stage">
      {mode === "studio" ? (
        <div key="studio" aria-label="Back to Studio" className="view">
          <div
            key={
              sprite.id +
              itemsOf(accessory)
                .map((a) => a.id)
                .join(",")
            }
            className="character"
            style={{ bottom }}
          >
            <Art
              sprite={clip}
              pose={shown}
              scale={scale}
              flip={player.mirrored}
              {...player.offset}
              label={title}
            />
          </div>
          {message && (
            <div className="stage-bubble" style={{ bottom: bubbleBottom }}>
              <Bubble
                {...message}
                dark={!light}
                scale={bubbleScale}
                maxWidth={maxWidth}
              />
            </div>
          )}
          <Burst run={burst} />
        </div>
      ) : (
        <div key="play" className="view">
          <PlayRoom
            ref={room}
            bubble={item.bubble}
            sprite={sprite}
            accessory={accessory}
            spriteScale={fit(sprite, 1)}
            dark={!light}
            name={title}
            place={world}
            onPlace={onWorld}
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
            <span>Back to Studio</span>
          </button>
        ) : (
          <div className="bar">
            <Brand />
            <button
              key="gallery"
              aria-label="All Agents"
              className="glass round"
              onClick={onGallery}
            >
              <ArrowLeft />
              <span>All Agents</span>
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
            {(["desk", "couch"] as const).map((spot) => {
              const { label, icon: Icon } = spots[world][spot];
              return (
                <button
                  key={spot}
                  className="glass"
                  onClick={() => room.current?.use(spot)}
                >
                  <Icon />
                  {label}
                </button>
              );
            })}
            <button
              className="glass"
              onClick={() => room.current?.gesture("wave")}
            >
              <Hand />
              Wave
            </button>
            <button className="glass" popoverTarget="moves">
              <Smile />
              Animations
            </button>
            <div
              ref={menu}
              id="moves"
              className="moves"
              popover="auto"
              role="group"
              aria-label="Favorite animations"
              onToggle={(e) => setMenuOpen(e.newState === "open")}
            >
              {menuOpen && (
                <ClipTiles
                  sprite={sprite}
                  accessory={accessory}
                  anims={starred}
                  tick={player.tick}
                  active={room.current?.performing()}
                  onPick={(id) => {
                    menu.current?.hidePopover();
                    room.current?.perform(id);
                  }}
                >
                  {Array.from({
                    length:
                      Math.min(maxFavorites, moves.length) - starred.length,
                  }).map((_, i) => (
                    <span
                      key={i}
                      className="vacant"
                      title="Star a move in Studio to fill this slot"
                    >
                      <Star />
                    </span>
                  ))}
                </ClipTiles>
              )}
            </div>
          </div>
          <p>
            <kbd>WASD</kbd>, <kbd>ZQSD</kbd>, <kbd>HJKL</kbd> or{" "}
            <kbd>Arrows</kbd> to walk <kbd>E</kbd> to interact <kbd>Esc</kbd> to
            leave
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
