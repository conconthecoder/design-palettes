import type { Palette, TokenLeaf } from "./palettes"

export type AboutItem = {
  id: string
  group: string
  label: string
  value: string
  role?: string
  swatch?: string
  radius?: string
  mark?: boolean
}

const TYPE_GROUPS = ["font", "fontWeight", "fontSize", "letterSpacing", "lineHeight"] as const

function isLeaf(value: unknown): value is TokenLeaf {
  return Boolean(value) && typeof value === "object" && "$value" in (value as object)
}

function leaves(group: unknown): { key: string; leaf: TokenLeaf }[] {
  if (!group || typeof group !== "object") return []
  return Object.entries(group as Record<string, unknown>)
    .filter((entry): entry is [string, TokenLeaf] => isLeaf(entry[1]))
    .map(([key, leaf]) => ({ key, leaf }))
}

function formatValue(value: unknown): string {
  if (Array.isArray(value)) return value.map((part) => String(part)).join(", ")
  if (typeof value === "string" || typeof value === "number") return String(value)
  return ""
}

function colorItems(tokens: Record<string, unknown>): AboutItem[] {
  return leaves(tokens.color).map(({ key, leaf }) => {
    const value = formatValue(leaf.$value)
    return {
      id: `color.${key}`,
      group: "Color",
      label: key,
      value,
      role: leaf.$description,
      swatch: value,
    }
  })
}

function typedItems(tokens: Record<string, unknown>, groupKey: string, group: string): AboutItem[] {
  return leaves(tokens[groupKey]).map(({ key, leaf }) => ({
    id: `${groupKey}.${key}`,
    group,
    label: key,
    value: formatValue(leaf.$value),
    role: leaf.$description,
    radius: groupKey === "radius" ? formatValue(leaf.$value) : undefined,
  }))
}

export function aboutItems(palette: Palette): AboutItem[] {
  const { tokens } = palette
  const type = TYPE_GROUPS.flatMap((groupKey) => typedItems(tokens, groupKey, "Type"))
  const space = leaves(tokens.space)
    .map(({ key, leaf }) => ({ key, leaf, order: Number(key) }))
    .sort((a, b) => a.order - b.order)
    .map(({ key, leaf }) => ({
      id: `space.${key}`,
      group: "Space",
      label: key,
      value: formatValue(leaf.$value),
      role: leaf.$description,
    }))
  const items: AboutItem[] = [
    ...type,
    ...space,
    ...colorItems(tokens),
    ...typedItems(tokens, "radius", "Radius"),
    ...typedItems(tokens, "borderWidth", "Lines"),
  ]
  items.push({
    id: "logo",
    group: "Logo",
    label: "Mark",
    value: palette.markSvg ? "mark.svg" : "No mark file",
    role: "The logo, used in the sample header.",
    mark: true,
  })
  return items
}

export const ABOUT_GROUPS = ["Type", "Space", "Color", "Radius", "Lines", "Logo"]
