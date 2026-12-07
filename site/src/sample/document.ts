import { aboutItems } from "../data/about"
import type { Palette, TokenLeaf } from "../data/palettes"

function esc(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
}

function styleText(css: string): string {
  return css.replaceAll("</", "<\\/")
}

function leafValue(tokens: Record<string, unknown>, group: string, key: string): string | null {
  const bucket = tokens[group]
  if (!bucket || typeof bucket !== "object") return null
  const leaf = (bucket as Record<string, unknown>)[key] as TokenLeaf | undefined
  if (!leaf || leaf.$value === undefined || leaf.$value === null) return null
  if (Array.isArray(leaf.$value)) return leaf.$value.map((part) => String(part)).join(", ")
  return String(leaf.$value)
}

function color(tokens: Record<string, unknown>, keys: string[], fallback: string): string {
  for (const key of keys) {
    const value = leafValue(tokens, "color", key)
    if (value) return value
  }
  return fallback
}

const HIGHLIGHT_CSS = `
[data-hit="on"] {
  outline: 2px solid #ffffff !important;
  outline-offset: 4px !important;
  box-shadow: 0 0 0 1px #000000 !important;
}
.showcase-label {
  position: fixed;
  z-index: 200;
  margin: 0;
  padding: 0.2rem 0.45rem;
  background: #ffffff;
  color: #000000;
  font: 500 12px/1.2 ui-sans-serif, system-ui, sans-serif;
  letter-spacing: 0;
  pointer-events: none;
}
`

const HIGHLIGHT_SCRIPT = `
<script>
(() => {
  const label = document.createElement("p");
  label.className = "showcase-label";
  label.hidden = true;
  document.body.append(label);
  let current = null;
  let currentId = null;
  let reserveBottom = 0;
  let placedFor = null;
  const safe = /^[A-Za-z0-9.]+$/;
  function rectOf(el) {
    const rect = el.getBoundingClientRect();
    return { top: rect.top, left: rect.left, width: rect.width, height: rect.height };
  }
  function usable(el) {
    const rect = el.getBoundingClientRect();
    if (rect.width < 2 || rect.height < 2) return false;
    const style = getComputedStyle(el);
    if (style.display === "none" || style.visibility === "hidden" || Number(style.opacity) === 0) return false;
    return true;
  }
  function area(el) {
    const rect = el.getBoundingClientRect();
    return rect.width * rect.height;
  }
  function pick(nodes) {
    const all = [...nodes].filter(usable);
    const real = all.filter((el) => !el.closest("[data-specimens]"));
    const pool = real.length ? real : all;
    if (!pool.length) return null;
    const modest = pool.filter((el) => {
      const rect = el.getBoundingClientRect();
      return rect.width <= window.innerWidth * 0.92 && rect.height <= window.innerHeight * 0.72;
    });
    const set = (modest.length ? modest : pool).slice().sort((a, b) => area(a) - area(b));
    const band = window.innerHeight - reserveBottom;
    const visible = set.filter((el) => {
      const rect = el.getBoundingClientRect();
      return rect.bottom > 0 && rect.top < band && rect.right > 0 && rect.left < window.innerWidth;
    });
    return (visible.length ? visible : set)[0];
  }
  function emit(id, el) {
    const rect = el ? rectOf(el) : null;
    const ok = rect && rect.width >= 2 && rect.height >= 2;
    parent.postMessage({
      type: "palette-highlight-result",
      id: id,
      count: ok ? 1 : 0,
      rect: ok ? rect : null
    }, "*");
  }
  function clearHits() {
    document.querySelectorAll("[data-hit]").forEach((el) => el.removeAttribute("data-hit"));
    label.hidden = true;
    current = null;
    currentId = null;
  }
  function placeLabel(el) {
    const rect = el.getBoundingClientRect();
    label.style.top = Math.max(8, rect.top - 28) + "px";
    label.style.left = Math.max(8, Math.min(rect.left, window.innerWidth - 180)) + "px";
  }
  function inBand(el) {
    const rect = el.getBoundingClientRect();
    const limit = window.innerHeight - reserveBottom;
    return rect.top >= 8 && rect.bottom <= limit - 8 && rect.height <= limit - 16;
  }
  function scrollIntoBand(el) {
    if (inBand(el)) return;
    const rect = el.getBoundingClientRect();
    const limit = Math.max(120, window.innerHeight - reserveBottom);
    const available = Math.max(80, limit - 24);
    const next = window.scrollY + rect.top - Math.max(16, (available - Math.min(rect.height, available)) / 2);
    window.scrollTo({ top: Math.max(0, next), behavior: "auto" });
  }
  function publish() {
    if (!current) return;
    placeLabel(current);
    emit(currentId, current);
  }
  window.addEventListener("message", (event) => {
    const data = event.data;
    if (!data || data.type !== "palette-highlight") return;
    reserveBottom = Number(data.reserveBottom) || 0;
    if (!data.id || !safe.test(data.id)) {
      clearHits();
      placedFor = null;
      emit(data && data.id, null);
      return;
    }
    if (currentId !== data.id) {
      clearHits();
      const nodes = document.querySelectorAll('[data-token~="' + data.id + '"]');
      current = pick(nodes);
      currentId = data.id;
      placedFor = null;
    } else if (!current || !current.isConnected) {
      current = pick(document.querySelectorAll('[data-token~="' + data.id + '"]'));
      placedFor = null;
    }
    if (!current) {
      emit(data.id, null);
      return;
    }
    document.querySelectorAll("[data-hit]").forEach((el) => el.removeAttribute("data-hit"));
    current.setAttribute("data-hit", "on");
    label.textContent = data.label || data.id;
    label.hidden = false;
    if (placedFor !== data.id) {
      scrollIntoBand(current);
      placedFor = data.id;
    }
    requestAnimationFrame(publish);
  });
  window.addEventListener("scroll", () => publish(), true);
  window.addEventListener("resize", () => {
    placedFor = null;
    if (current) scrollIntoBand(current);
    publish();
  });
  window.addEventListener("keydown", (event) => {
    if (event.key === "Escape") parent.postMessage({ type: "palette-escape" }, "*");
  });
})();
</script>
`

function markHtml(palette: Palette, className: string): string {
  if (!palette.markSvg) return ""
  return palette.markSvg.replace(
    "<svg",
    `<svg class="${esc(className)}" data-token="logo" aria-hidden="true"`,
  )
}

function kitBody(palette: Palette): string {
  const p = palette.classPrefix
  const title = palette.meta.title
  const mark = markHtml(palette, `${p}-mark`)
  return `
    <a class="${p}-skip" href="#content">Skip to content</a>
    <div class="${p}-shell" id="content">
      <header class="${p}-header" data-token="space.6 space.14">
        <a class="${p}-brand" href="#content" data-token="color.foreground color.white fontSize.body fontWeight.medium letterSpacing.tight space.2 logo">
          ${mark}
          ${esc(title)}
        </a>
        <nav class="${p}-header-actions" aria-label="Sample" data-token="space.5">
          <button class="${p}-btn ${p}-btn-text" type="button" data-token="color.quiet fontSize.body fontWeight.regular radius.none borderWidth.line">Export</button>
          <button class="${p}-btn ${p}-btn-text" type="button" data-token="color.quiet fontSize.body radius.none">Import</button>
        </nav>
      </header>
      <main class="${p}-stack">
        <section data-token="space.20">
          <p class="${p}-kicker" data-token="color.faint fontSize.label space.8">Now</p>
          <h1 class="${p}-title" data-token="color.foreground fontSize.title fontWeight.medium letterSpacing.tighter space.8">Call the clinic</h1>
          <p class="${p}-lede" data-token="color.muted fontSize.body lineHeight.relaxed space.3">The referral expires in March. The steps are how you get there.</p>
        </section>
        <section>
          <article class="${p}-card" data-token="color.background radius.none">
            <h2 class="${p}-card-title" data-token="fontSize.card fontWeight.medium letterSpacing.tighter color.foreground">Call the clinic</h2>
            <p style="margin-top: 0.25rem"><span class="${p}-tag" data-token="color.faint fontSize.tag">Mine</span></p>
            <p class="${p}-card-why" data-token="color.muted fontSize.body lineHeight.relaxed">The referral expires in March.</p>
            <div class="${p}-progress" data-token="space.5">
              <div class="${p}-progress-track" role="progressbar" aria-valuemin="0" aria-valuemax="3" aria-valuenow="1" aria-label="1 of 3 steps" data-token="color.borderSoft borderWidth.strong">
                <div class="${p}-progress-fill" style="width: 33%" data-token="color.white color.primary borderWidth.strong"></div>
              </div>
              <p class="${p}-progress-label" data-token="color.muted fontSize.label">1/3</p>
            </div>
            <p class="${p}-card-next" data-token="fontSize.body lineHeight.snug">
              <span class="${p}-dim" data-token="color.muted">Next</span>
              <span data-token="color.foreground">Find the number</span>
            </p>
            <p class="${p}-card-meta ${p}-num" data-token="color.muted fontSize.label space.16">Mar 12 · 14 weeks</p>
          </article>
        </section>
        <section>
          <p class="${p}-section-label" data-token="color.muted fontSize.label">Next</p>
          <p class="${p}-hero" data-token="fontSize.hero fontWeight.medium letterSpacing.tighter lineHeight.tight color.foreground">Find the number</p>
          <ol class="${p}-steps">
            <li class="${p}-row">
              <span></span>
              <button class="${p}-check" type="button" data-tone="active" aria-label="In progress: Find the number">
                <span class="${p}-check-mark" data-token="color.progress radius.check borderWidth.line"><span class="${p}-check-dot" data-token="color.progress radius.check"></span></span>
              </button>
              <p class="${p}-row-title" data-current="true" data-token="color.foreground fontSize.step fontWeight.medium">Find the number</p>
              <span></span>
            </li>
            <li class="${p}-row">
              <span></span>
              <button class="${p}-check" type="button" data-tone="idle" aria-label="Not started: Book a morning">
                <span class="${p}-check-mark" data-token="color.checkIdle radius.check borderWidth.line"></span>
              </button>
              <p class="${p}-row-title" data-token="color.step fontSize.step fontWeight.regular">Book a morning</p>
              <span></span>
            </li>
            <li class="${p}-row">
              <span></span>
              <button class="${p}-check" type="button" data-tone="done" aria-label="Done: Ask for the referral">
                <span class="${p}-check-mark" data-token="color.white radius.check">
                  <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true">
                    <path d="M1.6 5.2 L3.9 7.4 L8.4 2.6" fill="none" stroke="#000" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"></path>
                  </svg>
                </span>
              </button>
              <p class="${p}-row-title" data-done="true" data-token="color.done color.strike fontSize.step">Ask for the referral</p>
              <span></span>
            </li>
          </ol>
        </section>
        <section>
          <form class="${p}-form" onsubmit="return false" data-token="space.8">
            <div class="${p}-field" data-token="space.2">
              <label class="${p}-field-label" for="goal" data-token="color.muted fontSize.label">Goal</label>
              <input class="${p}-input ${p}-input-title" id="goal" type="text" value="Call the clinic" data-token="color.foreground color.input fontSize.sub radius.none borderWidth.line" />
            </div>
            <div class="${p}-field">
              <label class="${p}-field-label" for="why" data-token="color.muted fontSize.label">Why <span class="${p}-field-hint" data-token="color.placeholder fontSize.label">optional</span></label>
              <input class="${p}-input" id="why" type="text" placeholder="Why this matters" data-token="color.placeholder color.input fontSize.step radius.none borderWidth.line" />
            </div>
            <div class="${p}-actions" data-token="space.8">
              <button class="${p}-btn ${p}-btn-solid" type="button" data-token="color.white color.primary color.primaryForeground color.black fontWeight.medium fontSize.body radius.none">Add goal</button>
              <button class="${p}-btn ${p}-btn-text" type="button" data-token="color.quiet radius.none">Cancel</button>
            </div>
          </form>
        </section>
        <section>
          <div class="${p}-panel" data-token="color.background color.dialogRing radius.none borderWidth.line space.6">
            <div class="${p}-panel-copy">
              <h2 class="${p}-dialog-title" data-token="fontSize.dialog fontWeight.medium letterSpacing.tight color.foreground">Delete this goal</h2>
              <p class="${p}-dialog-body" data-token="color.muted fontSize.body lineHeight.relaxed">“Call the clinic” and its steps will be removed from this browser.</p>
            </div>
            <div class="${p}-dialog-actions" data-token="color.borderSoft space.2 space.4 space.6">
              <button class="${p}-btn ${p}-btn-line" type="button" data-token="color.quiet color.input radius.none borderWidth.line">Cancel</button>
              <button class="${p}-btn ${p}-btn-solid" type="button" data-token="color.white color.primary color.black radius.none">Delete</button>
            </div>
          </div>
        </section>
        <nav class="${p}-nav" aria-label="Sections" data-token="fontSize.nav color.muted space.2 space.6 space.20">
          <a href="#content" aria-current="page" data-token="color.white color.foreground">Now</a>
          <a href="#content" data-token="color.muted">Map</a>
          <a href="#content">Activity</a>
        </nav>
      </main>
    </div>
  `
}

function genericBody(palette: Palette): string {
  const tokens = palette.tokens
  const background = color(tokens, ["background", "black"], "#000000")
  const foreground = color(tokens, ["foreground", "white"], "#ffffff")
  const muted = color(tokens, ["muted", "faint"], "#9a9a9a")
  const accent = color(tokens, ["progress", "primary", "white"], foreground)
  const line = color(tokens, ["input", "border", "borderSoft"], "rgba(255,255,255,0.2)")
  const font = leafValue(tokens, "font", "sans") ?? "ui-sans-serif, system-ui, sans-serif"
  const radius = leafValue(tokens, "radius", "none") ?? "0px"
  const titleSize = leafValue(tokens, "fontSize", "title") ?? "1.75rem"
  const bodySize = leafValue(tokens, "fontSize", "body") ?? "0.9375rem"
  const weight = leafValue(tokens, "fontWeight", "medium") ?? "500"
  const title = palette.meta.title
  const mark = markHtml(palette, "sample-mark")
  return `
    <style>
      body.sample {
        margin: 0;
        min-height: 100vh;
        background: ${background};
        color: ${foreground};
        font-family: ${font};
        font-size: ${bodySize};
        line-height: 1.5;
      }
      .sample-wrap { width: min(100%, 40rem); margin: 0 auto; padding: 4rem 1.5rem 5rem; }
      .sample-header, .sample-actions, .sample-row { display: flex; align-items: center; gap: 1rem; }
      .sample-header { justify-content: space-between; margin-bottom: 3rem; }
      .sample-brand { display: inline-flex; align-items: center; gap: 0.5rem; font-weight: ${weight}; }
      .sample-mark { width: 26px; height: 26px; }
      .sample-hero { font-size: ${titleSize}; font-weight: ${weight}; letter-spacing: -0.03em; margin: 0; }
      .sample-muted { color: ${muted}; }
      .sample-card { margin-top: 2.5rem; }
      .sample-rule { height: 1px; background: ${line}; border: 0; margin: 1rem 0; }
      .sample-fill { height: 2px; width: 33%; background: ${foreground}; }
      .sample-dot {
        width: 18px; height: 18px; box-sizing: border-box;
        border: 1px solid ${accent}; border-radius: 999px;
        display: grid; place-items: center;
      }
      .sample-dot i { width: 6px; height: 6px; border-radius: 999px; background: ${accent}; }
      .sample-input, .sample-btn {
        font: inherit; color: ${foreground}; background: transparent;
        border: 0; border-bottom: 1px solid ${line}; border-radius: ${radius};
        min-height: 2.75rem;
      }
      .sample-input { width: 100%; }
      .sample-btn-solid {
        background: ${foreground}; color: ${background}; border: 0; padding: 0 1rem; border-radius: ${radius};
      }
      .sample-label { display: block; color: ${muted}; font-size: 0.8125rem; margin-top: 1.5rem; }
    </style>
    <div class="sample-wrap" data-token="color.background color.foreground font.sans fontSize.body">
      <header class="sample-header">
        <div class="sample-brand" data-token="fontWeight.medium logo">${mark}${esc(title)}</div>
        <nav class="sample-actions" aria-label="Sample">
          <button class="sample-btn" type="button" data-token="radius.none borderWidth.line color.quiet">Export</button>
        </nav>
      </header>
      <h1 class="sample-hero" data-token="fontSize.title fontWeight.medium color.foreground">A quiet page</h1>
      <p class="sample-muted" data-token="color.muted fontSize.body">One column. The steps are how you get there.</p>
      <article class="sample-card" data-token="radius.none color.background">
        <h2 data-token="fontSize.card fontWeight.medium">Call the clinic</h2>
        <p class="sample-muted" data-token="color.muted">The referral expires in March.</p>
        <div class="sample-rule" data-token="color.border color.input borderWidth.line"><div class="sample-fill" data-token="color.white color.primary borderWidth.strong"></div></div>
        <div class="sample-row">
          <span class="sample-dot" data-token="color.progress radius.check"><i data-token="color.progress"></i></span>
          <span data-token="fontSize.step">Find the number</span>
        </div>
      </article>
      <form onsubmit="return false">
        <label class="sample-label" for="goal" data-token="fontSize.label color.muted">Goal</label>
        <input class="sample-input" id="goal" value="Call the clinic" data-token="color.input radius.none borderWidth.line fontSize.step" />
        <div class="sample-actions" style="margin-top: 1.5rem">
          <button class="sample-btn sample-btn-solid" type="button" data-token="color.white color.primary color.black radius.none fontWeight.medium">Add goal</button>
        </div>
      </form>
    </div>
  `
}

function presentTokens(html: string): Set<string> {
  const found = new Set<string>()
  for (const match of html.matchAll(/data-token="([^"]*)"/g)) {
    for (const id of match[1].split(/\s+/)) {
      if (id) found.add(id)
    }
  }
  return found
}

function specimenSection(palette: Palette, html: string): string {
  const present = presentTokens(html)
  const missing = aboutItems(palette).filter((item) => !present.has(item.id))
  if (missing.length === 0) return ""
  const p = palette.classPrefix
  const rows = missing
    .map((item) => {
      const id = esc(item.id)
      const label = esc(item.label)
      const value = esc(item.value)
      if (item.swatch) {
        return `<p class="${p}-specimen" data-token="${id}"><i style="background:${esc(item.swatch)}"></i><span>${label}</span></p>`
      }
      if (item.id.startsWith("fontSize.")) {
        return `<p class="${p}-specimen" data-token="${id}"><span style="font-size:${value}">${label}</span></p>`
      }
      if (item.id.startsWith("space.")) {
        return `<p class="${p}-specimen" data-token="${id}"><i style="width:${value}"></i><span>${label}</span></p>`
      }
      if (item.id.startsWith("radius.")) {
        return `<p class="${p}-specimen" data-token="${id}"><i style="border-radius:${value}"></i><span>${label}</span></p>`
      }
      if (item.id.startsWith("letterSpacing.")) {
        return `<p class="${p}-specimen" data-token="${id}"><span style="letter-spacing:${value}">Letter spacing</span></p>`
      }
      if (item.id.startsWith("lineHeight.")) {
        return `<p class="${p}-specimen" data-token="${id}"><span style="line-height:${value};display:inline-block;max-width:12rem">Line height for body copy sits like this.</span></p>`
      }
      if (item.id.startsWith("font.")) {
        return `<p class="${p}-specimen" data-token="${id}"><span style="font-family:${value}">Geist</span></p>`
      }
      return `<p class="${p}-specimen" data-token="${id}"><span>${label} ${value}</span></p>`
    })
    .join("")
  return `<section class="${p}-specimens" data-specimens="true" aria-label="Specimens"><p class="${p}-section-label">Specimens</p><div class="${p}-specimen-grid">${rows}</div></section>`
}

function specimenCss(prefix: string): string {
  return `
.${prefix}-specimens { margin-top: 3rem; }
.${prefix}-specimen-grid { display: flex; flex-wrap: wrap; gap: 0.8rem 1.25rem; align-items: center; }
.${prefix}-specimen {
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  margin: 0;
  min-height: 1.75rem;
  color: inherit;
}
.${prefix}-specimen i {
  display: block;
  width: 1.25rem;
  height: 1.25rem;
  border: 1px solid rgba(255, 255, 255, 0.75);
  box-sizing: border-box;
  flex: none;
}
`
}

export function sampleSrcDoc(palette: Palette, innerHtml?: string): string {
  const bodyClass = innerHtml || palette.kit ? "" : "sample"
  const raw = innerHtml ?? (palette.kit ? kitBody(palette) : genericBody(palette))
  const body = `${raw}${specimenSection(palette, raw)}`
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${esc(palette.meta.title)} sample</title>
    <style>
${styleText(palette.css)}
${specimenCss(palette.classPrefix)}
${HIGHLIGHT_CSS}
    </style>
  </head>
  <body class="${bodyClass}">
    ${body}
    ${HIGHLIGHT_SCRIPT}
  </body>
</html>`
}
