import { activitiesFor } from "./activities";
import { accessories } from "./accessories";
import { Gallery } from "./Gallery";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { Check, TriangleAlert } from "lucide-react";
import type { Sprite, Entry } from "../../scripts/schema";
import type { Choice } from "./export";
import { Inspector } from "./Inspector";
import {
  countLabels,
  groupAgents,
  variantLabel,
  previewFor,
  type Filter,
} from "./library";
import { Stage, type Backdrop, type Mode } from "./Stage";
import {
  galleryPath,
  parseRoute,
  studioPath,
  tabPath,
  type Tab,
} from "./share";
import { parseFavorites, toggleFavorite } from "./favorites";
import { usePlayer } from "./usePlayer";
import { parseWorld, type WorldId } from "./worlds";
import "./style.css";

export const repo = "https://github.com/luniiya/chibi-agents";
const contributeUrl = repo + "/blob/main/CONTRIBUTING.md";

export function useTheme() {
  const [backdrop, setBackdrop] = useState<Backdrop>(() => {
    const theme = localStorage.theme;
    return theme === "Light" || theme === "Dark" ? theme : "Auto";
  });
  const [system] = useState(() =>
    window.matchMedia("(prefers-color-scheme: dark)"),
  );
  const [systemDark, setSystemDark] = useState(system.matches);
  useEffect(() => {
    const update = () => setSystemDark(system.matches);
    system.addEventListener("change", update);
    update();
    return () => system.removeEventListener("change", update);
  }, [system]);
  const light = backdrop === "Auto" ? !systemDark : backdrop === "Light";

  useEffect(() => {
    localStorage.theme = backdrop;
  }, [backdrop]);
  return { light, backdrop, setBackdrop };
}
async function load(): Promise<Sprite[]> {
  const index: Entry[] = await (await fetch("/agents/index.json")).json();
  return Promise.all(
    index.map(async (a) =>
      (await fetch("/agents/" + a.id + "/sprite.json")).json(),
    ),
  );
}

function App({ originals }: { originals: Sprite[] }) {
  const agents = useMemo(() => groupAgents(originals), [originals]);
  const [first] = useState(() => parseRoute(location, originals));
  const opened = first.page === "studio" ? first : undefined;
  const [choices, setChoices] = useState<Record<string, Choice>>(() =>
    Object.fromEntries(
      originals.map((sprite) => [
        sprite.id,
        {
          sprite,
          pose: "idle",
          zoom: 4,
          ...(opened?.original === sprite && opened.look),
        },
      ]),
    ),
  );
  const [gallery, setGallery] = useState(!opened);
  const [mode, setMode] = useState<Mode>(opened?.play ? "play" : "studio");
  const [tab, setTab] = useState<Tab>(opened?.tab ?? "Agents");
  const { light, backdrop, setBackdrop } = useTheme();
  const [filter, setFilter] = useState<Filter>(
    first.page === "gallery" ? first.pack : first.original.category,
  );
  const [id, setId] = useState(opened?.original.id ?? agents[0].variants[0].id);
  const [favorites, setFavorites] = useState(() =>
    parseFavorites(localStorage.moves),
  );
  // Lives here, so the picked world outlasts every trip through Studio.
  const [world, setWorld] = useState(() => parseWorld(localStorage.world));
  const [packed, setPacked] = useState<string[]>([]);
  const [burst, setBurst] = useState(0);
  const [toast, setToast] = useState<{
    id: number;
    text: string;
    ok: boolean;
  } | null>(null);
  const toastTimer = useRef(0);

  useEffect(() => {
    localStorage.moves = JSON.stringify(favorites);
  }, [favorites]);

  const agent = agents.find((a) => a.variants.some((v) => v.id === id))!;
  const item = choices[id];

  function change(patch: Partial<Choice>) {
    setChoices((prev) => ({ ...prev, [id]: { ...prev[id], ...patch } }));
  }
  function show(variant: string) {
    if (variant === id) return;
    setId(variant);
    setBurst((n) => n + 1);
  }
  function repaint(next: WorldId) {
    setWorld(next);
    localStorage.world = next;
  }
  function notify(text: string, ok = true) {
    setToast({ id: Date.now(), text, ok });
    clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 2600);
  }
  function favorite(activity: string) {
    const next = toggleFavorite(
      favorites,
      activity,
      activitiesFor(item.sprite).map((a) => a.id),
    );
    if (next === favorites)
      notify("All 9 Mini-Office slots are taken. Unstar one first.", false);
    else setFavorites(next);
  }
  const summary = useMemo(() => {
    const { animations } = countLabels(...originals);
    return `Open-source library: ${originals.length} sprites, ${animations}, ${accessories.length} accessories.`;
  }, [originals]);
  const player = usePlayer(item, change, !gallery, opened?.view);
  const packItems = useMemo(
    () => packed.map((p) => choices[p]),
    [packed, choices],
  );
  const variant = agent.variants.find((v) => v.id === id)!;

  const url = gallery
    ? filter === "classic" && location.pathname === "/classic"
      ? "/classic"
      : galleryPath(filter)
    : studioPath(
        variant,
        item,
        player.view,
        mode === "play" ? mode : tabPath(tab),
      );
  const lastUrl = useRef("");
  function settle(target: string) {
    if (target !== location.pathname + location.search)
      history.replaceState(history.state, "", target);
  }
  // A new page gets a history entry, edits on the same page update it.
  useEffect(() => {
    const previous = lastUrl.current;
    lastUrl.current = url;
    const page = (path: string) => path.split("?")[0];
    if (!previous) settle(url);
    else if (page(url) !== location.pathname) {
      if (page(previous) === location.pathname) settle(previous);
      const fromStudio =
        page(url).endsWith("/play") && previous.startsWith("/" + variant.id);
      history.pushState({ fromStudio }, "", url);
    } else {
      // Dragging a color changes the link faster than browsers allow.
      const timer = setTimeout(() => settle(url), 250);
      return () => clearTimeout(timer);
    }
  }, [url]);
  const visit = useRef(() => {});
  visit.current = () => {
    const route = parseRoute(location, originals);
    setGallery(route.page === "gallery");
    if (route.page === "gallery") return setFilter(route.pack);
    const { original, look, view, tab, play } = route;
    setChoices((prev) => ({
      ...prev,
      [original.id]: { ...prev[original.id], ...look },
    }));
    setId(original.id);
    setTab(tab);
    setMode(play ? "play" : "studio");
    player.restore(original.id, view);
  };
  useEffect(() => {
    const onVisit = () => visit.current();
    window.addEventListener("popstate", onVisit);
    return () => window.removeEventListener("popstate", onVisit);
  }, []);
  const switchMode = useCallback((next: Mode) => {
    // Leaving the office undoes the step into it, so Back never loops.
    if (next === "studio" && history.state?.fromStudio) history.back();
    else setMode(next);
  }, []);

  const title = [agent.name, variantLabel(agent, variant), item.accessory?.name]
    .filter(Boolean)
    .join(", ");

  useEffect(() => {
    document.title = gallery
      ? "Chibi Agents · Open-source AI agent pixel-art sprites"
      : variant.name + " · chibi-agents";
  }, [gallery, variant]);

  const toastNode = (
    <div className="toasts" role="status">
      {toast && (
        <div key={toast.id} className={"toast" + (toast.ok ? "" : " bad")}>
          {toast.ok ? <Check /> : <TriangleAlert />}
          {toast.text}
        </div>
      )}
    </div>
  );
  if (gallery)
    return (
      <main className={`gallery ${light ? "Light" : "Dark"}`}>
        <Gallery
          agents={agents}
          originals={originals}
          repo={repo}
          contributeUrl={contributeUrl}
          backdrop={backdrop}
          onBackdrop={setBackdrop}
          notify={notify}
          pick={(sprite) => {
            show(sprite.id);
            // With several outfits in this pack, choosing one comes next.
            const outfits = agents
              .find((a) => a.variants.includes(sprite))!
              .variants.filter(
                (v) => filter === "all" || v.category === filter,
              );
            setTab(outfits.length > 1 ? "Variant" : "Agents");
            setMode("studio");
            setGallery(false);
          }}
          filter={filter}
          setFilter={setFilter}
        />
        {toastNode}
      </main>
    );
  return (
    <main className={`${mode} ${light ? "Light" : "Dark"}`}>
      <Stage
        title={title}
        item={item}
        player={player}
        mode={mode}
        light={light}
        backdrop={backdrop}
        burst={burst}
        repo={repo}
        summary={summary}
        favorites={favorites}
        world={world}
        onWorld={repaint}
        onMode={switchMode}
        onBackdrop={setBackdrop}
        notify={notify}
        toast={toastNode}
        onGallery={() => setGallery(true)}
        onShare={() => {
          settle(url);
          // The open tab is not part of the character, so links leave it out.
          const page = mode === "play" ? mode : "";
          return location.origin + studioPath(variant, item, player.view, page);
        }}
        canReset={
          !!item.bubble ||
          item.sprite !== variant ||
          !!item.accessory ||
          player.edited
        }
        onReset={() => {
          change({
            sprite: variant,
            bubble: undefined,
            accessory: undefined,
            pose: "idle",
            flip: undefined,
          });
          player.reset();
          notify("Reset to default");
        }}
      />
      <Inspector
        tab={tab}
        onTab={setTab}
        agents={agents}
        agent={agent}
        item={item}
        original={variant}
        player={player}
        hidden={mode === "play"}
        packed={packed}
        packItems={packItems}
        total={originals.length}
        contributeUrl={contributeUrl}
        filter={filter}
        setFilter={setFilter}
        spriteFor={(a, filter) => choices[previewFor(a, filter).id].sprite}
        onVariant={show}
        onAccessory={(accessory) => {
          if (accessory?.id === item.accessory?.id) return;
          change({ accessory });
          setBurst((n) => n + 1);
        }}
        onChange={change}
        favorites={favorites}
        onFavorite={favorite}
        onPack={(ids = originals.map((s) => s.id)) => setPacked(ids)}
        notify={notify}
      />
    </main>
  );
}

const root = createRoot(document.getElementById("root")!);
if (/^\/docs(\/|$)/.test(location.pathname))
  import("./Docs").then(({ Docs }) => root.render(<Docs />));
else
  load()
    .then((originals) => root.render(<App originals={originals} />))
    .catch(() => root.render("Could not load sprites. Please refresh."));
