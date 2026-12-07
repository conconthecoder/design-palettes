#!/usr/bin/env node
// Node entry for the design palette installer. Same arguments as install.sh.
//
//   node install.mjs path --dest ../other-app
//   curl -fsSL https://raw.githubusercontent.com/conconthecoder/design-palettes/main/install.mjs | node --input-type=module - path
//
// A checkout runs the install.sh beside this file. A piped copy downloads that script, then runs it.

import { spawnSync } from "node:child_process"
import { existsSync, mkdtempSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import path from "node:path"
import { fileURLToPath } from "node:url"

const args = process.argv.slice(2)

function scriptDir() {
  try {
    const url = import.meta.url
    if (!url || !url.startsWith("file:")) return null
    return path.dirname(fileURLToPath(url))
  } catch {
    return null
  }
}

function run(shPath) {
  const result = spawnSync("sh", [shPath, ...args], { stdio: "inherit" })
  process.exit(result.status === null ? 1 : result.status)
}

function argValue(name) {
  const eq = args.find((arg) => arg.startsWith(`--${name}=`))
  if (eq) return eq.slice(name.length + 3)
  const index = args.indexOf(`--${name}`)
  if (index !== -1 && args[index + 1] && !args[index + 1].startsWith("--")) return args[index + 1]
  return null
}

const dir = scriptDir()
const sibling = dir ? path.join(dir, "install.sh") : null
if (sibling && existsSync(sibling)) run(sibling)

const ref = argValue("ref") || process.env.DESIGN_PALETTES_REF || "main"
const base = (
  argValue("base") ||
  process.env.DESIGN_PALETTES_BASE ||
  `https://raw.githubusercontent.com/conconthecoder/design-palettes/${ref}`
).replace(/\/$/, "")
const url = `${base}/install.sh`
const response = await fetch(url)
if (!response.ok) {
  console.error(`Could not download ${url} (${response.status})`)
  process.exit(1)
}
const temp = mkdtempSync(path.join(tmpdir(), "design-palettes-"))
const shPath = path.join(temp, "install.sh")
writeFileSync(shPath, await response.text(), { mode: 0o755 })
const result = spawnSync("sh", [shPath, ...args], { stdio: "inherit" })
rmSync(temp, { recursive: true, force: true })
process.exit(result.status === null ? 1 : result.status)
