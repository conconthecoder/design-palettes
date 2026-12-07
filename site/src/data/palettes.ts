export type TokenLeaf = {
  $type?: string
  $value?: unknown
  $description?: string
}

export type PaletteMeta = {
  title: string
  summary: string
  tags: string[]
  by: string
  byUrl: string
}

export type PaletteExample = {
  name: string
  url: string
  by: string
  byUrl: string
  imageUrl: string | null
}

export type Palette = {
  name: string
  meta: PaletteMeta
  tokens: Record<string, unknown>
  designMd: string
  css: string
  markSvg: string | null
  classPrefix: string
  kit: boolean
  previewUrl: string | null
  examples: PaletteExample[]
}

type ExampleRecord = {
  name?: string
  url?: string
  by?: string
  byUrl?: string
}

const tokenFiles = import.meta.glob("../../../palettes/*/tokens.json", {
  eager: true,
  import: "default",
}) as Record<string, Record<string, unknown>>

const designFiles = import.meta.glob("../../../palettes/*/DESIGN.md", {
  eager: true,
  query: "?raw",
  import: "default",
}) as Record<string, string>

const cssFiles = import.meta.glob("../../../palettes/*/*-design.css", {
  eager: true,
  query: "?raw",
  import: "default",
}) as Record<string, string>

const markFiles = import.meta.glob("../../../palettes/*/mark.svg", {
  eager: true,
  query: "?raw",
  import: "default",
}) as Record<string, string>

const metaFiles = import.meta.glob("../../../palettes/*/meta.json", {
  eager: true,
  import: "default",
}) as Record<string, Partial<PaletteMeta>>

const previewFiles = import.meta.glob("../../../palettes/*/preview.png", {
  eager: true,
  query: "?url",
  import: "default",
}) as Record<string, string>

const exampleFiles = import.meta.glob("../../../palettes/*/examples.json", {
  eager: true,
  import: "default",
}) as Record<string, ExampleRecord[]>

const exampleShots = import.meta.glob("../../../palettes/*/examples/*.png", {
  eager: true,
  query: "?url",
  import: "default",
}) as Record<string, string>

function paletteName(filePath: string): string | null {
  const match = filePath.match(/palettes\/([^/]+)\//)
  const name = match?.[1]
  if (!name || name.startsWith("_") || name.startsWith(".")) return null
  return name
}

function byName<T>(files: Record<string, T>, prefer?: (filePath: string, name: string) => boolean): Map<string, T> {
  const map = new Map<string, T>()
  for (const [filePath, value] of Object.entries(files)) {
    const name = paletteName(filePath)
    if (!name) continue
    if (!map.has(name) || prefer?.(filePath, name)) map.set(name, value)
  }
  return map
}

function classPrefixOf(name: string, css: string): string {
  if (css.includes(`.${name}-shell`)) return name
  const match = css.match(/\.([a-z0-9-]+)-shell\b/)
  return match?.[1] ?? name
}

function slug(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
}

function metaOf(name: string, raw: Partial<PaletteMeta> | undefined): PaletteMeta {
  const tags = Array.isArray(raw?.tags) ? raw.tags.filter((tag) => typeof tag === "string") : []
  return {
    title: raw?.title?.trim() || name,
    summary: raw?.summary?.trim() || "",
    tags,
    by: raw?.by?.trim() || "",
    byUrl: raw?.byUrl?.trim() || "",
  }
}

function examplesOf(name: string, records: ExampleRecord[] | undefined): PaletteExample[] {
  if (!records) return []
  return records.flatMap((record) => {
    if (!record.name || !record.url) return []
    const file = Object.entries(exampleShots).find(([path]) => {
      return paletteName(path) === name && path.endsWith(`/examples/${slug(record.name ?? "")}.png`)
    })
    return [
      {
        name: record.name,
        url: record.url,
        by: record.by?.trim() || "",
        byUrl: record.byUrl?.trim() || "",
        imageUrl: file?.[1] ?? null,
      },
    ]
  })
}

const designs = byName(designFiles)
const styles = byName(cssFiles, (filePath, name) => filePath.endsWith(`/${name}-design.css`))
const marks = byName(markFiles)
const metas = byName(metaFiles)
const previews = byName(previewFiles)
const examples = byName(exampleFiles)

export const palettes: Palette[] = Object.entries(tokenFiles)
  .map(([filePath, tokens]) => {
    const name = paletteName(filePath)
    if (!name) return null
    const css = styles.get(name) ?? ""
    const classPrefix = classPrefixOf(name, css)
    return {
      name,
      meta: metaOf(name, metas.get(name)),
      tokens,
      designMd: designs.get(name) ?? "",
      css,
      markSvg: marks.get(name) ?? null,
      classPrefix,
      kit: css.includes(`.${classPrefix}-shell`),
      previewUrl: previews.get(name) ?? null,
      examples: examplesOf(name, examples.get(name)),
    }
  })
  .filter((palette): palette is Palette => palette !== null)
  .sort((a, b) => a.name.localeCompare(b.name))

const ALIASES: Record<string, string> = { path: "si" }

export function canonicalName(name: string | undefined): string | undefined {
  if (!name) return undefined
  return ALIASES[name] ?? name
}

export function getPalette(name: string | undefined): Palette | undefined {
  const canonical = canonicalName(name)
  if (!canonical) return undefined
  return palettes.find((palette) => palette.name === canonical)
}
