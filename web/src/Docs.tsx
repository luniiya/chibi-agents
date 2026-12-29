import { useEffect, useState } from "react";
import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeRaw from "rehype-raw";
import rehypeSanitize from "rehype-sanitize";
import { ArrowLeft } from "lucide-react";
import { HeaderTools } from "./Stage";
import { useTheme, repo } from "./main";
import { galleryPath, tabPath } from "./share";
import readme from "../../README.md?raw";
import contributing from "../../CONTRIBUTING.md?raw";
import credits from "../../CREDITS.md?raw";
import license from "../../LICENSE?raw";
import banner from "../../assets/logo-banner.png";
import poster from "../../assets/try-live-poster.png";
import classic from "../../assets/showcase-classic.png";
import pastel from "../../assets/showcase-pastel.png";
import { Vim } from "./VimHud";
import { cycle, type Act, type Agent } from "./vimKeys";
import "./docs.css";

const screenshots = import.meta.glob<string>("../../docs/screenshots/*.png", {
  eager: true,
  query: "?url",
  import: "default",
});

const pages = [
  ["/docs", "README.md", "Readme", readme],
  ["/docs/contributing", "CONTRIBUTING.md", "Contributing", contributing],
  ["/docs/credits", "CREDITS.md", "Credits", credits],
  ["/docs/license", "LICENSE", "License", license],
] as const;
function resolve(url: string) {
  if (
    url.startsWith("#") ||
    url.startsWith("/") ||
    /^(https?:|mailto:)/i.test(url)
  )
    return url;
  if (url === "assets/showcase-classic.png") return classic;
  if (url === "assets/showcase-pastel.png") return pastel;
  if (url === "assets/logo-banner.png") return banner;
  if (url === "assets/try-live-poster.png") return poster;
  if (url.startsWith("docs/screenshots/")) return screenshots["../../" + url];
  if (url.startsWith("agents/")) return "/" + url;
  return (
    pages.find(([, file]) => file === url)?.[0] ?? repo + "/blob/main/" + url
  );
}
export function Docs() {
  const { light, backdrop, setBackdrop } = useTheme();
  const current =
    pages.find(([path]) => path === location.pathname.replace(/\/$/, "")) ??
    pages[0];
  const [agents, setAgents] = useState<Agent[]>([]);
  useEffect(() => {
    fetch("/agents/index.json")
      .then((r) => r.json())
      .then((index: Agent[]) => setAgents(index.map(({ id, name }) => ({ id, name }))))
      .catch(() => {});
  }, []);
  // The docs have no character, so Vim opens Pip.
  function act(a: Act) {
    const id = "claude-classic";
    const go = (path: string) => location.assign(path);
    switch (a.do) {
      case "theme":
        setBackdrop(a.theme);
        return a.theme === "Auto" ? "Theme follows the system" : a.theme + " theme";
      case "pack":
        return go(galleryPath(a.pack));
      case "gallery":
        return go("/");
      case "docs":
        return go(a.path);
      case "side":
        return go(pages[cycle(pages.length, pages.indexOf(current), a.dir)][0]);
      case "agent":
        return go("/" + a.id);
      case "random":
        return go("/" + agents[Math.floor(Math.random() * agents.length)]?.id);
      case "play":
        return go("/" + id + "/play");
      case "studio":
        return go("/" + id);
      case "tab":
        return go("/" + id + "/" + tabPath(a.tab));
      case "share":
        return navigator.clipboard
          ?.writeText(location.href)
          .then(() => "Link copied");
      default:
        return "E: Not in the docs, open a character first";
    }
  }
  useEffect(() => {
    document.title = current[2] + " · chibi-agents";
    document.getElementById(location.hash.slice(1))?.scrollIntoView();
  }, [current]);
  return (
    <main className={"docs " + (light ? "Light" : "Dark")}>
      <header>
        <a href="/" className="glass round">
          <ArrowLeft />
          Back to Gallery
        </a>
        <HeaderTools repo={repo} backdrop={backdrop} onBackdrop={setBackdrop} />
      </header>
      <nav aria-label="Documentation">
        {pages.map((page) => (
          <a
            key={page[0]}
            href={page[0]}
            aria-current={page === current ? "page" : undefined}
          >
            {page[2]}
          </a>
        ))}
      </nav>
      <article>
        <Markdown
          remarkPlugins={[remarkGfm]}
          rehypePlugins={[rehypeRaw, rehypeSanitize]}
          components={{
            a: ({ href = "", children }) => (
              <a href={resolve(href)}>{children}</a>
            ),
            img: ({ src, alt, width }) => (
              <img src={resolve(String(src))} alt={alt} width={width} />
            ),
            table: ({ children }) => (
              <div className="table-scroll">
                <table>{children}</table>
              </div>
            ),
            h2: ({ children }) => (
              <h2 id={String(children).toLowerCase().replaceAll(" ", "-")}>
                {children}
              </h2>
            ),
            h3: ({ children }) => (
              <h3 id={String(children).toLowerCase().replaceAll(" ", "-")}>
                {children}
              </h3>
            ),
          }}
        >
          {current === pages[3] ? "# " + current[3] : current[3]}
        </Markdown>
      </article>
      <Vim
        page="docs"
        where={"docs · " + current[2].toLowerCase()}
        agents={agents}
        act={act}
      />
    </main>
  );
}
