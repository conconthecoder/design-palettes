import { useEffect, useState } from "react"
import type { PaletteExample } from "../data/palettes"

type ExamplesModalProps = {
  examples: PaletteExample[]
  onClose: () => void
}

export function ExamplesModal({ examples, onClose }: ExamplesModalProps) {
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") onClose()
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [onClose])

  return (
    <div className="overlay-root">
      <button className="overlay-backdrop" type="button" aria-label="Close" onClick={onClose} />
      <div className="overlay-card examples-card" role="dialog" aria-labelledby="examples-title">
        <div className="overlay-head">
          <div className="examples-brand">
            <img className="avatar" src="/connor.png" alt="" width={36} height={36} />
            <h2 id="examples-title">Examples</h2>
          </div>
          <button type="button" onClick={onClose}>
            Close
          </button>
        </div>
        {examples.length === 0 ? (
          <p className="quiet">No examples yet.</p>
        ) : (
          <ul className="example-list">
            {examples.map((example) => (
              <li key={example.url}>
                <ExamplePreview example={example} />
                <h3>
                  <a href={example.url} target="_blank" rel="noreferrer">
                    {example.name}
                  </a>
                </h3>
                <a className="example-url" href={example.url} target="_blank" rel="noreferrer">
                  {example.url}
                </a>
                {example.by ? (
                  <p className="credit">
                    by{" "}
                    {example.byUrl ? (
                      <a href={example.byUrl} target="_blank" rel="noreferrer">
                        {example.by}
                      </a>
                    ) : (
                      example.by
                    )}
                  </p>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}

function ExamplePreview({ example }: { example: PaletteExample }) {
  const [live, setLive] = useState(false)

  return (
    <div className="example-shot">
      {example.imageUrl ? <img src={example.imageUrl} alt="" /> : null}
      <iframe
        title=""
        src={example.url}
        tabIndex={-1}
        style={{ opacity: live ? 1 : 0 }}
        onError={() => setLive(false)}
        onLoad={(event) => {
          try {
            const href = event.currentTarget.contentWindow?.location.href ?? ""
            setLive(Boolean(href) && href !== "about:blank")
          } catch {
            setLive(true)
          }
        }}
      />
    </div>
  )
}
