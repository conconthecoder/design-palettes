import { spawn } from "node:child_process"
import { chromium } from "playwright-core"

const port = 4175
const base = `http://127.0.0.1:${port}`

function waitForServer() {
  return new Promise((resolve, reject) => {
    const started = Date.now()
    const timer = setInterval(async () => {
      try {
        const response = await fetch(`${base}/palettes/si`)
        if (response.ok) {
          clearInterval(timer)
          resolve()
        }
      } catch {
        if (Date.now() - started > 20000) {
          clearInterval(timer)
          reject(new Error("preview did not start"))
        }
      }
    }, 200)
  })
}

async function measure(page) {
  return page.evaluate(() => {
    const iframe = document.querySelector("iframe.sample-frame")
    const frameRect = iframe?.getBoundingClientRect()
    const hit = iframe?.contentDocument?.querySelector("[data-hit='on']")
    const hitRect = hit?.getBoundingClientRect()
    const line = document.querySelector("#about-arrow line")
    const visibility = line?.getAttribute("visibility") ?? "missing"
    const x2 = Number(line?.getAttribute("x2"))
    const y2 = Number(line?.getAttribute("y2"))
    if (!frameRect || !hitRect) {
      return { ok: false, reason: "no target", visibility, x2, y2 }
    }
    const targetX = frameRect.left + hitRect.left + hitRect.width / 2
    const targetY = frameRect.top + hitRect.top + Math.min(hitRect.height / 2, 28)
    const distance = Math.hypot(x2 - targetX, y2 - targetY)
    return {
      ok:
        hitRect.width >= 2 &&
        hitRect.height >= 2 &&
        visibility === "visible" &&
        Number.isFinite(x2) &&
        Number.isFinite(y2) &&
        !(x2 === 0 && y2 === 0) &&
        distance < 56,
      reason: `box ${Math.round(hitRect.width)}x${Math.round(hitRect.height)} arrow ${visibility} dist ${Math.round(distance)}`,
      visibility,
      x2,
      y2,
    }
  })
}

async function settle(page) {
  let last = null
  for (let attempt = 0; attempt < 25; attempt += 1) {
    last = await measure(page)
    if (last.ok) return last
    await page.waitForTimeout(80)
  }
  return last
}

async function openDetails(page) {
  await page.goto(`${base}/palettes/si`, { waitUntil: "networkidle" })
  await page.locator(".face").click()
  await page.getByRole("button", { name: "Details" }).click()
  await page.locator(".about-panel").waitFor()
}

async function checkItems(page, label) {
  const items = page.locator(".about-item")
  const count = await items.count()
  if (count < 10) throw new Error(`${label}: expected details items, found ${count}`)
  const failures = []
  for (let index = 0; index < count; index += 1) {
    const item = items.nth(index)
    const name = (await item.innerText()).replace(/\s+/g, " ").trim().slice(0, 60)
    await item.scrollIntoViewIfNeeded()
    await item.hover()
    let result = await settle(page)
    if (!result?.ok) {
      await item.click()
      result = await settle(page)
    } else {
      await item.click()
      const pinned = await settle(page)
      if (!pinned?.ok) result = pinned
    }
    if (!result?.ok) failures.push(`${name}: ${result?.reason ?? "missing"}`)
  }
  if (failures.length) {
    throw new Error(`${label} failed ${failures.length}/${count}\n${failures.slice(0, 12).join("\n")}`)
  }
  console.log(`${label}: ${count} details items highlight a visible target`)
}

async function checkClose(page) {
  await page.getByRole("dialog", { name: "Details" }).getByRole("button", { name: "Close" }).click()
  await page.locator(".about-panel").waitFor({ state: "detached" })
  let leftover = 1
  for (let attempt = 0; attempt < 20; attempt += 1) {
    leftover = await page.evaluate(
      () => document.querySelector("iframe.sample-frame")?.contentDocument?.querySelectorAll("[data-hit='on']").length ?? 0,
    )
    if (leftover === 0) break
    await page.waitForTimeout(50)
  }
  if (leftover !== 0) throw new Error(`close left ${leftover} highlights`)
  if (await page.locator("#about-arrow").count()) throw new Error("arrow stayed after close")

  await page.locator(".face").click()
  await page.getByRole("button", { name: "Details" }).click()
  await page.locator(".about-panel").waitFor()
  await page.keyboard.press("Escape")
  await page.locator(".about-panel").waitFor({ state: "detached" })

  await page.locator(".face").click()
  await page.getByRole("button", { name: "Copy" }).click()
  await page.getByRole("dialog", { name: "Copy" }).waitFor()
  await page.getByRole("dialog", { name: "Copy" }).getByRole("button", { name: "Close" }).click()
  await page.getByRole("dialog", { name: "Copy" }).waitFor({ state: "detached" })
  console.log("close and escape clear details and copy")
}

const preview = spawn(
  "npx",
  ["vite", "preview", "--host", "127.0.0.1", "--port", String(port), "--strictPort"],
  { cwd: new URL("..", import.meta.url), stdio: "ignore" },
)
let browser
try {
  await waitForServer()
  browser = await chromium.launch({
    executablePath: "/usr/bin/google-chrome",
    args: ["--no-sandbox", "--disable-gpu"],
  })
  for (const viewport of [
    { width: 1280, height: 800, label: "desktop" },
    { width: 390, height: 844, label: "mobile" },
  ]) {
    const page = await browser.newPage({ viewport })
    await openDetails(page)
    await checkItems(page, viewport.label)
    await checkClose(page)
    await page.close()
  }
  console.log("details check passed")
} finally {
  await browser?.close()
  preview.kill("SIGTERM")
}
