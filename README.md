<p align="center">
  <img src="assets/logo-banner.svg" width="374" alt="chibi-agents">
</p>

---

<div align="center">
  <p><strong>Try every agent, animation, hat, and Mini-Office world live in your browser at <a href="https://chibi.luniiya.me">chibi.luniiya.me</a>.</strong></p>
  <p>Pixel art for AI agents. Give yours a desk, a silly hat and something to do while the tests run.</p>
  <p>
    <a href="https://chibi.luniiya.me/claude-classic/play">Play Mini-Office</a> ·
    <a href="CONTRIBUTING.md">Contribute</a>
  </p>
</div>

![The Classic AI agent mascot lineup: Claude Pip, Codex, Gemini, Grok, OpenCode and Qwen](assets/showcase-classic.png)

## Classic Mascots

**23 sprites, 1143 animations, 10 accessories.** [Classic Mascots](https://chibi.luniiya.me/classic) are the core pack: Claude's Pip, Codex, Gemini, OpenCode, Grok and the Qwen capybara in eight outfits. Every Classic sprite supports **Compacting** (squeeze and pop back into shape), full directional walks and custom colors.

## The Studio

Pick any agent. Change a color, try a hat and watch the animation update live. **Share** saves the look and the move in a short link you can open on your phone.

<p>
  <img src="docs/screenshots/studio.png" width="75%" alt="Agent customizer beside the desktop palette editor">
  <img src="docs/screenshots/phone.png" width="22%" alt="Trying a witch hat on Claude in the phone Studio">
</p>

## Five worlds in Mini-Office

[Walk into Cozy Office](https://chibi.luniiya.me/claude-classic/play) with the arrow keys or WASD. On a phone, tap the floor or use the joystick. Press **E** by the desk to sit down.

![Pip at the IKEA Showroom with a half-built shelf](docs/screenshots/ikea.png)

Tap the paint bucket to swap the office for Sunny Field, IKEA Showroom, Late-Night Café or Lo-Fi Rooftop. Your agent can take a picnic break, mix beats or figure out which way up the shelf goes.

![Agent on the rug between the desk and the paint bucket in Cozy Office](docs/screenshots/office.png)

## States and one-shot animations

**Working** is a state. Your agent keeps typing until you pick something else.

![Gemini working at a laptop with the States panel open](docs/screenshots/states.png)

**Table Slam** happens once. In Mini-Office your agent goes right back to what it was doing. Studio pauses and replays the slam so you can catch every frame.

![Claude slamming the table beside the one-shot animation picker](docs/screenshots/event.png)

All 23 sprites share 29 office emotes. Try [Delegating](https://chibi.luniiya.me/claude-classic/animations?p=0D) to bring in two tiny helpers.

## Wearables and pixel bubbles

Choose from 10 wearables. Pants + Belt is available on every sprite except Classic Gemini and Classic Grok. Give Pip a spinning Propeller Cap or Pants + Belt, then open **Animations → Bubble**. **Auto** shows each clip’s default message. Choose **Speech** or **Thought** to write your own, or **Off** to hide bubbles. Your message follows you into Mini-Office and stays out of shared links.

![Pip wearing a propeller cap and saying Tests passed! beside the wearables picker](docs/screenshots/bubble.png)

## Pastel Chibis

Also included as a bonus pack: [10 Pastel Chibis](https://chibi.luniiya.me/pastel) (GPT, Gemini, GLM, DeepSeek, Claude, Qwen, Grok, Meta, Kimi and MiniMax), walking in all four directions with full back views. See the [sprite manifest](agents/index.json) for frame names and [accessories](agents/accessories.json) for hat positions.

![The ten Pastel Chibis lined up under a sky of pixel stars](assets/showcase-pastel.png)

## Quick Start / Exports

1. [Open Studio](https://chibi.luniiya.me/deepseek/animations), pick a move and choose **Download ZIP**. For every move on that character, use **Download All Animations ZIP** under **Export**.
2. Load `sheet.png` and follow the frame order and timing in `animation.json`. For one-shots, `returnTo` points to the idle frame at the end of the strip.
3. For a coding agent, **Copy Prompt** puts the frames and palette on your clipboard. Keep packs small if context is tight.

Each ZIP includes license notices, `sprite.json` and PNGs at 1×, 4× and 8×. Wearables are drawn into the frames. Bubble text lives separately in `bubble.json` so you can change it with the included [Canvas renderer](web/src/bubble.ts) or [React component](web/src/Bubble.tsx).

**Download All (MIT)** in the gallery skips every Qwen Classic outfit.

## Run with Docker

```sh
git clone https://github.com/luniiya/chibi-agents.git
cd chibi-agents
docker compose up -d --build
```

Open [localhost:7271](http://localhost:7271). Set `PORT` to change the host port.

## From source

From the repository root with Bun installed, run

```sh
bun install
bun run dev
```

Visit [localhost:7271](http://localhost:7271). Run `bun run validate` for schema checks, tests and TypeScript. `bun run build` writes the static site to `web/dist/`.

## Contribute

Got a mascot, a pastel chibi, a wearable or an animation in mind? [Open a pull request](https://github.com/luniiya/chibi-agents/pulls). The [contribution guide](CONTRIBUTING.md) covers pixel grids, previews and how to check your work.

## Credits

Qwen Classic and its seven outfits adapt the [clawd-office capybara](https://github.com/tungsten-w/clawd-office/blob/ada8592/internal/web/static/qwen.js). This is unofficial fan work. The Qwen mascot and logo belong to Alibaba Cloud.

The office emotes were redrawn from clawd-office. The [credits](CREDITS.md) cover the inspiration for Studio activities and the original license notices.

## License

[MIT](LICENSE) © 2026 Luniiya, except for **Qwen Classic** and its outfits. That artwork uses [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/), which requires attribution, noncommercial use and sharing adaptations under the same license.
