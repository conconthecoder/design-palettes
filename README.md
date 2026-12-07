# Design palettes

Reusable design profiles for new builds. Install one into a project and Cursor, T3 Code, and Claude Code pick up the same look.

A palette is a folder in `palettes/`. Its `DESIGN.md` is the whole spec: every token is written out, and the top has a prompt you can paste into an agent. The CSS, tokens, and Tailwind preset travel with it. The spec is complete without those files.

## Palettes

- **si** — pure black, white as the only emphasis, `#c8b99a` only for in-progress, square corners, 1px lines, Geist, ellipse-and-arrow logo. [Files](palettes/si/). `path` is an alias: `sh -s path` installs si.

## Install

From the project you want to style:

```bash
curl -fsSL https://raw.githubusercontent.com/conconthecoder/design-palettes/main/install.sh | sh -s si
```

An unknown name exits with an error and prints the palette list:

```text
Unknown palette: nope

Available palettes:
  si
```

The installer writes:

- `design/DESIGN.md`
- `design/<palette>-design.css`
- `design/tokens.json`
- `design/tailwind.preset.js`
- `design/example.html` and `design/mark.svg`, when the palette includes them
- `.cursor/rules/design-profile.mdc`
- a block appended to `AGENTS.md` and `CLAUDE.md`

Text already in `AGENTS.md` or `CLAUDE.md` stays. The new block is wrapped in `<!-- <palette>-design:start -->` and `<!-- <palette>-design:end -->`. A later run finds that block and leaves it when it matches. Files that differ stay as they are until you pass `--force`.

```bash
sh install.sh si --dest ../other-app
node install.mjs si --dest ../other-app
curl -fsSL https://raw.githubusercontent.com/conconthecoder/design-palettes/main/install.mjs | node --input-type=module - si
```

Then import the stylesheet once:

```html
<link rel="stylesheet" href="design/si-design.css" />
```

Tailwind v3 can add `presets: [require("./design/tailwind.preset.js")]`. The stylesheet still has to load.

## Add a palette

Create `palettes/<name>/`. `<name>` is lowercase letters, numbers, and hyphens.

```text
palettes/<name>/
  DESIGN.md
  <name>-design.css
  tokens.json
  tailwind.preset.js
  meta.json
  preview.png
  examples.json         # optional real sites
  examples/<slug>.png   # screenshot for each example
  README.md
  .cursor/rules/design-profile.mdc
  snippets/AGENTS.md
  snippets/CLAUDE.md
  example.html          # optional specimen
  mark.svg              # optional logo
```

`meta.json` is what the showcase card reads:

```json
{
  "title": "si",
  "summary": "one quiet sentence",
  "tags": ["one", "two", "three"],
  "by": "conconthecoder",
  "byUrl": "https://github.com/conconthecoder"
}
```

`DESIGN.md` has to stand on its own. Write every color, size, and state in the file, and open with a fenced prompt an agent can paste into a chat. `palettes/si/DESIGN.md` is the model.

`snippets/AGENTS.md` and `snippets/CLAUDE.md` are the block that gets appended. The first line is `<!-- <name>-design:start -->` and the last line is `<!-- <name>-design:end -->`. Point agents at `design/DESIGN.md` after install, and at `palettes/<name>/DESIGN.md` in this repo.

Add `<name>` on its own line in `palettes.txt`. A downloaded installer reads that file when the name is wrong.

Check it from a checkout:

```bash
sh install.sh <name> --dest /tmp/palette-test
```

The showcase reads `palettes/*/tokens.json` and `meta.json`. A new folder becomes a card on the next build. `preview.png` is the card image.

## Showcase

The site in `site/` is a white index of the templates. A template page is the sample, full bleed. Connor’s portrait sits in the top-left corner and opens Go home, Copy, Details, and Examples.

```bash
cd site
npm install
npm run dev
```

Open http://localhost:5173. `/` and `/palettes/si` load on refresh. `/palettes` goes home. `/palettes/path` redirects to `/palettes/si`.

Regenerate the card screenshot after the sample changes:

```bash
cd site
npm run build
npm run capture
```

That writes `palettes/<name>/preview.png` and a screenshot for each URL in `examples.json`.

### Add an example

Examples are real sites, not mock pages. Append one object to `palettes/<name>/examples.json`:

```json
{ "name": "Path", "url": "https://path-sage.vercel.app", "by": "conconthecoder", "byUrl": "https://github.com/conconthecoder" }
```

Then run `npm run capture` from `site/`. It saves `palettes/<name>/examples/<slug>.png` (Path becomes `path.png`). The popup shows that shot, and a live frame when the site allows embedding. The name and URL open the site in a new tab.

### Deploy

Import this repository on Vercel and leave the root directory as the repository root. The root `vercel.json` builds `site/`, publishes `site/dist`, and rewrites every path to `index.html` so client routes survive a refresh.

To point the Vercel project at the site folder instead, set the root directory to `site`. `site/vercel.json` has the same rewrite, and Vercel will detect Vite from `site/package.json`.
