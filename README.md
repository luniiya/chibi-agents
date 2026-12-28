# Chibi Agents

**18 AI agents in pastel colored-outline chibi pixel art.** Pick a sprite, change its palette, and export transparent PNGs or a self-contained prompt for your coding agent.

[Run the demo](#run-the-demo) · [Pastel Chibis](#pastel-chibis) · [Classic Mascots](#classic-mascots) · [Contribute a sprite](CONTRIBUTING.md) · [MIT](LICENSE)

![GPT, Gemini, GLM, DeepSeek, Claude, Qwen, Grok, Meta, Kimi and MiniMax](assets/showcase-pastel.png)
![Claude, Codex, Gemini, OpenCode, Copilot, Blob, Grok and Qwen Classic](assets/showcase-classic.png)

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

- Click a card to inspect frames at 1×, 2×, 4× or 8×. Switch backgrounds, play an animation, or pick a swatch to edit its color. Edits last until reset or reload.
- Check several cards for a pack, or leave all unchecked to export the entire library. The ZIP contains the MIT license and a folder per agent with all frames in `sprite.json` and the current frame at 1×, 4× and 8×.
- Use the eye button to preview **Copy Codebase Prompt**. The prompt embeds the full grids and palettes, starting pose, zoom and rendering instructions. Choose a smaller pack if your coding tool has a limited context window.

## Gallery

Use the [manifest](agents/index.json) to discover all frame names. Each preview opens the transparent native PNG. Arrows indicate four walking directions. Numbered frames are animation steps.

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
| [<img src="agents/claude-classic/preview.png" width="48" alt="Claude Classic">](agents/claude-classic/1x.png) | **Claude Classic** | classic | 16×16 | Idle, work, sleep, walk | [sprite.json](agents/claude-classic/sprite.json) |
| [<img src="agents/codex-classic/preview.png" width="48" alt="Codex Classic">](agents/codex-classic/1x.png) | **Codex Classic** | classic | 16×16 | Idle, work, sleep, walk ↓ ← → ↑ | [sprite.json](agents/codex-classic/sprite.json) |
| [<img src="agents/gemini-classic/preview.png" width="48" alt="Gemini Classic">](agents/gemini-classic/1x.png) | **Gemini Classic** | classic | 16×16 | Idle, work, sleep, walk | [sprite.json](agents/gemini-classic/sprite.json) |
| [<img src="agents/opencode-classic/preview.png" width="48" alt="OpenCode Classic">](agents/opencode-classic/1x.png) | **OpenCode Classic** | classic | 16×16 | Idle, work, sleep, walk ↓ ← → ↑ | [sprite.json](agents/opencode-classic/sprite.json) |
| [<img src="agents/copilot-classic/preview.png" width="48" alt="Copilot Classic">](agents/copilot-classic/1x.png) | **Copilot Classic** | classic | 16×16 | Idle, work, sleep, walk | [sprite.json](agents/copilot-classic/sprite.json) |
| [<img src="agents/blob-classic/preview.png" width="48" alt="Blob Classic">](agents/blob-classic/1x.png) | **Blob Classic** | classic | 16×16 | Idle, work, sleep, walk | [sprite.json](agents/blob-classic/sprite.json) |
| [<img src="agents/grok-classic/preview.png" width="48" alt="Grok Classic">](agents/grok-classic/1x.png) | **Grok Classic** | classic | 16×16 | Idle, work, sleep, walk | [sprite.json](agents/grok-classic/sprite.json) |
| [<img src="agents/qwen-classic/preview.png" width="48" alt="Qwen Classic">](agents/qwen-classic/1x.png) | **Qwen Classic** | classic | 16×16 | Idle, work, sleep, walk | [sprite.json](agents/qwen-classic/sprite.json) |

## Add Your Agent (Contribute via PR)

Copy a matching `sprite.json` into `agents/<your-agent>/`, change its metadata, palette and frames, then run `bun run build:sprites`. Commit the generated previews, manifest and banners with your sprite. See the [contribution guide](CONTRIBUTING.md) for grid rules and a checklist.

## License

[MIT](LICENSE) © 2026 Luniiya. Include the license when redistributing the library.
