import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Check, ChevronRight, Copy, Download, Link2 } from "lucide-react";
import { download, promptFor, type Choice } from "./export";
import { Burst } from "./motion";

export async function copyText(value: string) {
  if (navigator.clipboard) return navigator.clipboard.writeText(value);
  // The async clipboard API is unavailable on plain http hosts.
  const el = document.createElement("textarea");
  el.value = value;
  document.body.append(el);
  el.select();
  const ok = document.execCommand("copy");
  el.remove();
  if (!ok) throw Error("Copy failed");
}

/** Runs an action, then morphs into a checkmark for a moment. */
function ActionButton({
  icon,
  label,
  done,
  className = "",
  action,
}: {
  icon: ReactNode;
  label: string;
  done: string;
  className?: string;
  action: () => Promise<boolean>;
}) {
  const [run, setRun] = useState(0);
  const [ok, setOk] = useState(false);
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);
  return (
    <button
      className={"action " + className}
      aria-label={ok ? done : label}
      onClick={async () => {
        if (!(await action())) return;
        setOk(true);
        setRun((n) => n + 1);
        clearTimeout(timer.current);
        timer.current = window.setTimeout(() => setOk(false), 1800);
      }}
    >
      <span key={String(ok)} className="morph">
        {ok ? <Check /> : icon}
      </span>
      {/* Both labels share a cell, so the button never changes width. */}
      <span className="labels">
        <span className={ok ? "off" : ""} aria-hidden={ok}>
          {label}
        </span>
        <span className={ok ? "" : "off"} aria-hidden={!ok}>
          {done}
        </span>
      </span>
      <Burst run={run} />
    </button>
  );
}

type Notify = (message: string, ok?: boolean) => void;
type ExportProps = {
  items: Choice[];
  label: string;
  className?: string;
  notify: Notify;
};

export function ZipButton({ items, label, className, notify }: ExportProps) {
  return (
    <ActionButton
      className={className}
      icon={<Download />}
      label={label}
      done="Downloaded!"
      action={async () => {
        try {
          await download(items);
          notify("ZIP downloaded");
          return true;
        } catch {
          notify("Download failed. Please try again.", false);
          return false;
        }
      }}
    />
  );
}

export function PromptButton({ items, label, className, notify }: ExportProps) {
  return (
    <ActionButton
      className={className}
      icon={<Copy />}
      label={label}
      done="Copied!"
      action={async () => {
        try {
          await copyText(promptFor(items));
          notify("Prompt copied. Paste it into your coding agent.");
          return true;
        } catch {
          notify(
            "Clipboard blocked. Copy it from Export, Preview prompt.",
            false,
          );
          return false;
        }
      }}
    />
  );
}

export function ShareButton({
  link,
  notify,
}: {
  /** Puts the current look in the address bar and returns the full link. */
  link: () => string;
  notify: Notify;
}) {
  return (
    <ActionButton
      className="glass round compact"
      icon={<Link2 />}
      label="Share"
      done="Done"
      action={async () => {
        try {
          await copyText(link());
          notify("Short link copied!");
          return true;
        } catch {
          notify(
            "Clipboard blocked. Copy the link from the address bar.",
            false,
          );
          return false;
        }
      }}
    />
  );
}

export function PromptPreview({ items }: { items: Choice[] }) {
  const [open, setOpen] = useState(false);
  const prompt = useMemo(() => (open ? promptFor(items) : ""), [open, items]);
  return (
    <div className="preview">
      <button
        className="disclosure"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        <ChevronRight />
        Preview prompt
      </button>
      {open && (
        <textarea
          readOnly
          aria-label="Prompt preview"
          value={prompt}
          onFocus={(e) => e.target.select()}
        />
      )}
    </div>
  );
}
