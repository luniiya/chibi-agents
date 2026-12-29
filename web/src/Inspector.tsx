import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import {
  Ban,
  Check,
  Download,
  Layers,
  Palette,
  Pause,
  PersonStanding,
  Play,
  Plus,
  Repeat,
  RotateCcw,
  Search,
  Shirt,
  Star,
  X,
} from "lucide-react";
import type { Accessory, Sprite } from "../../scripts/schema";
import { accessories, accessoryIcon, canWear, itemsOf } from "./accessories";
import {
  activitiesFor,
  clipsFor,
  emotionsFor,
  oneShotsFor,
  statesFor,
} from "./activities";
import { Art, fit } from "./Art";
import { maxFavorites } from "./favorites";
import type { Choice } from "./export";
import { PromptButton, PromptPreview, ZipButton } from "./ExportActions";
import {
  categoryLabel,
  matchesAgent,
  variantGroups,
  outfitLabel,
  type Agent,
  type Filter,
  filters,
  countLabels,
  passOf,
} from "./library";
import { Burst, Pills } from "./motion";
import { at, ClipTiles, Tile } from "./Tile";
import type { Tab } from "./share";
import type { Player } from "./usePlayer";

const pairs = <T extends string | number>(
  list: readonly T[],
  format: (v: T) => string = String,
) => list.map((v) => [v, format(v)] as const);
const times = (v: number) => v + "×";
const sizes = pairs([1, 2, 4, 6, 8], times);
const animationTabs = ["States", "Animations", "Bubble"] as const;
const allIcons = accessories.map((a) => [a, accessoryIcon(a)] as const);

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
  tab,
  onTab,
  agents,
  agent,
  item,
  original,
  player,
  hidden,
  packed,
  packItems,
  total,
  contributeUrl,
  filter,
  setFilter,
  spriteFor,
  onVariant,
  onAccessory,
  onChange,
  onPack,
  favorites,
  onFavorite,
  onClearFavorites,
  notify,
}: {
  tab: Tab;
  onTab: (tab: Tab) => void;
  agents: Agent[];
  agent: Agent;
  item: Choice;
  original: Sprite;
  player: Player;
  /** Slides the panel away and takes it out of reach. */
  hidden: boolean;
  packed: string[];
  packItems: Choice[];
  total: number;
  contributeUrl: string;
  filter: Filter;
  setFilter: (filter: Filter) => void;
  /** The sprite an agent's tile shows and selects, with palette edits. */
  spriteFor: (agent: Agent, filter: Filter) => Sprite;
  onVariant: (id: string) => void;
  onAccessory: (accessory?: Accessory) => void;
  onChange: (patch: Partial<Choice>) => void;
  /** Without ids, puts the whole library in the pack. */
  onPack: (ids?: string[]) => void;
  /** Animations starred for the office menu. */
  favorites: string[];
  onFavorite: (id: string) => void;
  onClearFavorites: () => void;
  notify: (message: string, ok?: boolean) => void;
}) {
  const [search, setSearch] = useState("");
  const [packBurst, setPackBurst] = useState(0);
  const [section, setSection] = useState<(typeof animationTabs)[number]>(
    player.anim.loop ? "States" : "Animations",
  );
  const scroller = useRef<HTMLDivElement>(null);
  const items = useMemo(() => [item], [item]);
  const { sprite } = item;
  const icons = allIcons.filter(([a]) => canWear(sprite, a));
  const shown = agents.filter((a) => matchesAgent(a, filter, search));
  const inPack = packed.includes(sprite.id);

  useEffect(() => {
    scroller.current!.scrollTop = 0;
  }, [tab, section]);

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

  const emotions = useMemo(() => emotionsFor(sprite), [sprite]);
  const activities = useMemo(() => activitiesFor(sprite), [sprite]);
  const states = useMemo(() => statesFor(sprite), [sprite]);
  const oneShots = useMemo(() => oneShotsFor(sprite), [sprite]);
  const panels: Record<Tab, () => ReactNode> = {
    Agents: () => (
      <>
        <Card title="Pick an agent" aside={<small>{shown.length}</small>}>
          <Pills
            className="fill"
            label="Pack"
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
                  active={s.id === sprite.id}
                  label={a.name}
                  note={countLabels(s).animations}
                  badge={a.variants.some((v) => packed.includes(v.id))}
                  onClick={() => onVariant(s.id)}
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
      </>
    ),
    Variant: () =>
      variantGroups(agent, filter).map(({ category, variants }, group, all) => (
        <Card
          key={agent.id + category}
          title={categoryLabel[category]}
          aside={
            <small>
              {variants.length} variant{variants.length === 1 ? "" : "s"}
            </small>
          }
        >
          <div className="tiles">
            {variants.map((v, i) => (
              <Tile
                key={v.id}
                index={i}
                active={v.id === sprite.id}
                label={outfitLabel(agent, v)}
                note={countLabels(v).animations}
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
            {group === all.length - 1 &&
              contribute("Add variant", variants.length)}
          </div>
        </Card>
      )),
    Animations: () => {
      const tiles = {
        sprite: item.sprite,
        accessory: item.accessory,
        tick: player.tick,
        active: player.animId,
        onPick: (id: string) =>
          player.pickAnimation(player.animations.find((a) => a.id === id)!),
      };
      const star = (id: string, label: string) => (
        <button
          className="star"
          aria-label={`${label} in Mini-Office`}
          title={
            favorites.includes(id)
              ? "Remove from Mini-Office"
              : "Add to Mini-Office"
          }
          aria-pressed={favorites.includes(id)}
          onClick={() => onFavorite(id)}
        >
          <Star />
        </button>
      );
      const hint = (
        <p className="star-hint">Double-click to star for Mini-Office</p>
      );
      const starred = activities.filter((a) => favorites.includes(a.id)).length;
      return (
        <>
          <div className="animation-tabs">
            <Pills
              className="fill"
              label="Animation sections"
              options={pairs(animationTabs)}
              value={section}
              onPick={setSection}
            />
          </div>
          {section === "Bubble" ? (
            <Card title="Bubble">
              <Pills
                className="fill"
                label="Bubble type"
                options={
                  [
                    ["auto", "Auto"],
                    ["off", "Off"],
                    ["speech", "Speech"],
                    ["thought", "Thought"],
                  ] as const
                }
                value={
                  item.bubble === null ? "off" : (item.bubble?.kind ?? "auto")
                }
                onPick={(kind) =>
                  onChange({
                    bubble:
                      kind === "auto"
                        ? undefined
                        : kind === "off"
                          ? null
                          : { kind, text: item.bubble?.text ?? "" },
                  })
                }
              />
              {item.bubble ? (
                <input
                  className="bubble-input"
                  aria-label="Bubble message"
                  placeholder="Type a message"
                  maxLength={54}
                  value={item.bubble.text}
                  onChange={(e) =>
                    onChange({
                      bubble: { kind: item.bubble!.kind, text: e.target.value },
                    })
                  }
                />
              ) : (
                <p className="note">
                  {item.bubble === null
                    ? "Bubbles are off for this character."
                    : "Show a clip’s own message when it has one."}
                </p>
              )}
            </Card>
          ) : (
            <>
              <div className="favorite-tools">
                <span className="starred">
                  <Star />
                  {starred}/{Math.min(maxFavorites, activities.length)} in
                  Mini-Office
                </span>
                <button
                  className="quiet"
                  disabled={!favorites.length}
                  onClick={onClearFavorites}
                >
                  Unstar all
                </button>
              </div>
              {section === "States" ? (
                <>
                  <Card
                    title="Emotions"
                    aside={<small>{emotions.length}</small>}
                  >
                    <ClipTiles
                      {...tiles}
                      anims={emotions}
                      labels={{ idle: "Neutral" }}
                      closeUp
                    />
                  </Card>
                  <Card
                    title="Looping states"
                    aside={<small>{states.length}</small>}
                  >
                    {hint}
                    <ClipTiles
                      {...tiles}
                      anims={states}
                      corner={star}
                      onFavorite={onFavorite}
                    />
                  </Card>
                </>
              ) : (
                <Card
                  title="One-shot animations"
                  aside={<small>{oneShots.length}</small>}
                >
                  {hint}
                  <ClipTiles
                    {...tiles}
                    anims={oneShots}
                    corner={star}
                    onFavorite={onFavorite}
                  />
                  <p className="note">
                    Each plays once, then hands back to the state before it.
                  </p>
                </Card>
              )}
            </>
          )}
        </>
      );
    },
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
              active={itemsOf(item.accessory).some((w) => w.id === a.id)}
              label={a.name}
              onClick={() => onAccessory(a)}
            >
              <Art sprite={icon} pose="idle" scale={5} />
            </Tile>
          ))}
        </div>
        <p className="note">
          Select multiple items to stack them. Conflicting items swap
          automatically. Select an item again to remove it.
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
            Reset colors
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
              label="Download Current ZIP"
              notify={notify}
            />
            <ZipButton
              items={clipsFor(sprite).map((a) => ({
                ...item,
                pose: a.frames[0],
                flip: false,
              }))}
              label="Download All Animations ZIP"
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
            Current ZIP includes {player.anim.label} as a PNG strip with timing,
            a still at 1×, 4× and 8×, sprite JSON and license information.
            {sprite.license === "CC-BY-NC-SA-4.0" &&
              " Qwen Classic by tungsten-w/clawd-office is for noncommercial use under CC BY-NC-SA 4.0."}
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
                    <Art
                      sprite={s}
                      pose={s.frames[pose] ? pose : "idle"}
                      flip={flip}
                      scale={fit(s, 1)}
                    />
                    <span>
                      {s.name}
                      <small>
                        {[
                          pose,
                          flip && "mirrored",
                          itemsOf(accessory)
                            .map((a) => a.name)
                            .join(" + "),
                        ]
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

  // Playback only matters while picking something to play.
  const moves = tab === "Animations";
  const tabs: [Tab, ReactNode][] = [
    [
      "Agents",
      <span className="face">
        <Art sprite={sprite} pose="idle" scale={fit(sprite, 1)} />
      </span>,
    ],
    ["Variant", <Layers />],
    ["Accessories", <Shirt />],
    ["Colors", <Palette />],
    ["Animations", <PersonStanding />],
    [
      "Export",
      <>
        <Download />
        {packed.length > 0 && <em key={packed.length}>{packed.length}</em>}
      </>,
    ],
  ];

  return (
    <aside
      className={"inspector" + (moves ? "" : " slim")}
      aria-label="Inspector"
      inert={hidden}
    >
      <div className="scroll" ref={scroller}>
        <div key={tab} className="panel">
          <p className="eyebrow">{agent.name}</p>
          <h2>{tab}</h2>
          {panels[tab]()}
        </div>
      </div>
      <div className="dock">
        {moves && <Transport player={player} />}
        <Pills
          className="tabbar"
          label="Inspector"
          options={tabs.map(([id, icon]) => [
            id,
            <>
              <span className="tab-icon">{icon}</span>
              {id === "Accessories" ? "Wear" : id}
            </>,
          ])}
          value={tab}
          onPick={onTab}
        />
      </div>
    </aside>
  );
}

function Transport({ player }: { player: Player }) {
  const { anim, tick, seconds, playing } = player;
  const length = anim.sequence.length;
  // A one-shot holds a full bar while it rests between passes.
  const step = Math.min(length, (tick % passOf(anim)) + 1);
  return (
    <div className="transport">
      <button
        className="primary"
        aria-label={playing ? "Pause" : "Play"}
        onClick={player.toggle}
      >
        <span key={String(playing)} className="morph">
          {playing ? <Pause className="solid" /> : <Play className="solid" />}
        </span>
      </button>
      <button
        aria-pressed={player.auto}
        aria-label="Loop through all"
        title="Play every animation in turn"
        onClick={player.toggleAuto}
      >
        <Repeat />
      </button>
      <span
        className={"kind" + (anim.loop ? "" : " once")}
        title={
          anim.loop
            ? "Loops until something else is picked"
            : "Plays once, then back to idle"
        }
      >
        {anim.loop ? "State" : "One-shot"}
      </span>
      <div className="progress">
        <i
          style={{
            transform: `scaleX(${step / length})`,
            transitionDuration: step === 1 ? "0s" : seconds + "s",
          }}
        />
      </div>
    </div>
  );
}
