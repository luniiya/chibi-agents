import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import {
  ArrowUpFromLine,
  Ban,
  Check,
  Download,
  FlipHorizontal2,
  Hand,
  Layers,
  Moon,
  Palette,
  Pause,
  PersonStanding,
  Play,
  Plus,
  Repeat,
  RotateCcw,
  Search,
  Shirt,
  X,
} from "lucide-react";
import type { Accessory, Sprite } from "../../scripts/schema";
import { accessories, accessoryIcon } from "./accessories";
import { Art, fit } from "./Art";
import type { Choice } from "./export";
import { PromptButton, PromptPreview, ZipButton } from "./ExportActions";
import {
  frameAt,
  matchesAgent,
  variantLabel,
  type Agent,
  type Category,
  countLabels,
} from "./library";
import { Burst, Pills } from "./motion";
import type { Backdrop, Zoom } from "./Stage";
import type { Motion, Player } from "./usePlayer";

export type Filter = Category | "all";
const filters: [Filter, string][] = [
  ["all", "All"],
  ["pastel-chibi", "Pastel Chibi"],
  ["classic", "Classic"],
];
const pairs = <T extends string | number>(
  list: readonly T[],
  format: (v: T) => string = String,
) => list.map((v) => [v, format(v)] as const);
const times = (v: number) => v + "×";
const speeds = pairs([0.5, 1, 2], times);
const sizes = pairs([1, 2, 4, 6, 8], times);
const zooms = pairs<Zoom>(["auto", 2, 4, 6, 8, 16], (z) =>
  z === "auto" ? "Fit" : z + "×",
);
const backdrops = pairs<Backdrop>(["Auto", "Light", "Dark"]);
const icons = accessories.map((a) => [a, accessoryIcon(a)] as const);
type Tab = "Agents" | "Variant" | "Poses" | "Accessories" | "Colors" | "Export";

const at = (i: number) => ({ "--i": i }) as CSSProperties;

function Tile({
  index,
  active,
  label,
  note,
  badge,
  children,
  onClick,
}: {
  index: number;
  active: boolean;
  label: string;
  note?: ReactNode;
  badge?: boolean;
  children: ReactNode;
  onClick: () => void;
}) {
  return (
    <button
      className="tile"
      style={at(index)}
      aria-pressed={active}
      onClick={onClick}
    >
      {badge && (
        <span className="in-pack" title="In your pack">
          <Check />
        </span>
      )}
      <span className="portrait">{children}</span>
      <b>{label}</b>
      {note && <small>{note}</small>}
    </button>
  );
}

function Card({
  title,
  aside,
  children,
}: {
  title: string;
  aside?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="card">
      <div className="card-head">
        <h3>{title}</h3>
        {aside}
      </div>
      {children}
    </section>
  );
}

export function Inspector({
  agents,
  agent,
  item,
  original,
  player,
  hidden,
  grid,
  onGrid,
  backdrop,
  zoom,
  packed,
  packItems,
  total,
  contributeUrl,
  spriteFor,
  onAgent,
  onVariant,
  onAccessory,
  onChange,
  onBackdrop,
  onZoom,
  onPack,
  notify,
}: {
  agents: Agent[];
  agent: Agent;
  item: Choice;
  original: Sprite;
  player: Player;
  /** Slides the panel away and takes it out of reach. */
  hidden: boolean;
  grid: boolean;
  onGrid: (grid: boolean) => void;
  backdrop: Backdrop;
  zoom: Zoom;
  packed: string[];
  packItems: Choice[];
  total: number;
  contributeUrl: string;
  /** The sprite an agent's tile shows and selects, with palette edits. */
  spriteFor: (agent: Agent, filter: Filter) => Sprite;
  onAgent: (id: string, variant: string) => void;
  onVariant: (id: string) => void;
  onAccessory: (accessory?: Accessory) => void;
  onChange: (patch: Partial<Choice>) => void;
  onBackdrop: (backdrop: Backdrop) => void;
  onZoom: (zoom: Zoom) => void;
  /** Without ids, puts the whole library in the pack. */
  onPack: (ids?: string[]) => void;
  notify: (message: string, ok?: boolean) => void;
}) {
  const [tab, setTab] = useState<Tab>("Agents");
  const [filter, setFilter] = useState<Filter>("all");
  const [search, setSearch] = useState("");
  const [packBurst, setPackBurst] = useState(0);
  const scroller = useRef<HTMLDivElement>(null);
  const items = useMemo(() => [item], [item]);
  const { sprite } = item;
  const shown = agents.filter((a) => matchesAgent(a, filter, search));
  const inPack = packed.includes(sprite.id);

  useEffect(() => {
    scroller.current!.scrollTop = 0;
  }, [tab]);

  const contribute = (label: string, index: number) => (
    <a
      className="tile add"
      style={at(index)}
      href={contributeUrl}
      target="_blank"
      rel="noreferrer"
      title="Contribute via pull request"
    >
      <span className="portrait">
        <Plus />
      </span>
      <b>{label}</b>
      <small>via PR</small>
    </a>
  );

  const counts = countLabels(sprite);
  const sheet = (
    <Card
      title="Character sheet"
      aside={
        <small>
          {counts.animations} · {counts.frames}
        </small>
      }
    >
      <div className="sheet">
        {player.animations.map((a, i) => (
          <button
            key={a.id}
            style={at(i)}
            aria-pressed={a.id === player.animId}
            title={
              a.flip
                ? "Mirrored from Walk ←"
                : a.frames.length + (a.frames.length > 1 ? " frames" : " frame")
            }
            onClick={() => player.pickAnimation(a)}
          >
            <span className="cell">
              <Art
                sprite={sprite}
                pose={player.playing ? frameAt(a, player.tick) : a.frames[0]}
                scale={fit(sprite, 1)}
                flip={a.flip}
              />
            </span>
            {a.label}
          </button>
        ))}
      </div>
    </Card>
  );

  const panels: Record<Tab, () => ReactNode> = {
    Agents: () => (
      <>
        <Card title="Pick an agent" aside={<small>{shown.length}</small>}>
          <Pills
            className="fill"
            label="Category"
            options={filters.map(([id, label]) => [
              id,
              <>
                {label}
                <small>
                  {agents.filter((a) => matchesAgent(a, id, "")).length}
                </small>
              </>,
            ])}
            value={filter}
            onPick={setFilter}
          />
          <label className="search">
            <Search />
            <input
              type="search"
              aria-label="Search agents"
              placeholder="Search agents or tags"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </label>
          <div key={filter} className="tiles">
            {shown.map((a, i) => {
              const s = spriteFor(a, filter);
              return (
                <Tile
                  key={a.id}
                  index={i}
                  active={a.id === agent.id}
                  label={a.name}
                  note={countLabels(s).animations}
                  badge={a.variants.some((v) => packed.includes(v.id))}
                  onClick={() => onAgent(a.id, s.id)}
                >
                  <Art sprite={s} pose="idle" scale={fit(s, 2)} />
                </Tile>
              );
            })}
            {contribute("Your agent", shown.length)}
          </div>
          {!shown.length && (
            <p className="note" role="status">
              No agents match this search.
            </p>
          )}
        </Card>
        {sheet}
      </>
    ),
    Variant: () => (
      <>
        <Card
          title={agent.name + " variants"}
          aside={<small>{agent.variants.length}</small>}
        >
          <div key={agent.id} className="tiles">
            {agent.variants.map((v, i) => (
              <Tile
                key={v.id}
                index={i}
                active={v.id === sprite.id}
                label={variantLabel(agent, v)}
                note={
                  <>
                    {countLabels(v).animations}
                    <br />
                    {countLabels(v).frames}
                  </>
                }
                badge={packed.includes(v.id)}
                onClick={() => onVariant(v.id)}
              >
                <Art
                  sprite={v.id === sprite.id ? sprite : v}
                  pose="idle"
                  scale={fit(v, 2)}
                />
              </Tile>
            ))}
            {contribute("Add variant", agent.variants.length)}
          </div>
        </Card>
        {sheet}
      </>
    ),
    Poses: () => (
      <>
        {sheet}
        <Card title="Preview">
          <div className="setting">
            Speed
            <Pills
              label="Speed"
              options={speeds}
              value={player.speed}
              onPick={player.setSpeed}
            />
          </div>
          <div className="setting">
            Zoom
            <Pills label="Zoom" options={zooms} value={zoom} onPick={onZoom} />
          </div>
          <div className="setting">
            Theme
            <Pills
              label="Theme"
              options={backdrops}
              value={backdrop}
              onPick={onBackdrop}
            />
          </div>
          <label className="setting">
            Grid backdrop
            <input
              type="checkbox"
              checked={grid}
              onChange={(e) => onGrid(e.target.checked)}
            />
          </label>
        </Card>
        <Card title="Native frames" aside={<small>{counts.frames}</small>}>
          <p className="note">Click a frame to hold it and export it.</p>
          <div className="frames">
            {Object.keys(sprite.frames).map((k) => (
              <button
                key={k}
                title={k}
                aria-label={"Frame " + k}
                aria-pressed={k === player.shown}
                onClick={() => player.pickFrame(k)}
              >
                <Art sprite={sprite} pose={k} scale={fit(sprite, 1)} />
              </button>
            ))}
          </div>
        </Card>
      </>
    ),
    Accessories: () => (
      <Card title="Wear something" aside={<small>{icons.length}</small>}>
        <div className="tiles">
          <Tile
            index={0}
            active={!item.accessory}
            label="None"
            onClick={() => onAccessory(undefined)}
          >
            <Ban />
          </Tile>
          {icons.map(([a, icon], i) => (
            <Tile
              key={a.id}
              index={i + 1}
              active={item.accessory?.id === a.id}
              label={a.name}
              onClick={() => onAccessory(a)}
            >
              <Art sprite={icon} pose="idle" scale={5} />
            </Tile>
          ))}
        </div>
        <p className="note">
          Exports include the accessory in every frame, plus its own JSON.
        </p>
      </Card>
    ),
    Colors: () => (
      <Card
        title="Palette"
        aside={
          <button
            className="quiet"
            disabled={sprite === original}
            onClick={() => onChange({ sprite: original })}
          >
            <RotateCcw />
            Reset
          </button>
        }
      >
        <div className="swatches">
          {Object.entries(sprite.palette).map(([k, v], i) => (
            <label
              key={k}
              title={v}
              style={{ background: v, "--i": i } as CSSProperties}
            >
              <input
                type="color"
                aria-label={"Color " + k + ", " + v}
                value={v}
                onChange={(e) =>
                  onChange({
                    sprite: {
                      ...sprite,
                      palette: { ...sprite.palette, [k]: e.target.value },
                    },
                  })
                }
              />
            </label>
          ))}
        </div>
        <p className="note">Click a color to change it in every frame.</p>
      </Card>
    ),
    Export: () => (
      <>
        <Card title="This character">
          <div className="stack">
            <ZipButton
              className="primary"
              items={items}
              label="Download ZIP"
              notify={notify}
            />
            <PromptButton
              items={items}
              label="Copy Codebase Prompt"
              notify={notify}
            />
          </div>
          <div className="setting">
            Prompt size
            <Pills
              label="Prompt size"
              options={sizes}
              value={item.zoom}
              onPick={(z) => onChange({ zoom: z })}
            />
          </div>
          <PromptPreview items={items} />
          <p className="note">
            The ZIP has <code>{item.pose}</code>
            {item.flip && " (mirrored)"} as PNG at 1×, 4× and 8×, every frame in{" "}
            <code>sprite.json</code>, and the MIT license.
          </p>
        </Card>
        <Card
          title="Multi-agent pack"
          aside={
            <span className="links">
              {packed.length < total && (
                <button className="quiet" onClick={() => onPack()}>
                  Add all {total}
                </button>
              )}
              {packed.length > 0 && (
                <button className="quiet" onClick={() => onPack([])}>
                  Clear
                </button>
              )}
            </span>
          }
        >
          <button
            className="pack-toggle"
            aria-pressed={inPack}
            onClick={() => {
              if (!inPack) setPackBurst((n) => n + 1);
              onPack(
                inPack
                  ? packed.filter((p) => p !== sprite.id)
                  : [...packed, sprite.id],
              );
            }}
          >
            <span key={String(inPack)} className="morph">
              {inPack ? <Check /> : <Plus />}
            </span>
            {inPack ? "In your pack" : "Add to Pack"}
            <Burst run={packBurst} />
          </button>
          {packItems.length > 0 && (
            <>
              <ul>
                {packItems.map(({ sprite: s, pose, flip, accessory }) => (
                  <li key={s.id}>
                    <Art sprite={s} pose={pose} flip={flip} scale={fit(s, 1)} />
                    <span>
                      {s.name}
                      <small>
                        {[pose, flip && "mirrored", accessory?.name]
                          .filter(Boolean)
                          .join(" · ")}
                      </small>
                    </span>
                    <button
                      className="quiet"
                      aria-label={"Remove " + s.name}
                      onClick={() => onPack(packed.filter((p) => p !== s.id))}
                    >
                      <X />
                    </button>
                  </li>
                ))}
              </ul>
              <div className="stack">
                <ZipButton
                  className="primary"
                  items={packItems}
                  label={`Download Pack ZIP (${packItems.length})`}
                  notify={notify}
                />
                <PromptButton
                  items={packItems}
                  label="Copy Pack Prompt"
                  notify={notify}
                />
              </div>
              <PromptPreview items={packItems} />
            </>
          )}
        </Card>
      </>
    ),
  };

  const tabs: [Tab, ReactNode][] = [
    [
      "Agents",
      <span className="face">
        <Art sprite={sprite} pose="idle" scale={fit(sprite, 1)} />
      </span>,
    ],
    ["Variant", <Layers />],
    ["Poses", <PersonStanding />],
    ["Accessories", <Shirt />],
    ["Colors", <Palette />],
    [
      "Export",
      <>
        <Download />
        {packed.length > 0 && <em key={packed.length}>{packed.length}</em>}
      </>,
    ],
  ];

  return (
    <aside className="inspector" aria-label="Inspector" inert={hidden}>
      <div className="scroll" ref={scroller}>
        <div key={tab} className="panel">
          <p className="eyebrow">{agent.name}</p>
          <h2>{tab}</h2>
          {panels[tab]()}
        </div>
      </div>
      <div className="dock">
        <Transport player={player} />
        <Pills
          className="tabbar"
          label="Inspector"
          options={tabs.map(([id, icon]) => [
            id,
            <>
              <span className="tab-icon">{icon}</span>
              {id}
            </>,
          ])}
          value={tab}
          onPick={setTab}
        />
      </div>
    </aside>
  );
}

function Transport({ player }: { player: Player }) {
  const { anim, tick, seconds, playing } = player;
  const length = anim.sequence.length;
  const step = (tick % length) + 1;
  const toggleMotion = (m: Motion) =>
    player.setMotion(player.motion === m ? "native" : m);
  const sleep = player.animations.find((a) => a.id === "sleep");
  return (
    <div className="transport">
      <div className="now">
        <i className={playing ? "dot live" : "dot"} />
        <b>{anim.label}</b>
        <span>
          → frame {Math.max(0, anim.frames.indexOf(player.shown)) + 1}
        </span>
        <small>
          {(step * seconds).toFixed(1)} s / {(length * seconds).toFixed(1)} s
        </small>
      </div>
      <div className="progress">
        <i
          style={{
            transform: `scaleX(${step / length})`,
            transitionDuration: step === 1 ? "0s" : seconds + "s",
          }}
        />
      </div>
      <div className="buttons">
        <button
          className="primary square"
          aria-label={playing ? "Pause" : "Play"}
          onClick={player.toggle}
        >
          <span key={String(playing)} className="morph">
            {playing ? <Pause className="solid" /> : <Play className="solid" />}
          </span>
        </button>
        <button
          aria-pressed={player.auto}
          title="Play every animation in turn"
          onClick={player.toggleAuto}
        >
          <Repeat />
          Auto
        </button>
        <span className="divider" />
        <button
          aria-pressed={player.motion === "bounce"}
          onClick={() => toggleMotion("bounce")}
        >
          <ArrowUpFromLine />
          bounce
        </button>
        <button
          aria-pressed={player.motion === "flip"}
          onClick={() => toggleMotion("flip")}
        >
          <FlipHorizontal2 />
          flip
        </button>
        <button
          aria-pressed={player.motion === "wave"}
          onClick={() => toggleMotion("wave")}
        >
          <Hand />
          wave
        </button>
        {sleep && (
          <button
            aria-pressed={anim.id === "sleep"}
            onClick={() =>
              player.pickAnimation(
                anim.id === "sleep"
                  ? player.animations.find((a) => a.id === "idle")!
                  : sleep,
              )
            }
          >
            <Moon />
            sleep
          </button>
        )}
      </div>
    </div>
  );
}
