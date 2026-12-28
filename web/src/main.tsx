import { Gallery } from "./Gallery";
import { useEffect, useMemo, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { Check, TriangleAlert } from "lucide-react";
import type { Sprite, Entry } from "../../scripts/schema";
import type { Choice } from "./export";
import { Inspector, type Filter } from "./Inspector";
import { countLabels, groupAgents, variantLabel, type Agent } from "./library";
import { Stage, type Backdrop, type Mode, type Zoom } from "./Stage";
import { usePlayer } from "./usePlayer";
import "./style.css";

const repo = "https://github.com/luniiya/chibi-agents";
const contributeUrl = repo + "/blob/main/CONTRIBUTING.md";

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
  const [choices, setChoices] = useState<Record<string, Choice>>(() =>
    Object.fromEntries(
      originals.map((sprite) => [sprite.id, { sprite, pose: "idle", zoom: 4 }]),
    ),
  );
  const [gallery, setGallery] = useState(true);
  const [mode, setMode] = useState<Mode>("studio");
  const [zoom, setZoom] = useState<Zoom>("auto");
  const [backdrop, setBackdrop] = useState<Backdrop>(
    localStorage.stage === "Light" || localStorage.stage === "Dark"
      ? localStorage.stage
      : "Auto",
  );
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

  const [grid, setGrid] = useState(
    localStorage.stage === "Grid" || localStorage.grid === "true",
  );
  const [agentId, setAgentId] = useState(agents[0].id);
  // Last variant opened per agent, so coming back to one restores it.
  const [variants, setVariants] = useState<Record<string, string>>({});
  const [packed, setPacked] = useState<string[]>([]);
  const [burst, setBurst] = useState(0);
  const [toast, setToast] = useState<{
    id: number;
    text: string;
    ok: boolean;
  } | null>(null);
  const toastTimer = useRef(0);

  useEffect(() => {
    localStorage.stage = backdrop;
    localStorage.grid = String(grid);
  }, [backdrop, grid]);

  function variantFor(agent: Agent, category: Filter = "all") {
    const pool = agent.variants.filter(
      (v) => category === "all" || v.category === category,
    );
    return (
      pool.find((v) => v.id === variants[agent.id]) ??
      pool.find((v) => v.category === "pastel-chibi") ??
      pool[0]
    ).id;
  }
  const agent = agents.find((a) => a.id === agentId)!;
  const id = variantFor(agent);
  const item = choices[id];

  function change(patch: Partial<Choice>) {
    setChoices((prev) => ({ ...prev, [id]: { ...prev[id], ...patch } }));
  }
  function show(nextAgent: string, variant: string) {
    if (variant === id) return;
    setAgentId(nextAgent);
    setVariants((prev) => ({ ...prev, [nextAgent]: variant }));
    setBurst((n) => n + 1);
  }
  function notify(text: string, ok = true) {
    setToast({ id: Date.now(), text, ok });
    clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 2600);
  }
  const summary = useMemo(() => {
    const { animations, frames } = countLabels(...originals);
    return `Open-source library: ${originals.length} sprites, ${animations}, ${frames}. MIT licensed.`;
  }, [originals]);
  const player = usePlayer(item, change, !gallery);
  const packItems = useMemo(
    () => packed.map((p) => choices[p]),
    [packed, choices],
  );
  const variant = agent.variants.find((v) => v.id === id)!;
  const title = [agent.name, variantLabel(agent, variant), item.accessory?.name]
    .filter(Boolean)
    .join(", ");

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
          pick={(a, filter) => {
            show(a.id, variantFor(a, filter));
            setGallery(false);
          }}
          variantFor={variantFor}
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
        grid={grid}
        backdrop={backdrop}
        zoom={zoom}
        burst={burst}
        repo={repo}
        summary={summary}
        onMode={setMode}
        onBackdrop={setBackdrop}
        notify={notify}
        toast={toastNode}
        onGallery={() => setGallery(true)}
      />
      <Inspector
        agents={agents}
        agent={agent}
        item={item}
        original={originals.find((s) => s.id === id)!}
        player={player}
        hidden={mode === "play"}
        grid={grid}
        onGrid={setGrid}
        backdrop={backdrop}
        zoom={zoom}
        packed={packed}
        packItems={packItems}
        total={originals.length}
        contributeUrl={contributeUrl}
        spriteFor={(a, filter) => choices[variantFor(a, filter)].sprite}
        onAgent={show}
        onVariant={(v) => show(agentId, v)}
        onAccessory={(accessory) => {
          if (accessory?.id === item.accessory?.id) return;
          change({ accessory });
          setBurst((n) => n + 1);
        }}
        onChange={change}
        onBackdrop={setBackdrop}
        onZoom={setZoom}
        onPack={(ids = originals.map((s) => s.id)) => setPacked(ids)}
        notify={notify}
      />
    </main>
  );
}

const root = createRoot(document.getElementById("root")!);
load()
  .then((originals) => root.render(<App originals={originals} />))
  .catch(() => root.render("Could not load sprites. Please refresh."));
