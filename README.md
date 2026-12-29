# Chibi Agents

**An open-source pixel-art sprite library for AI agents.** 23 sprites, 1143 animations, 10 accessories. The 13 Classic mascots and 10 Pastel Chibis share 49 animations each, including Walking, Eating, Coffee Break and 29 office emotes such as Panic, Table Slam, Head Pat, Rubber Duck and Deploy. Every Classic adds Compacting, and Pip, Gemini Classic and DeepSeek each have a signature move. Pick an agent and variant, inspect every animation, then download a ZIP or copy a prompt for your codebase.

[Run the demo](#run-the-demo) · [Pastel Chibis](#pastel-chibis) · [Classic Mascots](#classic-mascots) · [Contribute a sprite](CONTRIBUTING.md) · [Licenses](#license)

![GPT, Gemini, GLM, DeepSeek, Claude, Qwen, Grok, Meta, Kimi and MiniMax](assets/showcase-pastel.png)
![Claude, Codex, Gemini, OpenCode, Grok and Qwen Classic](assets/showcase-classic.png)

## Run the demo

### Docker

```sh
git clone https://github.com/luniiya/chibi-agents.git
cd chibi-agents
docker compose up -d
```

Open [http://localhost:7271](http://localhost:7271). Set `PORT` to change the host port. Use `docker compose up -d --build` after pulling new sprites.

### Bun

From the repository root, run

```sh
bun install
bun run dev
```

Visit [http://localhost:7271](http://localhost:7271). Run `bun run validate` for schema checks, tests and TypeScript, or `bun run build` to generate the static site in `web/dist/`.

### Customize and export

- **Pick** an agent in the gallery to open Studio, then switch between its Pastel Chibi and Classic Mascot variants where both exist.
- **Animate** your character in **Animations**. States, such as the emotions, Working or Reading, loop until you pick something else. Animations, such as Hello, Table Slam or Deploy, are one-shot events: they play once in Mini-Office and then hand back to the state before, and Studio replays them with a short rest so each pass reads as one event. Walking cycles left and right. Classic mascots can squeeze and pop with Compacting. Star states and animations for the Mini-Office menu.
- **Dress up** with an accessory and click any color to change it. Edits last until you reset or reload.
- **Share** a short link that restores the character, accessory, colors and animation. For example, try `/deepseek?a=s`.
- **Play in Mini-Office** to walk your character around with WASD, arrow keys, a tap or the on-screen joystick. Press E at the desk or couch. Press E at the paint bucket, or tap it, to repaint the place as one of five worlds: Cozy Office, Sunny Field, IKEA Showroom, Late-Night Café or Lo-Fi Rooftop. Each world's two seats play animations from the library, such as Eating at the picnic table or Beats on the rooftop, and Mini-Office reopens in the world you picked last.
- **Export** a ZIP or a codebase prompt for one character, or collect several in a pack. A ZIP has the applicable license notices and a folder per sprite with frames in `sprite.json`, a horizontal PNG strip of the selected animation, playback order, timing and `loop` (false for a one-shot) in `animation.json`, and the chosen frame at 1×, 4× and 8×. Accessories are drawn into every frame and included as `accessory.json`. For one-shots, `returnTo` names the idle frame appended to `sheet.png` at the same size and foot position. Download All Animations ZIP creates a folder per clip for the current character. The gallery MIT ZIP excludes all Qwen Classic outfits.

### Pixel bubbles

In **Animations**, select Speech or Thought and type a message to show it above the sprite in Studio and Mini-Office. Off clears it. Thinking shows a thought bubble with your text or `...` by default. Messages stay out of shared URLs.

Download ZIP includes [bubble.ts](web/src/bubble.ts), a dependency-free Canvas renderer, and [Bubble.tsx](web/src/Bubble.tsx), its React wrapper. Copy Codebase Prompt includes both sources too. When active, the message is saved separately as `bubble.json` in the sprite folder so you can change it without redrawing the sprite sheet.

```tsx
import { Bubble } from "./Bubble.tsx";
import { drawBubble } from "./bubble.ts";

// Render above your sprite in React
<Bubble kind="speech" text={agent.status} dark={false} />

// Or draw on a canvas with the pointer at the character's head
drawBubble(ctx, { kind: "thought", text: agent.status }, x, headY - 3);
```

Text wraps at 142 native pixels by default. Set the React `maxWidth` and integer `scale` props to fit your layout. Canvas accepts optional `dark` and `maxWidth` arguments after the coordinates.

### Links

| Path | Opens |
|:--|:--|
| `/`, `/classic`, `/pastel`, `/all` | Gallery, by pack |
| `/docs`, `/docs/contributing`, `/docs/credits`, `/docs/license` | Repository documentation |
| `/<spriteId>` | Studio |
| `/<spriteId>/animations`, `/accessories`, `/colors`, `/export`, `/variant` | Studio on that tab |
| `/<spriteId>/play` | Mini-Office |

Studio and Mini-Office links take three optional parameters: `a` for the accessory, `p` for the animation and `c` for changed colors.

Prompts embed full grids and palettes. Keep packs small if your coding tool has a limited context window.

## Gallery

Use the [manifest](agents/index.json) to discover all frame names. Each preview opens the transparent native PNG. Arrows indicate four walking directions. Numbered frames are animation steps. All Pastel Chibis have native frames for all four directions.

### Pastel Chibis

| Preview | Agent | Category | Size | Poses | Data |
|:--:|:--|:--|:--|:--|:--|
| [<img src="agents/gpt/preview.png" width="96" alt="GPT">](agents/gpt/1x.png) | **GPT** | pastel-chibi | 32×34 | Idle, work, sleep, walk ↓ ← → ↑ | [sprite.json](agents/gpt/sprite.json) |
| [<img src="agents/gemini/preview.png" width="96" alt="Gemini">](agents/gemini/1x.png) | **Gemini** | pastel-chibi | 32×34 | Idle, work, sleep, walk ↓ ← → ↑ | [sprite.json](agents/gemini/sprite.json) |
| [<img src="agents/glm/preview.png" width="96" alt="GLM">](agents/glm/1x.png) | **GLM** | pastel-chibi | 32×34 | Idle, work, sleep, walk ↓ ← → ↑ | [sprite.json](agents/glm/sprite.json) |
| [<img src="agents/deepseek/preview.png" width="96" alt="DeepSeek">](agents/deepseek/1x.png) | **DeepSeek** | pastel-chibi | 32×34 | Idle (tail wag), work, sleep, walk ↓ ← → ↑ | [sprite.json](agents/deepseek/sprite.json) |
| [<img src="agents/claude/preview.png" width="96" alt="Claude">](agents/claude/1x.png) | **Claude** | pastel-chibi | 32×34 | Idle, work, sleep, walk ↓ ← → ↑ | [sprite.json](agents/claude/sprite.json) |
| [<img src="agents/qwen/preview.png" width="96" alt="Qwen">](agents/qwen/1x.png) | **Qwen** | pastel-chibi | 32×34 | Idle, work, sleep, walk ↓ ← → ↑ | [sprite.json](agents/qwen/sprite.json) |
| [<img src="agents/grok/preview.png" width="96" alt="Grok">](agents/grok/1x.png) | **Grok** | pastel-chibi | 32×34 | Idle, work, sleep, walk ↓ ← → ↑ | [sprite.json](agents/grok/sprite.json) |
| [<img src="agents/meta/preview.png" width="96" alt="Meta">](agents/meta/1x.png) | **Meta** | pastel-chibi | 32×34 | Idle, work, sleep, walk ↓ ← → ↑ | [sprite.json](agents/meta/sprite.json) |
| [<img src="agents/kimi/preview.png" width="96" alt="Kimi">](agents/kimi/1x.png) | **Kimi** | pastel-chibi | 32×34 | Idle, work, sleep, walk ↓ ← → ↑ | [sprite.json](agents/kimi/sprite.json) |
| [<img src="agents/minimax/preview.png" width="96" alt="MiniMax">](agents/minimax/1x.png) | **MiniMax** | pastel-chibi | 32×34 | Idle, work, sleep, walk ↓ ← → ↑ | [sprite.json](agents/minimax/sprite.json) |

### Classic Mascots

| Preview | Agent | Category | Size | Poses | Data |
|:--:|:--|:--|:--|:--|:--|
| [<img src="agents/claude-classic/preview.png" width="48" alt="Claude Classic">](agents/claude-classic/1x.png) | **Claude Classic** | classic | 16×16 | Idle, work, sleep, walk ↓ ← → ↑ | [sprite.json](agents/claude-classic/sprite.json) |
| [<img src="agents/codex-classic/preview.png" width="48" alt="Codex Classic">](agents/codex-classic/1x.png) | **Codex Classic** | classic | 16×16 | Idle, work, sleep, walk ↓ ← → ↑ | [sprite.json](agents/codex-classic/sprite.json) |
| [<img src="agents/gemini-classic/preview.png" width="48" alt="Gemini Classic">](agents/gemini-classic/1x.png) | **Gemini Classic** | classic | 16×16 | Idle, work, sleep, walk ↓ ← → ↑ | [sprite.json](agents/gemini-classic/sprite.json) |
| [<img src="agents/opencode-classic/preview.png" width="48" alt="OpenCode Classic">](agents/opencode-classic/1x.png) | **OpenCode Classic** | classic | 16×16 | Idle, work, sleep, walk ↓ ← → ↑ | [sprite.json](agents/opencode-classic/sprite.json) |
| [<img src="agents/grok-classic/preview.png" width="48" alt="Grok Classic">](agents/grok-classic/1x.png) | **Grok Classic** | classic | 16×16 | Idle, work, sleep, walk ↓ ← → ↑ | [sprite.json](agents/grok-classic/sprite.json) |
| [<img src="agents/qwen-classic/preview.png" width="48" alt="Qwen Classic">](agents/qwen-classic/1x.png) | **Qwen Classic** | classic | 32×40 | Idle, work, sleep, walk ↓ ← → ↑ | [sprite.json](agents/qwen-classic/sprite.json) |
| [<img src="agents/qwen-classic-hoodie/preview.png" width="48" alt="Qwen Classic · Purple Hoodie">](agents/qwen-classic-hoodie/1x.png) | **Qwen Classic · Purple Hoodie** | classic | 32×40 | Idle, work, sleep, walk ↓ ← → ↑ | [sprite.json](agents/qwen-classic-hoodie/sprite.json) |
| [<img src="agents/qwen-classic-natural/preview.png" width="48" alt="Qwen Classic · Natural">](agents/qwen-classic-natural/1x.png) | **Qwen Classic · Natural** | classic | 32×40 | Idle, work, sleep, walk ↓ ← → ↑ | [sprite.json](agents/qwen-classic-natural/sprite.json) |
| [<img src="agents/qwen-classic-boss/preview.png" width="48" alt="Qwen Classic · Boss Suit">](agents/qwen-classic-boss/1x.png) | **Qwen Classic · Boss Suit** | classic | 32×40 | Idle, work, sleep, walk ↓ ← → ↑ | [sprite.json](agents/qwen-classic-boss/sprite.json) |
| [<img src="agents/qwen-classic-coder/preview.png" width="48" alt="Qwen Classic · Coder">](agents/qwen-classic-coder/1x.png) | **Qwen Classic · Coder** | classic | 32×40 | Idle, work, sleep, walk ↓ ← → ↑ | [sprite.json](agents/qwen-classic-coder/sprite.json) |
| [<img src="agents/qwen-classic-sailor/preview.png" width="48" alt="Qwen Classic · Sailor">](agents/qwen-classic-sailor/1x.png) | **Qwen Classic · Sailor** | classic | 32×40 | Idle, work, sleep, walk ↓ ← → ↑ | [sprite.json](agents/qwen-classic-sailor/sprite.json) |
| [<img src="agents/qwen-classic-yukata/preview.png" width="48" alt="Qwen Classic · Yukata">](agents/qwen-classic-yukata/1x.png) | **Qwen Classic · Yukata** | classic | 32×40 | Idle, work, sleep, walk ↓ ← → ↑ | [sprite.json](agents/qwen-classic-yukata/sprite.json) |
| [<img src="agents/qwen-classic-winter/preview.png" width="48" alt="Qwen Classic · Winter">](agents/qwen-classic-winter/1x.png) | **Qwen Classic · Winter** | classic | 32×40 | Idle, work, sleep, walk ↓ ← → ↑ | [sprite.json](agents/qwen-classic-winter/sprite.json) |

### Accessories

Sprout, Star Clip, Round Glasses, Kawaii Bow, Cat Ears, Mini Halo, Santa Hat, Witch Hat, the spinning Propeller Cap and Pants + Belt fit every sprite. The pants follow each body's own outline, legs and stride. Their pixels and the head anchors live in [accessories.json](agents/accessories.json).

## Add Your Agent (Contribute via PR)

Copy a matching `sprite.json` into `agents/<your-agent>/`, change its metadata, palette and frames, then run `bun run build:sprites`. Commit the generated previews, manifest and banners with your sprite. See the [contribution guide](CONTRIBUTING.md) for grid rules and a checklist.

## Credits

Qwen Classic and its seven outfit variants adapt the capybara from [tungsten-w/clawd-office](https://github.com/tungsten-w/clawd-office/blob/ada8592/internal/web/static/qwen.js) at commit `ada8592`. This is unofficial fan work. The Qwen mascot and logo belong to Alibaba Cloud.

The office emotes are redrawn from the agents of [tungsten-w/clawd-office](https://github.com/tungsten-w/clawd-office).

The Studio activities were inspired by [KebeliSamet0/clawd](https://github.com/KebeliSamet0/clawd) (MIT License). See [CREDITS.md](CREDITS.md) for attribution and license text.

## License

Qwen Classic artwork is distributed under [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/) with attribution, noncommercial use and share-alike terms. The rest of the library is [MIT](LICENSE) © 2026 Luniiya. Include the license when redistributing the library.
