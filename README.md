<p align="center">
  <img src="assets/logo-banner.png" width="410" alt="chibi-agents">
</p>

---

<p align="center">
  <strong>Open-source pixel-art sprites, animations, wearables and speech bubbles for AI agents.</strong><br>
  <a href="https://chibi.luniiya.me">Try every agent live at chibi.luniiya.me</a> · <a href="CONTRIBUTING.md">Contribute a PR</a>
</p>

[![Try Chibi Agents live at chibi.luniiya.me](assets/try-live-poster.png)](https://chibi.luniiya.me)

## Contribute (PRs are very welcome!)

This library is community-built and we want to grow it together. Missing your favorite AI mascot, want to design a new pastel chibi, add a silly hat, or animate a new emote? **Please open a pull request!**

- Check [CONTRIBUTING.md](CONTRIBUTING.md) and [AGENTS.md](AGENTS.md) for the sprite format, preview flow and rules (single-character and pack-specific animations are totally welcome).
- Preview locally with [Bun](https://bun.sh): `bun install && bun run dev` (and `bun run validate` before opening your PR).

## Classic Mascots

**23 sprites, 1143 animations, 10 accessories.** [Classic Mascots](https://chibi.luniiya.me/classic) are the core pack: Claude's Pip, Codex, Gemini, Grok, OpenCode and the Qwen capybara (with eight outfits in the Variant tab). Every Classic sprite supports **Compacting** (squeeze and pop back into shape), full directional walks and custom colors.

![The Classic mascots hanging out in the Cozy Office: Claude Pip, Codex and Grok on the rug, Gemini sipping coffee on the couch, OpenCode working at the desk and Qwen nearby](assets/showcase-classic.png)

## States, one-shot animations and wearables

Every sprite ships with looping **States** (Working, Thinking, Ultrathink, Sleeping, Eating, Coffee Break, Beats, Hot Bath, 10 subtle face emotions and more) and **one-shot Animations** that play once and return cleanly to idle (Compacting, Celebrate, Hello, Table Slam, Deploy, Delegating, Fired, LGTM, Rubber Duck and more).

Mix in 10 pixel wearables (Santa Hat, Witch Hat, spinning Propeller Cap, Pants + Belt, Kawaii Bow, Cat Ears, Glasses, Sprout, Star Clip, Mini Halo) and live speech or thought bubbles.

## Pastel Chibis

Also included as a bonus pack: [10 Pastel Chibis](https://chibi.luniiya.me/pastel) (GPT, Gemini, GLM, DeepSeek, Claude, Qwen, Grok, Meta, Kimi and MiniMax), walking in all four directions with full back views.

![The ten Pastel Chibis lined up under a sky of pixel stars](assets/showcase-pastel.png)

## Use in your app or agent office

### Option A: Install as a package

```sh
bun add github:luniiya/chibi-agents
```

```ts
import { getSprite, getAccessory, clipsFor, renderClip, tickMs } from "chibi-agents";
const pip = getSprite("claude-classic");
const idle = clipsFor(pip).find(clip => clip.id === "idle")!;
const sprite = renderClip(pip, idle, getAccessory("sprout"));
const rows = idle.sequence.map(i => sprite.frames[idle.frames[i]]);
console.log(rows, sprite.palette, tickMs);
```

Each row uses palette keys, with `.` for transparency. Play one grid per `tickMs`. The data ships with the package and needs no fetch.

For commercial projects, use **`listSprites({ mitOnly: true })`** to skip Qwen Classic and all its outfits. This filters the roster at runtime. The package includes the full collection under the [licenses below](#license).

React apps can `import { Bubble } from "chibi-agents/react"` and render `<Bubble kind="speech" text="Hello!" />`.

### Option B: Studio ZIP or Copy Prompt

1. Open [chibi.luniiya.me](https://chibi.luniiya.me), pick an agent, tweak colors or add a wearable.
2. Click **Download ZIP** for the current clip, **Download All Animations ZIP** under **Export** for every clip on that character, or **Download All (MIT)** in the gallery for the whole MIT roster (skipping Qwen Classic).
3. Or click **Copy Prompt** to paste the customized sprite data and playback instructions straight into your coding agent.

#### Play the exported sprite sheet

Each export includes `sheet.png` (native horizontal strip, nearest-neighbor scaling), `animation.json`, `sprite.json`, `README.md`, and transparent PNGs at 1x, 4x and 8x:

```json
{
  "id": "deploying",
  "tickMs": 150,
  "loop": false,
  "returnTo": "idle",
  "frames": ["deploying1", "deploying2", "..."]
}
```

- Draw frames with `imageSmoothingEnabled = false` (or `image-rendering: pixelated` in CSS).
- When `loop` is `true`, cycle the strip while the agent stays in that state.
- When `loop` is `false`, play once and settle on the aligned `idle` frame at the end of `sheet.png`.

#### Render live speech and thought bubbles

Status text stays separate from the sprite pixels so you can update it dynamically as your agent works. Every ZIP bundles the dependency-free [Canvas renderer](web/src/bubble.ts) and [React component](web/src/Bubble.tsx):

```tsx
<Bubble kind="thought" text="Reviewing your PR..." />
```

### Option C: Consume raw sprite data directly

Every sprite lives in [`agents/<id>/sprite.json`](agents/index.json) as a plain palette-indexed pixel grid (`"."` is transparent), and wearables live in [`agents/accessories.json`](agents/accessories.json). Recolor any slot at runtime without touching an image editor.

## Credits

Qwen Classic and its seven outfits adapt the [clawd-office capybara](https://github.com/tungsten-w/clawd-office/blob/ada8592/internal/web/static/qwen.js). This is unofficial fan work. The Qwen mascot and logo belong to Alibaba Cloud.

The 29 office emotes were redrawn from clawd-office and contributed under MIT. See [CREDITS.md](CREDITS.md) for full attribution and license notices.

## License

[MIT](LICENSE) © 2026 Luniiya, except for **Qwen Classic** and its outfits, which use [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/) (attribution, noncommercial use and share-alike).
