import { useEffect, useMemo, useState } from "react";
import { GitPullRequest, Search } from "lucide-react";
import type { Sprite } from "../../scripts/schema";
import { Brand, HeaderTools, type Backdrop } from "./Stage";
import { ZipButton } from "./ExportActions";
import { Art, fit } from "./Art";
import { accessories } from "./accessories";
import {
  countLabels,
  frameAt,
  matchesAgent,
  poseAnimation,
  type Agent,
  type Category,
} from "./library";
import { reducedMotion } from "./motion";

type Filter = Category | "all";
const filters = [
  ["all", "All"],
  ["pastel-chibi", "Pastel Chibi"],
  ["classic", "Classic"],
] as const;
export function Gallery({
  agents,
  originals,
  repo,
  contributeUrl,
  backdrop,
  onBackdrop,
  notify,
  pick,
  variantFor,
}: {
  agents: Agent[];
  originals: Sprite[];
  repo: string;
  contributeUrl: string;
  backdrop: Backdrop;
  onBackdrop: (value: Backdrop) => void;
  notify: (text: string, ok?: boolean) => void;
  pick: (agent: Agent, filter: Filter) => void;
  variantFor: (agent: Agent, filter: Filter) => string;
}) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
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
        .map((a) => {
          const sprite = a.variants.find(
            (v) => v.id === variantFor(a, filter),
          )!;
          return {
            a,
            sprite,
            idle: poseAnimation(sprite, "idle"),
            animations: countLabels(...a.variants).animations,
          };
        }),
    [agents, query, filter, variantFor],
  );
  const library = useMemo(
    () => ({
      items: originals.map((sprite) => ({ sprite, pose: "idle", zoom: 4 })),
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
        <div>
          <h2>Chibi Agents</h2>
          <p>
            {originals.length} MIT-licensed AI agent pixel sprites,{" "}
            {library.animations}, {accessories.length} accessories
          </p>
          <div className="hero-actions">
            <ZipButton
              className="primary"
              label="Download All ZIP"
              items={library.items}
              notify={notify}
            />
            <a href={contributeUrl} target="_blank" rel="noreferrer">
              <GitPullRequest />
              Contribute via PR
            </a>
          </div>
        </div>
        <img
          src="/showcase-pastel.png"
          width="1920"
          height="1008"
          alt="The ten Pastel Chibi agents in a pixel art lineup"
        />
      </section>
      <div className="finder">
        <div role="group" aria-label="Filter by style">
          {filters.map(([id, label]) => (
            <button
              key={id}
              aria-pressed={id === filter}
              onClick={() => setFilter(id)}
            >
              {label}
            </button>
          ))}
        </div>
        <label>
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
      <div className="agent-grid">
        {cards.map(({ a, sprite, idle, animations }, index) => (
          <button key={a.id} onClick={() => pick(a, filter)}>
            <span>
              <Art
                sprite={sprite}
                pose={frameAt(idle, tick ? tick + index : 0)}
                scale={fit(sprite, 3)}
              />
            </span>
            <strong>{a.name}</strong>
            <small>
              {a.variants.length} variant{a.variants.length === 1 ? "" : "s"} ·{" "}
              {animations}
            </small>
          </button>
        ))}
      </div>
      {!cards.length && (
        <p role="status">
          No agents match.{" "}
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
