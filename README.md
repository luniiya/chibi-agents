# <img src="web/public/logo.svg" width="48" alt=""> Chibi Agents

Pixel art for AI agents. Give yours a desk, a silly hat and something to do while the tests run.

**[Open Chibi Agents](https://chibi.luniiya.me)** · **[View on GitHub](https://github.com/luniiya/chibi-agents)** · [Play Mini-Office](https://chibi.luniiya.me/deepseek/play)

![The ten Pastel Chibis lined up under a sky of pixel stars](assets/showcase-pastel.png)

## The Studio

**23 sprites, 1143 animations, 10 accessories.** Pick a character. Change a color, try a hat and watch the animation update. **Share** saves the look and the move in a short link you can open on your phone.

<p>
  <img src="docs/screenshots/studio.png" width="75%" alt="DeepSeek in a propeller cap beside the desktop palette editor">
  <img src="docs/screenshots/phone.png" width="22%" alt="Trying a witch hat on Claude in the phone Studio">
</p>

## Five worlds in Mini-Office

[Walk into Cozy Office](https://chibi.luniiya.me/deepseek/play) with the arrow keys or WASD. On a phone, tap the floor or use the joystick. Press **E** by the desk to sit down.

![DeepSeek on the rug between the desk and the paint bucket in Cozy Office](docs/screenshots/office.png)

Tap the paint bucket to swap the office for Sunny Field, IKEA Showroom, Late-Night Café or Lo-Fi Rooftop. Your agent can take a picnic break, mix beats or figure out which way up the shelf goes.

![Pip at the IKEA Showroom with a half-built shelf](docs/screenshots/ikea.png)

## States and one-shot animations

**Working** is a state. Gemini keeps typing until you pick something else.

![Gemini working at a laptop with the States panel open](docs/screenshots/states.png)

**Table Slam** happens once. In Mini-Office your agent goes right back to what it was doing. Studio pauses and replays the slam so you can catch every frame.

![Claude slamming the table beside the one-shot animation picker](docs/screenshots/event.png)

All 23 sprites share 29 office emotes. Try [Delegating](https://chibi.luniiya.me/gemini/animations?p=0D) to bring in two tiny helpers.

## Wearables and pixel bubbles

All 10 wearables fit every sprite. Give Pip a spinning Propeller Cap, then open **Animations** and choose **Speech** or **Thought**. Your message follows you into Mini-Office and stays out of shared links.

![Pip wearing a propeller cap and saying Tests passed! beside the wearables picker](docs/screenshots/bubble.png)

## Classic Mascots and Pastel Chibis

[Classic Mascots](https://chibi.luniiya.me/classic) include Claude’s Pip, Codex, Gemini, OpenCode, Grok and the Qwen capybara in eight looks. Try Compacting to see them squeeze and pop back into shape.

![The Classic lineup and all seven extra Qwen outfits](assets/showcase-classic.png)

The [10 Pastel Chibis](https://chibi.luniiya.me/pastel) at the top of the page walk in all four directions, with full back views. See the [sprite manifest](agents/index.json) for frame names and [accessories](agents/accessories.json) for hat positions.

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
