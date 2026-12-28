import React, { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  Download,
  Sun,
  Moon,
  Search,
  X,
  Play,
  Pause,
  Copy,
  Eye,
  Check,
  Braces,
  RotateCcw,
  ArrowUpRight,
  Layers,
} from "lucide-react";
import type { Sprite, Entry } from "../../scripts/schema";
import { canvasFor, download, promptFor, type Choice } from "./export";
import "./style.css";

const tabs = ["All", "Pastel Chibis", "Classic Mascots"];
const colors = [
  "#b097ff",
  "#68adff",
  "#ff9fc4",
  "#65c5dc",
  "#ff9965",
  "#b193fc",
  "#999bb6",
  "#6dc2ed",
  "#86cea9",
  "#f599a5",
];
const category = (s: Entry | Sprite) => (s.category === "classic" ? 2 : 1);
const size = (s: Entry | Sprite) => s.size.width + " × " + s.size.height;
const initial = (sprite: Sprite) => ({ sprite, pose: "idle", zoom: 4 });
const repo = "https://github.com/luniiya/chibi-agents";
async function load() {
  const index: Entry[] = await (await fetch("/agents/index.json")).json();
  return Promise.all(
    index.map(async (a) =>
      initial(await (await fetch("/agents/" + a.id + "/sprite.json")).json()),
    ),
  );
}
function Art({ item, scale }: { item: Choice; scale: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    ref.current!.replaceChildren(canvasFor(item, scale));
  }, [item, scale]);
  return <span aria-label={item.sprite.name} role="img" ref={ref} />;
}
function App({ originals }: { originals: Choice[] }) {
  const [items, setItems] = useState(originals),
    [dark, setDark] = useState(localStorage.theme === "dark"),
    [tab, setTab] = useState(0),
    [search, setSearch] = useState(""),
    [selected, setSelected] = useState<string[]>([]),
    [active, setActive] = useState(-1),
    [preview, setPreview] = useState(""),
    [toast, setToast] = useState(""),
    [playing, setPlaying] = useState(false),
    [bg, setBg] = useState("Checkerboard");
  const timer = useRef(0);
  const current = items[active];
  const pack = items.filter(
    (a) => !selected.length || selected.includes(a.sprite.id),
  );
  const matches = items.filter(
    ({ sprite: s }) =>
      (!tab || category(s) === tab) &&
      [s.name, ...s.tags]
        .join(" ")
        .toLowerCase()
        .includes(search.trim().toLowerCase()),
  );
  function change(patch: Partial<Choice>) {
    setItems((prev) =>
      prev.map((a, i) => (i === active ? { ...a, ...patch } : a)),
    );
  }
  function close() {
    if (preview) setPreview("");
    else {
      setPlaying(false);
      setActive(-1);
    }
  }
  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    localStorage.theme = dark ? "dark" : "light";
  }, [dark]);
  useEffect(() => {
    if (!playing || !current) return;
    const group = (s: string) => s.replace(/\d+$/, "");
    const keys = Object.keys(current.sprite.frames);
    const variants = keys.filter((k) => group(k) === group(current.pose));
    const seq = variants.length > 1 ? variants : keys;
    const id = setTimeout(
      () => change({ pose: seq[(seq.indexOf(current.pose) + 1) % seq.length] }),
      current.pose === "idle" ? 850 : 220,
    );
    return () => clearTimeout(id);
  }, [playing, current]);
  function notify(t: string) {
    setToast(t);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setToast(""), 2200);
  }
  async function copy(value: string, msg = "Copied prompt!") {
    try {
      if (navigator.clipboard) await navigator.clipboard.writeText(value);
      else {
        const el = document.createElement("textarea");
        el.value = value;
        (document.querySelector("dialog") || document.body).append(el);
        el.select();
        const ok = document.execCommand("copy");
        el.remove();
        if (!ok) throw Error();
      }
      notify(msg);
    } catch {
      setPreview(value);
      notify("Select and copy the text below");
    }
  }
  function zip(list: Choice[]) {
    download(list).catch(() => notify("Download failed"));
  }
  function actions(list: Choice[]) {
    return (
      <>
        <div className="pair">
          <button onClick={() => copy(promptFor(list))}>
            <Copy />
            Copy Codebase Prompt
          </button>
          <button
            title="Preview prompt"
            aria-label="Preview prompt"
            onClick={() => {
              setPlaying(false);
              setPreview(promptFor(list));
            }}
          >
            <Eye />
          </button>
        </div>
        <button className="primary" onClick={() => zip(list)}>
          <Download />
          {current || selected.length
            ? "Download ZIP"
            : "Download All (" + items.length + ")"}
        </button>
      </>
    );
  }
  const notice = toast && <aside role="status">{toast}</aside>;
  return (
    <>
      <header>
        <nav>
          <strong>
            <svg width="32" height="28" viewBox="0 0 16 12" fill="currentColor">
              <path
                fillRule="evenodd"
                d="M3 1h10v4h2v2h-2v4h-1V9h-1v2h-1V9H6v2H5V9H4v2H3V7H1V5h2zM5 3v2h1V3zm5 0v2h1V3z"
              />
            </svg>
            Chibi Agents
          </strong>
          <a
            href={repo + "/blob/main/CONTRIBUTING.md"}
            target="_blank"
            rel="noreferrer"
          >
            Contribute a Sprite on GitHub
            <ArrowUpRight />
          </a>
          <button aria-label="Toggle theme" onClick={() => setDark(!dark)}>
            {dark ? <Sun /> : <Moon />}
          </button>
        </nav>
      </header>
      <main>
        <h1>Sprite library</h1>
        <p>Browse, customize, and download pixel art AI agents.</p>
        <section className="toolbar">
          <div className="tabs">
            {tabs.map((t, i) => (
              <button
                key={t}
                aria-pressed={tab === i}
                onClick={() => setTab(i)}
              >
                {t}
                <small>
                  {items.filter((a) => !i || category(a.sprite) === i).length}
                </small>
              </button>
            ))}
          </div>
          <label className="search">
            <Search />
            <input
              type="search"
              placeholder="Search by name or tag..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </label>
        </section>
        <div className="grid">
          {matches.map((item) => {
            const i = items.indexOf(item),
              s = item.sprite,
              on = selected.includes(s.id);
            return (
              <article key={s.id} className={on ? "chosen" : ""}>
                <button className="inspect" onClick={() => setActive(i)}>
                  <div
                    className="stage"
                    style={
                      {
                        "--tint": colors[i % colors.length],
                      } as React.CSSProperties
                    }
                  >
                    <Art item={item} scale={category(s) === 1 ? 4 : 7} />
                  </div>
                  <div className="caption">
                    {s.name}
                    <small>{size(s)} px</small>
                  </div>
                </button>
                <button
                  role="checkbox"
                  aria-label={"Select " + s.name}
                  aria-checked={on}
                  className="box"
                  onClick={() =>
                    setSelected(
                      on
                        ? selected.filter((id) => id !== s.id)
                        : [...selected, s.id],
                    )
                  }
                >
                  {on && <Check />}
                </button>
                <button
                  className="quick"
                  aria-label={"Download " + s.name}
                  onClick={() => zip([item])}
                >
                  <Download />
                </button>
              </article>
            );
          })}
        </div>
        {!matches.length && <p>No sprites match your search.</p>}
      </main>
      <footer>
        <div className="summary">
          <Layers />
          {selected.length
            ? selected.length +
              " agent" +
              (selected.length === 1 ? "" : "s") +
              " selected"
            : "All agents"}
          {selected.length > 0 && (
            <button
              aria-label="Clear selection"
              onClick={() => setSelected([])}
            >
              <X />
            </button>
          )}
        </div>
        {actions(pack)}
      </footer>
      {current || preview ? (
        <dialog
          ref={(el) => {
            if (el && !el.open) el.showModal();
          }}
          onCancel={(e) => {
            e.preventDefault();
            close();
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget) close();
          }}
        >
          <div className="panel">
            <div className="row">
              <h2>{preview ? "Prompt preview" : current.sprite.name}</h2>
              <button aria-label="Close" onClick={close}>
                <X />
              </button>
            </div>
            {preview ? (
              <>
                <textarea readOnly value={preview} />
                <button className="primary" onClick={() => copy(preview)}>
                  <Copy />
                  Copy Codebase Prompt
                </button>
              </>
            ) : (
              <>
                <p>
                  {tabs[category(current.sprite)]} · {size(current.sprite)} px ·{" "}
                  {current.sprite.author}
                </p>
                <div className={"display " + bg}>
                  <Art item={current} scale={current.zoom} />
                </div>
                <div className="row">
                  <div className="tabs">
                    {[1, 2, 4, 8].map((n) => (
                      <button
                        key={n}
                        aria-pressed={current.zoom === n}
                        onClick={() => change({ zoom: n })}
                      >
                        {n}×
                      </button>
                    ))}
                  </div>
                  <select
                    aria-label="Backdrop"
                    value={bg}
                    onChange={(e) => setBg(e.target.value)}
                  >
                    {["Checkerboard", "Light", "Dark"].map((k) => (
                      <option key={k}>{k}</option>
                    ))}
                  </select>
                </div>
                <div className="row">
                  Frame
                  <select
                    aria-label="Frame"
                    value={current.pose}
                    onChange={(e) => {
                      setPlaying(false);
                      change({ pose: e.target.value });
                    }}
                  >
                    {Object.keys(current.sprite.frames).map((k) => (
                      <option key={k}>{k}</option>
                    ))}
                  </select>
                  <button onClick={() => setPlaying(!playing)}>
                    {playing ? (
                      <>
                        <Pause />
                        Pause
                      </>
                    ) : (
                      <>
                        <Play />
                        Play
                      </>
                    )}
                  </button>
                </div>
                <div className="row">
                  Palette
                  <button
                    onClick={() => {
                      setPlaying(false);
                      change(originals[active]);
                    }}
                  >
                    <RotateCcw />
                    Reset
                  </button>
                  <button
                    onClick={() =>
                      copy(
                        JSON.stringify(current.sprite, null, 2),
                        "Copied JSON!",
                      )
                    }
                  >
                    <Braces />
                    Copy JSON
                  </button>
                </div>
                <div className="swatches">
                  {Object.entries(current.sprite.palette).map(([k, v]) => (
                    <label
                      key={k}
                      title={k + " " + v}
                      style={{ background: v }}
                    >
                      <input
                        type="color"
                        aria-label={"Color " + k}
                        value={v}
                        onChange={(e) =>
                          change({
                            sprite: {
                              ...current.sprite,
                              palette: {
                                ...current.sprite.palette,
                                [k]: e.target.value,
                              },
                            },
                          })
                        }
                      />
                    </label>
                  ))}
                </div>
                <div className="actions">{actions([current])}</div>
              </>
            )}
            {notice}
          </div>
        </dialog>
      ) : (
        notice
      )}
    </>
  );
}
const root = createRoot(document.getElementById("root")!);
load()
  .then((originals) => root.render(<App originals={originals} />))
  .catch(() => root.render("Could not load sprites. Please refresh."));
