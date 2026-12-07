import { spawn } from "node:child_process"
import { mkdirSync, readdirSync, readFileSync, statSync } from "node:fs"
import { dirname, resolve } from "node:path"
import { fileURLToPath } from "node:url"

const siteRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..")
const repoRoot = resolve(siteRoot, "..")
const palettesRoot = resolve(repoRoot, "palettes")
const port = 4173

function sleep(ms) {
  return new Promise((done) => setTimeout(done, ms))
}

function slug(value) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")
}

async function waitFor(url) {
  for (let attempt = 0; attempt < 40; attempt += 1) {
    try {
      const response = await fetch(url)
      if (response.ok) return
    } catch {
      // preview is still starting
    }
    await sleep(250)
  }
  throw new Error(`Timed out waiting for ${url}`)
}

function chromeShot(url, file) {
  mkdirSync(dirname(file), { recursive: true })
  return new Promise((done, reject) => {
    const chrome = spawn(
      "timeout",
      [
        "25",
        "google-chrome",
        "--headless=new",
        "--no-sandbox",
        "--disable-gpu",
        "--window-size=1280,800",
        `--screenshot=${file}`,
        "--virtual-time-budget=8000",
        "--hide-scrollbars",
        url,
      ],
      { stdio: "inherit" },
    )
    chrome.on("exit", (code) => {
      if (code === 0 || code === 124) done()
      else reject(new Error(`chrome exited ${code} for ${url}`))
    })
  })
}

const names = readdirSync(palettesRoot).filter((name) => {
  if (name.startsWith("_") || name.startsWith(".")) return false
  return statSync(resolve(palettesRoot, name)).isDirectory()
})

const preview = spawn(
  "npm",
  ["run", "preview", "--", "--host", "127.0.0.1", "--port", String(port), "--strictPort"],
  { cwd: siteRoot, stdio: "inherit" },
)

try {
  await waitFor(`http://127.0.0.1:${port}/`)
  for (const name of names) {
    await chromeShot(
      `http://127.0.0.1:${port}/raw/${name}`,
      resolve(palettesRoot, name, "preview.png"),
    )
    const examplesPath = resolve(palettesRoot, name, "examples.json")
    let examples = []
    try {
      examples = JSON.parse(readFileSync(examplesPath, "utf8"))
    } catch {
      examples = []
    }
    for (const example of examples) {
      if (!example.url || !example.name) continue
      await chromeShot(
        example.url,
        resolve(palettesRoot, name, "examples", `${slug(example.name)}.png`),
      )
    }
  }
} finally {
  preview.kill("SIGTERM")
}
