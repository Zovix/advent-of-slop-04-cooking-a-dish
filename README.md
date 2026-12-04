# Christmas cookies — Day 4, Advent of AI Slop

[Live page](https://zovix.github.io/advent-of-slop-04-cooking-a-dish/) · [Day 4 on the calendar](https://advent-of-slop.quesma.com/day/4/)

An interactive cookie kitchen for "Cooking a dish". Pick a cutter — star, tree, gingerbread man, heart, bell or
snowball — stamp cookies into the dough, pipe icing with six colours and four tools (dots, zigzag, sprinkles,
faces), then bake: watch the browning meter, pull the tray out in the golden zone, and get rated on the plate.
Everything is drawn on one Canvas 2D surface: no libraries, no assets, no server.

## Sources

Nothing is loaded. Every cookie shape is a handful of paths; the outline trick is worth writing down: each shape is
drawn twice, first stroked thick in the crust colour and then filled in the dough colour, so overlapping limbs and
tiers (a gingerbread man's arms, a tree's three triangles) union into one silhouette with a piped-looking edge —
no outline maths anywhere. Decorations store positions in units of the cookie radius, so the same cookie renders
at any size.

- [Day 4 of Advent of AI Slop](https://advent-of-slop.quesma.com/day/4/) for the brief, and the
  [template](https://github.com/QuesmaOrg/advent-of-slop-template) this sits on.
- Tooling used to check the page, not shipped: system Chromium with
  [`puppeteer-core`](https://github.com/puppeteer/puppeteer) (Apache-2.0) in [`scripts/`](scripts) —
  `shoot.mjs` drives a full batch through all five phases and screenshots each one, `preview.mjs` renders the
  1200×630 `preview.png`.

## How it was made

One session of the coding agent **pi**, with **Qwen3.8-Flash-Next NVIDIA-NVFP4** doing the editing — about
57 assistant turns, roughly **2.5M tokens** (mostly cache reads, ~40k output).

The loop was again build → drive in headless Chromium → screenshot → look → fix. That caught what reading the code
could not: TypeScript 7 not preserving a null-narrowing into closures, a letterbox offset in the test harness that
made every synthetic click land 32px off, and two result lines drawn on top of each other on the Serve screen.
The `?debug` query parameter exposes the game state on `window` so the driver can assert on phases and cookie
positions after every click.

## Running it

```sh
pnpm install
pnpm dev      # http://localhost:5173/
pnpm build    # typecheck + build to dist/
```

Pushing to `main` publishes to GitHub Pages with the workflow in [`.github/workflows/pages.yml`](.github/workflows/pages.yml).
Details for agents: [AGENTS.md](AGENTS.md).