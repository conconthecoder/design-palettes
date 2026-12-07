export type TokenLeaf = {
  $type?: string
  $value?: unknown
  $description?: string
}

export type Palette = {
  name: string
  description: string
  tokens: Record<string, unknown>
  designMd: string
  css: string
  markSvg: string | null
  kit: boolean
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

function paletteName(filePath: string): string | null {
  const match = filePath.match(/palettes\/([^/]+)\//)
  const name = match?.[1]
  if (!name || name.startsWith("_") || name.startsWith(".")) return null
  return name
}

function byName<T>(files: Record<string, T>): Map<string, T> {
  const map = new Map<string, T>()
  for (const [filePath, value] of Object.entries(files)) {
    const name = paletteName(filePath)
    if (!name) continue
    const preferred = filePath.endsWith(`/${name}-design.css`)
    if (!map.has(name) || preferred) map.set(name, value)
  }
  return map
}

const designs = byName(designFiles)
const styles = byName(cssFiles)
const marks = byName(markFiles)

function descriptionOf(tokens: Record<string, unknown>, name: string): string {
  const raw = tokens.$description
  if (typeof raw === "string" && raw.trim()) {
    const sentence = raw.split(/(?<=\.)\s/)[0]?.trim()
    return sentence || raw.trim()
  }
  return name
}

export const palettes: Palette[] = Object.entries(tokenFiles)
  .map(([filePath, tokens]) => {
    const name = paletteName(filePath)
    if (!name) return null
    const css = styles.get(name) ?? ""
    return {
      name,
      description: descriptionOf(tokens, name),
      tokens,
      designMd: designs.get(name) ?? "",
      css,
      markSvg: marks.get(name) ?? null,
      kit: css.includes(`.${name}-shell`),
    }
  })
  .filter((palette): palette is Palette => palette !== null)
  .sort((a, b) => a.name.localeCompare(b.name))

export function getPalette(name: string | undefined): Palette | undefined {
  if (!name) return undefined
  return palettes.find((palette) => palette.name === name)
}
