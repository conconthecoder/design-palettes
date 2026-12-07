import { useEffect, useState } from "react"
import type { Palette } from "../data/palettes"
import { claudeHref, claudePrompt, designRawUrl, installCommand } from "../repo"
import { copyText } from "../copy"

type CopyOverlayProps = {
  palette: Palette
  onClose: () => void
}

export function CopyOverlay({ palette, onClose }: CopyOverlayProps) {
  const [topic, setTopic] = useState("")
  const [copied, setCopied] = useState<string | null>(null)
  const prompt = claudePrompt(palette.name, topic)
  const command = installCommand(palette.name)
  const designUrl = designRawUrl(palette.name)

  useEffect(() => {
    if (!copied) return
    const timer = window.setTimeout(() => setCopied(null), 1600)
    return () => window.clearTimeout(timer)
  }, [copied])

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") onClose()
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [onClose])

  async function copy(id: string, text: string) {
    if (await copyText(text)) setCopied(id)
  }

  return (
    <div className="overlay-root quiet-backdrop">
      <button className="overlay-backdrop" type="button" aria-label="Close" onClick={onClose} />
      <div className="overlay-card glass" role="dialog" aria-labelledby="copy-title">
        <div className="overlay-head">
          <h2 id="copy-title">Copy</h2>
          <button
            type="button"
            onPointerDown={(event) => event.stopPropagation()}
            onClick={(event) => {
              event.stopPropagation()
              onClose()
            }}
          >
            Close
          </button>
        </div>
        <ol className="steps">
          <li>
            <p>Type what your site is about.</p>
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
          </li>
          <li>
            <p>Copy the prompt, or open it in Claude.</p>
            <div className="row">
              <button type="button" onClick={() => copy("prompt", prompt)}>
                {copied === "prompt" ? "Copied" : "Copy prompt"}
              </button>
              <a href={claudeHref(prompt)} target="_blank" rel="noreferrer">
                Open in Claude
              </a>
            </div>
          </li>
          <li>
            <p>Paste it into the chat.</p>
          </li>
        </ol>
        <div className="row stack">
          <button type="button" onClick={() => copy("design", palette.designMd)}>
            {copied === "design" ? "Copied" : "Copy DESIGN.md"}
          </button>
          <button type="button" onClick={() => copy("install", command)}>
            {copied === "install" ? "Copied" : "Copy install command"}
          </button>
          <p className="install">{command}</p>
        </div>
      </div>
    </div>
  )
}
