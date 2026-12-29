# Rules for agents

Chibi Agents is a library of animations for AI agents. The website shows the library off, so the animations come first.

## Every character animation belongs to the library

- Add anything a character does (eating, assembling, sipping, sleeping, a new activity) as a clip in `web/src/activities.ts`. Props it holds or wears go in `web/src/handheld.ts` and are drawn into the clip's frames.
- A clip can target one character, a pack or the whole roster. Pack-specific clips like Compacting for Classics and signature moves like Pip’s Wizard, Gemini’s Butterfly and DeepSeek’s Tail Wag are welcome. Each clip must work with every accessory and custom colors on the sprites it targets. It then shows up in Studio, share links, ZIP exports and prompts.
- The Mini-Office only plays library clips. Its seats name one in `web/src/spots.ts`. Never draw a character's action, prop or effect only on the room canvas.
- Rooms in `web/src/worlds.ts` and `web/src/props.ts` hold scenery, such as furniture, lights and what stands on a table.
- Give a new clip a letter in `web/src/share.ts` and update the animation counts in `README.md`.

## Hats

A hat replaces headwear that is part of a sprite's own art, never stacks on it. List such headwear in `ownHats` in `web/src/accessories.ts`.

## Style

- Whole pixels only, with nearest-neighbor scaling. Keep `imageSmoothingEnabled` off.
- No em dashes in code, copy, docs or commit messages.
- No `Co-Authored-By` trailer in commits.

## Before you push

Run `bun run validate` and `bun run build`, then look at the change in a browser at desktop and phone sizes.
