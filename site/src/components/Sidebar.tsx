import { useEffect, useState } from "react"
import { ABOUT_GROUPS, aboutItems, type AboutItem } from "../data/about"
import type { Palette } from "../data/palettes"
import { claudeHref, claudePrompt, designRawUrl, installCommand } from "../repo"
import { copyText } from "../copy"

type SidebarProps = {
  palette: Palette
  open: boolean
  selectedId: string | null
  matchCount: number | null
  onSelect: (id: string, label: string) => void
}

export function Sidebar({ palette, open, selectedId, matchCount, onSelect }: SidebarProps) {
  const [copyOpen, setCopyOpen] = useState(false)
  const [topic, setTopic] = useState("")
  const [copied, setCopied] = useState<string | null>(null)
  const items = aboutItems(palette)
  const prompt = claudePrompt(palette.name, topic)
  const command = installCommand(palette.name)
  const designUrl = designRawUrl(palette.name)

  useEffect(() => {
    if (!copied) return
    const timer = window.setTimeout(() => setCopied(null), 1600)
    return () => window.clearTimeout(timer)
  }, [copied])

  async function copy(id: string, text: string) {
    const ok = await copyText(text)
    if (ok) setCopied(id)
  }

  return (
    <aside id="palette-sidebar" className={open ? "sidebar open" : "sidebar"}>
      <section>
        <button
          className="disclosure"
          type="button"
          aria-expanded={copyOpen}
          onClick={() => setCopyOpen((value) => !value)}
        >
          Copy
          <span>{copyOpen ? "Hide" : "Show"}</span>
        </button>
        {copyOpen ? (
          <div className="copy-block">
            <p className="prompt">
              Create a website about{" "}
              <input
                aria-label="Website subject"
                value={topic}
                placeholder="___"
                onChange={(event) => setTopic(event.target.value)}
              />{" "}
              using the design palette at <span className="url">{designUrl}</span>
            </p>
            <div className="copy-actions">
              <button className="copy-btn" type="button" onClick={() => copy("prompt", prompt)}>
                {copied === "prompt" ? "Copied" : "Copy prompt"}
              </button>
              <a className="open-link" href={claudeHref(prompt)} target="_blank" rel="noreferrer">
                Open in Claude
              </a>
              <button className="copy-btn" type="button" onClick={() => copy("design", palette.designMd)}>
                {copied === "design" ? "Copied" : "Copy DESIGN.md"}
              </button>
              <p className="install">{command}</p>
              <button className="copy-btn" type="button" onClick={() => copy("install", command)}>
                {copied === "install" ? "Copied" : "Copy install command"}
              </button>
            </div>
          </div>
        ) : null}
      </section>
      <section className="about" aria-label="About">
        <h2 className="disclosure">About</h2>
        {selectedId && matchCount === 0 ? (
          <p className="note">Nothing in the sample uses this.</p>
        ) : null}
        {ABOUT_GROUPS.map((group) => {
          const groupItems = items.filter((item) => item.group === group)
          if (groupItems.length === 0) return null
          return (
            <div key={group}>
              <h3 className="group-label">{group}</h3>
              {groupItems.map((item) => (
                <AboutRow
                  key={item.id}
                  item={item}
                  palette={palette}
                  pressed={selectedId === item.id}
                  onSelect={onSelect}
                />
              ))}
            </div>
          )
        })}
      </section>
    </aside>
  )
}

function AboutRow({
  item,
  palette,
  pressed,
  onSelect,
}: {
  item: AboutItem
  palette: Palette
  pressed: boolean
  onSelect: (id: string, label: string) => void
}) {
  const label = `${item.label} ${item.value}`
  return (
    <button
      className="about-item"
      type="button"
      aria-pressed={pressed}
      onClick={() => onSelect(item.id, label)}
    >
      {item.swatch ? (
        <span className="swatch" style={{ background: item.swatch }} aria-hidden="true" />
      ) : item.radius ? (
        <span className="radius-swatch" style={{ borderRadius: item.radius }} aria-hidden="true" />
      ) : item.mark && palette.markSvg ? (
        <img className="mark-swatch" alt="" src={svgDataUri(palette.markSvg)} />
      ) : (
        <span aria-hidden="true" />
      )}
      <strong>{item.label}</strong>
      <em>{item.value}</em>
      {item.role ? <small>{item.role}</small> : null}
    </button>
  )
}

function svgDataUri(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
}
