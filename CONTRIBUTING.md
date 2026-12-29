# Add a sprite

Submit an AI agent you have permission to share under MIT. Keep the artwork limited to the character. For the pastel collection, use pastel colored-outline chibi pixel art.

## 1. Start from a working grid

Fork the project, clone your fork and create a branch. From the repository root, run

```sh
bun install
mkdir -p agents/my-agent
cp agents/claude-classic/sprite.json agents/my-agent/sprite.json
```

For a 32×34 grid, copy [GPT](agents/gpt/sprite.json) instead. Use a unique lowercase, hyphen-separated folder name and set `id` to match it.

## 2. Edit sprite.json

| Field | Rule |
|---|---|
| `name`, `family` | Display name and shared family key, such as `Claude Classic` and `claude`. |
| `category`, `size` | `classic` uses width 16 and height 16. `pastel-chibi` uses width 32 and height 34. |
| `author`, `license`, `tags` | Set your display name, keep `MIT` and include at least one search tag. |
| `palette` | Map one printable, non-space ASCII character per color to a six-digit hex value such as `"#7f66dd"`. The dot is reserved for transparent pixels. |
| `frames` | Each frame is an array of strings, one per row, top to bottom. Match the size exactly and define every ink in the palette. Include a nonempty `idle` for previews. |

Use lowercase names like `work`, `sleep` and `walk_down`. Group animation steps in order, for example `walk_left`, `walk_left2`, `walk_left3`. Add other directions when available. The [validator](scripts/schema.ts) checks the source data.

Sprites with the same `family` share one tile in the demo, so use an existing family to add a variant. Accessories are placed from the sprite's outline. For an exact fit, add head anchors under your sprite's `id` in [accessories.json](agents/accessories.json), measured on a 16px grid from the first row of the head.

## 3. Generate and review

```sh
bun run build:sprites
bun run validate
bun run build
bun run dev
```

New activities can suit one character, a pack or the whole roster. Check every accessory and custom colors on each sprite the activity targets. See the [animation guidelines](AGENTS.md).

Review your sprite at [http://localhost:7271](http://localhost:7271) on light and dark backgrounds. Check the edges, palette and animation. After editing JSON, rerun `bun run build:sprites` and reload the page.

## 4. Open a pull request

Commit the agent folder, updated `agents/index.json` and changed banners under `assets/`. The generated web copy is ignored. Include the new agent's name and a short description of the poses. To update the gallery, add a row in the matching README table.
