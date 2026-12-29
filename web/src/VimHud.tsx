import {
  useEffect,
  useLayoutEffect,
  useReducer,
  useRef,
  useState,
  type ReactNode,
  type Ref,
} from "react";
import { reducedMotion } from "./motion";
import {
  chordMs,
  complete,
  filterHints,
  hintKeys,
  hintLabels,
  normalKey,
  pixelText,
  runCommand,
  scrollPos,
  type Act,
  type Agent,
  type Page,
  type Step,
} from "./vimKeys";

/*
 * Vim keys for the whole site. Quiet until a key is pressed:
 *   f / F  hint labels on everything clickable (F opens links in a new tab)
 *   :      the command line, with completion (:play, :pastel, :e gemini, :dark)
 *   ?      the cheatsheet
 *   j k d u gg G scroll, h l step through packs, tabs or doc pages
 * The page carries out everything else through `act`, which can answer with
 * a line for the status bar. Typing in a field is never touched, except Esc.
 */
type Props = {
  page: Page;
  /** Shown in the status bar, like Vim's file name. */
  where: string;
  agents: readonly Agent[];
  /** The character whose sprite waves on the cheatsheet. */
  sprite?: string;
  act: (act: Act) => string | void | Promise<string | void>;
};
type Hint = {
  label: string;
  el: HTMLElement;
  x: number;
  y: number;
  w: number;
  h: number;
};
type Box = { x: number; y: number; w: number; h: number };
type Ui = {
  on: boolean;
  mode: "normal" | "hints" | "command";
  help: boolean;
  pending: string;
  msg: string;
  error: boolean;
  hints: Hint[];
  typed: string;
  newTab: boolean;
  flash: (Box & { id: number }) | null;
};
const idle: Ui = {
  on: false,
  mode: "normal",
  help: false,
  pending: "",
  msg: "",
  error: false,
  hints: [],
  typed: "",
  newTab: false,
  flash: null,
};

const clickable = [
  "a[href]",
  "button:not(:disabled)",
  "input:not([type=hidden]):not(:disabled)",
  "select:not(:disabled)",
  "textarea:not(:disabled)",
  "summary",
  "[role=button]",
  "[role=tab]",
].join(",");
const textField = (el: Element) =>
  el instanceof HTMLTextAreaElement ||
  el instanceof HTMLSelectElement ||
  (el instanceof HTMLInputElement &&
    !/^(button|submit|reset|checkbox|radio|color|range|file)$/.test(el.type));
const typing = (t: EventTarget | null) =>
  t instanceof HTMLElement && (t.isContentEditable || textField(t));
const smooth = (): ScrollBehavior => (reducedMotion() ? "auto" : "smooth");

/** Everything clickable that is on screen and not covered by something else. */
function findTargets(layer: HTMLElement) {
  const vw = innerWidth;
  const vh = innerHeight;
  const out: Omit<Hint, "label">[] = [];
  for (const el of document.querySelectorAll<HTMLElement>(clickable)) {
    if (layer.contains(el) || el.closest("[inert], [aria-hidden=true]"))
      continue;
    const r = el.getBoundingClientRect();
    const left = Math.max(r.left, 0);
    const top = Math.max(r.top, 0);
    const right = Math.min(r.right, vw);
    const bottom = Math.min(r.bottom, vh);
    if (right - left < 4 || bottom - top < 4) continue;
    const hit = document.elementFromPoint(
      (left + right) / 2,
      (top + bottom) / 2,
    );
    // A swatch hides its color input under a label, so an ancestor counts.
    if (!hit || !(el.contains(hit) || hit.contains(el))) continue;
    if (getComputedStyle(el).visibility === "hidden") continue;
    out.push({ el, x: left, y: top, w: right - left, h: bottom - top });
  }
  // A label wrapping its own input gets one hint, on the input.
  return out.filter(
    (t) => !out.some((o) => o !== t && t.el.contains(o.el) && t.el.tagName === "LABEL"),
  );
}

export function Vim(props: Props) {
  const live = useRef(props);
  live.current = props;
  const ui = useRef<Ui>(idle);
  const [, render] = useReducer((n: number) => n + 1, 0);
  const layer = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const chord = useRef(0);
  const runRef = useRef<(step: Step) => void>(() => {});
  const set = (patch: Partial<Ui>) => {
    ui.current = { ...ui.current, ...patch };
    render();
  };

  useEffect(() => {
    const main = () => layer.current?.closest("main") ?? null;
    const scroller = () =>
      (live.current.page === "studio"
        ? main()?.querySelector<HTMLElement>(".inspector .scroll")
        : main()) ?? document.scrollingElement;
    const say = (msg = "", error = false) => set({ msg, error, on: true });

    function stop() {
      clearTimeout(chord.current);
      ui.current = { ...idle, flash: ui.current.flash };
      render();
    }
    function startHints(newTab: boolean) {
      const el = layer.current;
      if (!el) return;
      // Raise the layer above any open menu, so its hints show on top.
      if (el.matches(":popover-open")) el.hidePopover();
      el.showPopover();
      const targets = findTargets(el);
      if (!targets.length) return say("No links to follow here", true);
      const labels = hintLabels(targets.length);
      set({
        on: true,
        mode: "hints",
        typed: "",
        newTab,
        msg: "",
        error: false,
        hints: targets.map((t, i) => ({ ...t, label: labels[i] })),
      });
    }
    function follow(hint: Hint, newTab: boolean) {
      const { el } = hint;
      set({
        mode: "normal",
        hints: [],
        typed: "",
        flash: { x: hint.x, y: hint.y, w: hint.w, h: hint.h, id: Date.now() },
        msg: "",
      });
      if (textField(el)) return el.focus();
      if (newTab && el instanceof HTMLAnchorElement)
        return void open(el.href, "_blank", "noopener");
      el.focus({ preventScroll: true });
      el.click();
    }
    function search() {
      if (live.current.page === "studio") live.current.act({ do: "tab", tab: "Agents" });
      let tries = 0;
      const find = () => {
        const input = main()?.querySelector<HTMLInputElement>("input[type=search]");
        if (input) {
          input.focus();
          input.select();
        } else if (tries++ < 20) requestAnimationFrame(find);
      };
      find();
    }
    function scroll(step: Step & { do: "scroll" }, repeat: boolean) {
      const el = scroller();
      if (!el) return;
      const by = step.by === "line" ? 64 : el.clientHeight / 2;
      el.scrollBy({ top: by * step.dir, behavior: repeat ? "instant" : smooth() });
    }
    async function run(step: Step, repeat = false) {
      if (step.do !== "hints" && step.do !== "quit") set({ on: true, msg: "", error: false });
      switch (step.do) {
        case "scroll":
          return scroll(step, repeat);
        case "top":
          return scroller()?.scrollTo({ top: 0, behavior: smooth() });
        case "bottom": {
          const el = scroller();
          return el?.scrollTo({ top: el.scrollHeight, behavior: smooth() });
        }
        case "hints":
          return startHints(!!step.tab);
        case "command":
          return set({ mode: "command" });
        case "help":
          return set({ help: !ui.current.help });
        case "search":
          return search();
        case "quit":
          return stop();
        case "say":
          return say(step.text, step.error);
        default: {
          const text = await live.current.act(step);
          if (text) say(text);
        }
      }
    }

    function key(e: KeyboardEvent) {
      if (e.isComposing) return;
      const now = ui.current;
      const eat = () => {
        e.preventDefault();
        e.stopImmediatePropagation();
      };
      if (now.help) {
        const box = dialog.current?.querySelector(".vim-help-body");
        if (e.key === "Escape" || e.key === "?" || e.key === "q") {
          eat();
          set({ help: false });
        } else if (e.key === "j" || e.key === "k") {
          eat();
          box?.scrollBy({ top: e.key === "j" ? 64 : -64, behavior: e.repeat ? "instant" : smooth() });
        }
        return;
      }
      if (now.mode === "hints") {
        eat();
        if (e.key === "Escape") return set({ mode: "normal", hints: [], typed: "" });
        const typed =
          e.key === "Backspace"
            ? now.typed.slice(0, -1)
            : hintKeys.includes(e.key.toLowerCase()) && e.key.length === 1
              ? now.typed + e.key.toLowerCase()
              : now.typed;
        const { left, picked } = filterHints(now.hints.map((h) => h.label), typed);
        if (picked) return follow(now.hints.find((h) => h.label === picked)!, now.newTab || e.shiftKey);
        if (!left.length) return set({ typed: now.typed });
        return set({ typed });
      }
      // The command line handles its own keys.
      if (now.mode === "command") return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (typing(e.target)) {
        if (e.key === "Escape") {
          eat();
          (e.target as HTMLElement).blur();
        }
        return;
      }
      if (e.key === "Escape") {
        // Let the page have it too: the Mini-Office leaves on Escape.
        if (now.on) stop();
        return;
      }
      const { step, pending } = normalKey(e.key, live.current.page, now.pending);
      clearTimeout(chord.current);
      if (pending) {
        eat();
        set({ pending, on: true, msg: "", error: false });
        chord.current = window.setTimeout(() => set({ pending: "" }), chordMs);
        return;
      }
      if (now.pending) set({ pending: "" });
      if (!step) return;
      if (e.repeat && step.do !== "scroll") return eat();
      // Space keeps clicking a focused button.
      if (
        e.key === " " &&
        e.target instanceof Element &&
        e.target.closest("button, a, summary, [role=button]")
      )
        return;
      eat();
      run(step, e.repeat);
    }
    function down(e: PointerEvent) {
      const now = ui.current;
      if (!now.on || now.help) return;
      if (e.target instanceof Node && layer.current?.contains(e.target)) return;
      stop();
    }
    let raf = 0;
    const scrolled = () => {
      if (!ui.current.on) return;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(render);
    };
    runRef.current = run;
    addEventListener("keydown", key, true);
    addEventListener("pointerdown", down, true);
    document.addEventListener("scroll", scrolled, { capture: true, passive: true });
    addEventListener("resize", scrolled);
    return () => {
      removeEventListener("keydown", key, true);
      removeEventListener("pointerdown", down, true);
      document.removeEventListener("scroll", scrolled, { capture: true });
      removeEventListener("resize", scrolled);
      cancelAnimationFrame(raf);
      clearTimeout(chord.current);
    };
  }, []);
  const now = ui.current;
  const shown = now.on || now.mode !== "normal" || !!now.flash;
  useLayoutEffect(() => {
    const el = layer.current;
    if (!el) return;
    const open = el.matches(":popover-open");
    if (shown && !open) el.showPopover();
    if (!shown && open) el.hidePopover();
  }, [shown]);
  useLayoutEffect(() => {
    const el = dialog.current;
    if (!el) return;
    if (now.help && !el.open) el.showModal();
    if (!now.help && el.open) el.close();
  }, [now.help]);
  useEffect(() => {
    if (!now.flash) return;
    const timer = setTimeout(() => set({ flash: null }), 420);
    return () => clearTimeout(timer);
  }, [now.flash]);

  const ruler = (() => {
    if (!now.on || props.page === "play") return "";
    const el =
      props.page === "studio"
        ? layer.current?.closest("main")?.querySelector(".inspector .scroll")
        : layer.current?.closest("main");
    return el ? scrollPos(el.scrollTop, el.scrollHeight, el.clientHeight) : "";
  })();
  const badge =
    now.mode === "hints" ? "hint" : now.mode === "command" ? "command" : "normal";

  return (
    <>
      <div ref={layer} className="vim" popover="manual" aria-live="polite">
        {(now.mode === "hints" || now.flash) && (
          <Hints
            hints={now.hints}
            typed={now.typed}
            flash={now.flash}
          />
        )}
        {(now.on || now.mode !== "normal") && (
          <div className="vim-dock">
            {now.mode === "command" && (
              <CommandLine
                agents={props.agents}
                onCancel={() => set({ mode: "normal" })}
                onRun={(text) => {
                  set({ mode: "normal" });
                  runRef.current(runCommand(text, props.page, props.agents));
                }}
              />
            )}
            <div className={"vim-line " + badge}>
              <Pixels className="vim-mode" text={badge} />
              <span className="vim-where">{props.where}</span>
              <span className={"vim-msg" + (now.error ? " error" : "")}>
                {now.mode === "hints"
                  ? `${filterHints(now.hints.map((h) => h.label), now.typed).left.length} targets · type a label${now.newTab ? " (new tab)" : ""}`
                  : now.msg}
              </span>
              {now.pending && <kbd className="vim-pending">{now.pending}</kbd>}
              {ruler && <span className="vim-ruler">{ruler}</span>}
            </div>
          </div>
        )}
      </div>
      <Cheatsheet
        ref={dialog}
        page={props.page}
        sprite={props.sprite}
        onClose={() => set({ help: false })}
      />
    </>
  );
}

/** Pixel font text, drawn at whole pixel steps. */
export function Pixels({
  text,
  scale = 2,
  className = "",
}: {
  text: string;
  scale?: number;
  className?: string;
}) {
  const { d, width, height } = pixelText(text);
  return (
    <svg
      className={"pixels " + className}
      width={width * scale}
      height={height * scale}
      viewBox={`0 0 ${width} ${height}`}
      shapeRendering="crispEdges"
      aria-label={text}
      role="img"
    >
      <path d={d} />
    </svg>
  );
}

/** A tag with one pixel notched off each corner. */
const tag = (w: number, h: number) =>
  `M1 0H${w - 1}V1H${w}V${h - 1}H${w - 1}V${h}H1V${h - 1}H0V1H1Z`;

function Hints({
  hints,
  typed,
  flash,
}: {
  hints: Hint[];
  typed: string;
  flash: Ui["flash"];
}) {
  const scale = 2;
  const pad = 3;
  return (
    <svg
      className="vim-hints"
      width={innerWidth}
      height={innerHeight}
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      {flash && (
        <rect
          key={flash.id}
          className="vim-flash"
          x={Math.round(flash.x)}
          y={Math.round(flash.y)}
          width={Math.round(flash.w)}
          height={Math.round(flash.h)}
          rx="6"
        />
      )}
      {hints
        .filter((h) => h.label.startsWith(typed))
        .map((h) => {
          const head = pixelText(h.label.slice(0, typed.length));
          const tail = pixelText(h.label.slice(typed.length));
          const text = pixelText(h.label);
          const w = text.width * scale + pad * 2;
          const hh = text.height * scale + pad * 2;
          const x = Math.round(Math.min(Math.max(h.x - 4, 2), innerWidth - w - 4));
          const y = Math.round(Math.min(Math.max(h.y - 6, 2), innerHeight - hh - 4));
          return (
            <g key={h.label} className="vim-hint" data-label={h.label}>
              {typed && (
                <rect
                  className="vim-target"
                  x={Math.round(h.x) + 0.5}
                  y={Math.round(h.y) + 0.5}
                  width={Math.round(h.w) - 1}
                  height={Math.round(h.h) - 1}
                  rx="6"
                />
              )}
              <g transform={`translate(${x} ${y})`}>
                <g className="vim-pop">
                  <path className="vim-tag-shadow" d={tag(w + 2, hh + 2)} transform="translate(-1 1)" />
                  <path className="vim-tag-edge" d={tag(w + 2, hh + 2)} transform="translate(-1 -1)" />
                  <path className="vim-tag" d={tag(w, hh)} />
                  <g transform={`translate(${pad} ${pad}) scale(${scale})`}>
                    <path className="vim-typed" d={head.d} />
                    <path
                      className="vim-glyph"
                      d={tail.d}
                      transform={`translate(${typed ? head.width + 1 : 0} 0)`}
                    />
                  </g>
                </g>
              </g>
            </g>
          );
        })}
    </svg>
  );
}

function CommandLine({
  agents,
  onRun,
  onCancel,
}: {
  agents: readonly Agent[];
  onRun: (text: string) => void;
  onCancel: () => void;
}) {
  const [text, setText] = useState("");
  // What was typed before Tab started cycling, and where the cycle is.
  const [base, setBase] = useState<string | null>(null);
  const [pick, setPick] = useState(-1);
  const options = complete(base ?? text, agents);
  function cycle(dir: number) {
    if (!options.length) return;
    const from = base ?? text;
    const next = pick + dir < -1 ? options.length - 1 : pick + dir >= options.length ? -1 : pick + dir;
    setBase(from);
    setPick(next);
    setText(next < 0 ? from : options[next].text);
  }
  return (
    <form
      className="vim-command"
      onSubmit={(e) => {
        e.preventDefault();
        onRun(text);
      }}
    >
      {options.length > 0 && text.trim() !== "" && (
        <ul className="vim-menu" role="listbox" aria-label="Commands">
          {options.map((o, i) => (
            <li
              key={o.text}
              role="option"
              aria-selected={i === pick}
              onPointerDown={(e) => {
                e.preventDefault();
                onRun(o.text);
              }}
            >
              <b>{o.text}</b>
              <small>{o.hint}</small>
            </li>
          ))}
        </ul>
      )}
      <label>
        <Pixels text=":" className="vim-colon" />
        <input
          autoFocus
          aria-label="Vim command"
          spellCheck={false}
          autoComplete="off"
          autoCapitalize="off"
          enterKeyHint="go"
          value={text}
          placeholder="play, pastel, e gemini, dark, help"
          onBlur={onCancel}
          onChange={(e) => {
            setText(e.target.value);
            setBase(null);
            setPick(-1);
          }}
          onKeyDown={(e) => {
            const stop = () => {
              e.preventDefault();
              e.stopPropagation();
            };
            if (e.key === "Escape" || (e.key === "Backspace" && !text)) {
              stop();
              onCancel();
            } else if (e.key === "Tab" || e.key === "ArrowDown") {
              stop();
              cycle(e.shiftKey ? -1 : 1);
            } else if (e.key === "ArrowUp") {
              stop();
              cycle(-1);
            } else if (e.key !== "Enter") e.stopPropagation();
          }}
        />
      </label>
    </form>
  );
}

const sections: {
  title: string;
  pages: Page[];
  rows: [ReactNode, string][];
}[] = [
  {
    title: "Everywhere",
    pages: ["gallery", "studio", "play", "docs"],
    rows: [
      [<><kbd>f</kbd><kbd>F</kbd></>, "Hint every button and link, F opens links in a new tab"],
      [<kbd>:</kbd>, "Command line, Tab completes"],
      [<kbd>?</kbd>, "This cheatsheet"],
      [<kbd>Esc</kbd>, "Close, cancel or leave a field"],
    ],
  },
  {
    title: "Scrolling",
    pages: ["gallery", "studio", "docs"],
    rows: [
      [<><kbd>j</kbd><kbd>k</kbd></>, "Down and up"],
      [<><kbd>d</kbd><kbd>u</kbd></>, "Half a page"],
      [<><kbd>gg</kbd><kbd>G</kbd></>, "Top and bottom"],
      [<><kbd>h</kbd><kbd>l</kbd></>, "Previous and next pack, tab or doc page"],
      [<kbd>/</kbd>, "Search agents"],
    ],
  },
  {
    title: "Studio",
    pages: ["studio"],
    rows: [
      [<><kbd>1</kbd>to<kbd>6</kbd></>, "Agents, Variant, Wear, Colors, Animations, Export"],
      [<><kbd>H</kbd><kbd>L</kbd><kbd>[</kbd><kbd>]</kbd></>, "Previous and next tab"],
      [<kbd>Space</kbd>, "Play or pause"],
      [<kbd>p</kbd>, "Play in the Mini-Office"],
    ],
  },
  {
    title: "Mini-Office",
    pages: ["play"],
    rows: [
      [<><kbd>h</kbd><kbd>j</kbd><kbd>k</kbd><kbd>l</kbd></>, "Walk, like WASD and the arrows"],
      [<><kbd>E</kbd><kbd>Space</kbd></>, "Sit, use or pet"],
      [<kbd>Esc</kbd>, "Back to Studio"],
    ],
  },
  {
    title: "Commands",
    pages: ["gallery", "studio", "play", "docs"],
    rows: [
      [<><kbd>:play</kbd><kbd>:studio</kbd></>, "Mini-Office or Studio"],
      [<><kbd>:classic</kbd><kbd>:pastel</kbd><kbd>:all</kbd></>, "Browse a pack"],
      [<><kbd>:e gemini</kbd><kbd>:random</kbd></>, "Open an agent"],
      [<><kbd>:colors</kbd><kbd>:3</kbd></>, "Open a Studio tab"],
      [<><kbd>:dark</kbd><kbd>:light</kbd><kbd>:auto</kbd></>, "Theme"],
      [<><kbd>:reset</kbd><kbd>:w</kbd></>, "Default look, copy the link"],
      [<><kbd>:docs</kbd><kbd>:q</kbd></>, "Read the docs, leave Vim mode"],
    ],
  },
];

function Cheatsheet({
  ref,
  page,
  sprite = "claude-classic",
  onClose,
}: {
  ref: Ref<HTMLDialogElement>;
  page: Page;
  sprite?: string;
  onClose: () => void;
}) {
  const here = sections.filter((s) => s.pages.includes(page) && s.pages.length < 4);
  const ordered = [
    ...here,
    ...sections.filter((s) => !here.includes(s) && s.pages.includes(page)),
    ...sections.filter((s) => !s.pages.includes(page)),
  ];
  return (
    <dialog
      ref={ref}
      className="vim-help"
      aria-label="Vim keys"
      onClose={onClose}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <header>
        <img src={`/agents/${sprite}/1x.png`} alt="" width="64" height="64" />
        <div>
          <Pixels text="vim keys" scale={3} className="vim-title" />
          <p>Quiet until you press one. Fields keep every key but Esc.</p>
        </div>
        <button className="glass round compact" onClick={onClose}>
          <kbd>Esc</kbd> Close
        </button>
      </header>
      {/* Focus lands here, not on Close, so arrows and j k scroll at once. */}
      <div className="vim-help-body" tabIndex={-1} autoFocus>
        {ordered.map((s) => (
          <section key={s.title} className={here.includes(s) ? "here" : undefined}>
            <h3>
              {s.title}
              {here.includes(s) && <Pixels text="you are here" className="vim-here" />}
            </h3>
            <dl>
              {s.rows.map(([keys, text], i) => (
                <div key={i}>
                  <dt>{keys}</dt>
                  <dd>{text}</dd>
                </div>
              ))}
            </dl>
          </section>
        ))}
      </div>
    </dialog>
  );
}
