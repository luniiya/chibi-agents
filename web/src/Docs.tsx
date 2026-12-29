import { useEffect } from "react";
import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeRaw from "rehype-raw";
import rehypeSanitize from "rehype-sanitize";
import { ArrowLeft } from "lucide-react";
import { HeaderTools } from "./Stage";
import { useTheme, repo } from "./main";
import readme from "../../README.md?raw";
import contributing from "../../CONTRIBUTING.md?raw";
import credits from "../../CREDITS.md?raw";
import license from "../../LICENSE?raw";
import banner from "../../assets/logo-banner.png";
import poster from "../../assets/try-live-poster.png";
import classic from "../../assets/showcase-classic.png";
import pastel from "../../assets/showcase-pastel.png";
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
    </main>
  );
}
