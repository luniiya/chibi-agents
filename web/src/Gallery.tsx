import { useEffect, useMemo, useState, type CSSProperties } from "react";
import { ArrowUpRight, ChevronLeft, ChevronRight, Search } from "lucide-react";
import type { Sprite } from "../../scripts/schema";
import { Brand, HeaderTools, type Backdrop } from "./Stage";
import { ZipButton } from "./ExportActions";
import { Art, fit } from "./Art";
import { renderClip } from "./activities";
import office from "../../assets/cozy-office.png";
import pastel from "../../assets/showcase-pastel.png";
import { accessories, equip } from "./accessories";
import {
  countLabels,
  facingAnimation,
  frameAt,
  matchesAgent,
  poseAnimation,
  replayFrameAt,
  type Agent,
  filters,
  previewFor,
  type Filter,
} from "./library";
import { Pills, reducedMotion } from "./motion";

const slides = [
  {
    tag: "New · Mini-Office",
    title: "5 playable worlds",
    text: "Tap the paint bucket to jump from Cozy Office to Sunny Field, IKEA Showroom, Late-Night Café or Lo‑Fi Rooftop.",
    href: "/deepseek/play",
    image: office,
  },
  {
    tag: "New · 1,243+ animations",
    title: "29 office emotes",
    text: "Loop a state or fire a one-shot. Try Table Slam, Hot Bath, Deploy or Rubber Duck. Delegating calls in mini-clones.",
    href: "/gemini/animations?p=0D",
  },
  {
    tag: "Pastel collection",
    title: "10 Pastel Chibis",
    text: "Walk in all four directions. Turn around for full back views, right down to DeepSeek’s tail.",
    href: "/pastel",
    image: pastel,
  },
  {
    tag: "Classic mascots",
    title: `${accessories.length} wearables`,
    text: "Try Pants + Belt, Round Glasses and Reindeer Antlers on Pip. Pick another hat to swap it in.",
    href: "/claude-classic/accessories?a=jga",
    wearables: true,
  },
];

function Hero({ originals, tick }: { originals: Sprite[]; tick: number }) {
  const [index, setIndex] = useState(0);
  const [hover, setHover] = useState(false);
  const [focus, setFocus] = useState(false);
  useEffect(() => {
    if (hover || focus) return;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    let timer: number;
    function sync() {
      clearInterval(timer);
      if (!motion.matches)
        timer = window.setInterval(
          () => setIndex((i) => (i + 1) % slides.length),
          5500,
        );
    }
    sync();
    motion.addEventListener("change", sync);
    return () => {
      clearInterval(timer);
      motion.removeEventListener("change", sync);
    };
  }, [hover, focus]);
  const demos = useMemo(
    () =>
      [
        ["claude", "slamming"],
        ["gemini", "delegating"],
        ["deepseek", "bathing"],
      ].map(([id, pose]) => {
        const sprite = originals.find((s) => s.id === id)!;
        const anim = poseAnimation(sprite, pose);
        return { anim, clip: renderClip(sprite, anim) };
      }),
    [originals],
  );
  const wearables = useMemo(
    () =>
      [
        ["claude-classic", "propeller_cap"],
        ["codex-classic", "witch_hat"],
        ["gemini-classic", "round_glasses"],
        ["grok-classic", "cat_ears"],
        ["opencode-classic", "pants_belt"],
        ["qwen-classic", "santa_hat"],
      ].map(([id, item]) => {
        const sprite = originals.find((s) => s.id === id)!;
        const clip = equip(
          sprite,
          accessories.find((a) => a.id === item),
        );
        return { anim: poseAnimation(clip, "idle"), clip };
      }),
    [originals],
  );
  return (
    <section
      className="hero"
      aria-label="What's new"
      aria-roledescription="carousel"
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      onFocus={() => setFocus(true)}
      onBlur={(e) => setFocus(e.currentTarget.contains(e.relatedTarget))}
    >
      {slides.map(
        ({ tag, title, text, href, image, wearables: dressed }, i) => (
          <a key={title} className="feature" href={href} inert={i !== index}>
            <div className={dressed ? "feature-art wearables" : "feature-art"}>
              {image ? (
                <img src={image} alt="" />
              ) : (
                (dressed ? wearables : demos).map(({ anim, clip }) => (
                  <Art
                    key={clip.id}
                    sprite={clip}
                    pose={replayFrameAt(anim, i === index ? tick : 0)}
                    scale={dressed ? fit(clip, 2) : 2}
                  />
                ))
              )}
            </div>
            <div className="feature-copy">
              <strong>{tag}</strong>
              <h2>
                {title} <ArrowUpRight />
              </h2>
              <p>{text}</p>
            </div>
          </a>
        ),
      )}
      <div className="hero-controls">
        <button
          aria-label="Previous slide"
          onClick={() => setIndex((index + slides.length - 1) % slides.length)}
        >
          <ChevronLeft />
        </button>
        {slides.map(({ title }, i) => (
          <button
            className="dot"
            key={title}
            aria-label={title}
            aria-current={index === i ? "true" : undefined}
            onClick={() => setIndex(i)}
          />
        ))}
        <button
          aria-label="Next slide"
          onClick={() => setIndex((index + 1) % slides.length)}
        >
          <ChevronRight />
        </button>
      </div>
    </section>
  );
}

export function Gallery({
  agents,
  originals,
  repo,
  backdrop,
  onBackdrop,
  notify,
  pick,
  filter,
  setFilter,
}: {
  agents: Agent[];
  originals: Sprite[];
  repo: string;
  backdrop: Backdrop;
  onBackdrop: (value: Backdrop) => void;
  notify: (text: string, ok?: boolean) => void;
  pick: (sprite: Sprite) => void;
  filter: Filter;
  setFilter: (filter: Filter) => void;
}) {
  const [query, setQuery] = useState("");
  const [hovered, setHovered] = useState("");
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (reducedMotion()) return;
    const timer = setInterval(() => setTick((t) => t + 1), 200);
    return () => clearInterval(timer);
  }, []);
  const cards = useMemo(
    () =>
      agents
        .filter((a) => matchesAgent(a, filter, query))
        .sort((a, b) =>
          filter === "classic"
            ? Number(a.id === "qwen") - Number(b.id === "qwen")
            : 0,
        )
        .map((a) => {
          const sprite = previewFor(a, filter);
          const variants = a.variants.filter(
            (v) => filter === "all" || v.category === filter,
          );
          return {
            a,
            sprite,
            idle: poseAnimation(sprite, "idle"),
            walk: facingAnimation(sprite, "walk", "down"),
            count: variants.length,
            animations: countLabels(...variants).animations,
          };
        }),
    [agents, query, filter],
  );
  const packs = useMemo(
    () =>
      filters.map(
        ([id, label]) =>
          [
            id,
            <>
              {label}
              <small>
                {agents.filter((a) => matchesAgent(a, id, "")).length}
              </small>
            </>,
          ] as const,
      ),
    [agents],
  );
  const library = useMemo(
    () => ({
      items: originals
        .filter((s) => s.license === "MIT")
        .map((sprite) => ({ sprite, pose: "idle", zoom: 4 })),
    }),
    [originals],
  );
  return (
    <div className="collection">
      <header>
        <Brand />
        <HeaderTools {...{ repo, backdrop, onBackdrop }} />
      </header>
      <Hero originals={originals} tick={tick} />
      <div className="finder">
        <Pills
          className="round"
          label="Pack"
          options={packs}
          value={filter}
          onPick={setFilter}
        />
        <label className="glass round">
          <Search />
          <input
            type="search"
            aria-label="Search agents"
            placeholder="Search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
        <ZipButton
          className="primary round"
          label="Download All (MIT)"
          items={library.items}
          notify={notify}
        />
      </div>
      <div key={filter} className="agent-grid" data-pack={filter}>
        {cards.map(({ a, sprite, idle, walk, count, animations }, index) => (
          <button
            key={a.id}
            style={{ "--i": index } as CSSProperties}
            onClick={() => pick(sprite)}
            onPointerEnter={(e) =>
              e.pointerType === "mouse" && setHovered(a.id)
            }
            onPointerLeave={() => setHovered("")}
          >
            <span>
              <Art
                sprite={sprite}
                pose={frameAt(
                  hovered === a.id && !reducedMotion() ? walk : idle,
                  tick ? tick + index : 0,
                )}
                scale={fit(sprite, 3)}
              />
            </span>
            <strong>
              {filter === "classic" && a.id === "codex" ? "Codex" : a.name}
            </strong>
            <small>
              {count > 1 && <span>{count} variants</span>}
              {animations}
            </small>
          </button>
        ))}
      </div>
      {!cards.length && (
        <p className="empty" role="status">
          No agents match.
          <button
            onClick={() => {
              setFilter("all");
              setQuery("");
            }}
          >
            Clear filters
          </button>
        </p>
      )}
    </div>
  );
}
