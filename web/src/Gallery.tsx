import { useEffect, useMemo, useState, type CSSProperties } from "react";
import { GitPullRequest, Search } from "lucide-react";
import type { Sprite } from "../../scripts/schema";
import { Brand, HeaderTools, type Backdrop } from "./Stage";
import { ZipButton } from "./ExportActions";
import { Art, fit } from "./Art";
import { accessories } from "./accessories";
import {
  countLabels,
  facingAnimation,
  frameAt,
  matchesAgent,
  poseAnimation,
  type Agent,
  filters,
  previewFor,
  type Filter,
} from "./library";
import { Pills, reducedMotion } from "./motion";

export function Gallery({
  agents,
  originals,
  repo,
  contributeUrl,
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
  contributeUrl: string;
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
      animations: countLabels(...originals).animations,
    }),
    [originals],
  );
  return (
    <div className="collection">
      <header>
        <Brand />
        <HeaderTools {...{ repo, backdrop, onBackdrop }} />
      </header>
      <section className="hero">
        <img
          src="/showcase-pastel.png"
          width="1920"
          height="1008"
          alt="The ten Pastel Chibi agents in a pixel art lineup"
        />
        <div className="hero-text">
          <div>
            <h2>Chibi Agents</h2>
            <p>
              {originals.length} pixel sprites for AI agents, with{" "}
              {library.animations} and {accessories.length} accessories. The MIT
              ZIP excludes Qwen Classic (CC-BY-NC-SA-4.0).
            </p>
          </div>
          <div className="hero-actions">
            <ZipButton
              className="primary round"
              label="Download All (MIT)"
              items={library.items}
              notify={notify}
            />
            <a
              className="round"
              href={contributeUrl}
              target="_blank"
              rel="noreferrer"
            >
              <GitPullRequest />
              Contribute via PR
            </a>
          </div>
        </div>
      </section>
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
            placeholder="Search agents"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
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
