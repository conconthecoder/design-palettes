import { useEffect, useMemo, useState } from "react"
import { Link, useParams } from "react-router-dom"
import { SampleFrame } from "../components/SampleFrame"
import { Sidebar } from "../components/Sidebar"
import { getPalette } from "../data/palettes"
import { GITHUB_REPO } from "../repo"
import { sampleSrcDoc } from "../sample/document"

const AVATAR_KEY = "design-palettes.avatar.v1"

export function PalettePage() {
  const { name } = useParams()
  const palette = getPalette(name)
  const [menuOpen, setMenuOpen] = useState(false)
  const [selected, setSelected] = useState<{ id: string; label: string } | null>(null)
  const [matchCount, setMatchCount] = useState<number | null>(null)
  const [showAvatar, setShowAvatar] = useState(() => localStorage.getItem(AVATAR_KEY) !== "0")
  const srcDoc = useMemo(() => (palette ? sampleSrcDoc(palette) : ""), [palette])

  useEffect(() => {
    document.title = palette ? `${palette.name} · Design palettes` : "Design palettes"
  }, [palette])

  useEffect(() => {
    setSelected(null)
    setMatchCount(null)
    setMenuOpen(false)
  }, [name])

  function toggleAvatar() {
    setShowAvatar((current) => {
      const next = !current
      localStorage.setItem(AVATAR_KEY, next ? "1" : "0")
      return next
    })
  }

  function onSelect(id: string, label: string) {
    setMatchCount(null)
    setSelected((current) => (current?.id === id ? null : { id, label }))
  }

  if (!palette) {
    return (
      <main className="missing">
        <h1>No palette named {name}.</h1>
        <p>
          <Link className="home-link" to="/palettes">
            Browse palettes
          </Link>
        </p>
      </main>
    )
  }

  return (
    <div className="stage-page">
      <header className="topbar">
        <Link to="/">Home</Link>
        <Link to="/palettes">Browse</Link>
        <a href={GITHUB_REPO} target="_blank" rel="noreferrer">
          GitHub
        </a>
        <button
          className="text-btn details-toggle"
          type="button"
          aria-expanded={menuOpen}
          aria-controls="palette-sidebar"
          onClick={() => setMenuOpen((open) => !open)}
        >
          {menuOpen ? "Close" : "Details"}
        </button>
        <span className="spacer" />
        {showAvatar ? <img className="avatar" src="/connor.png" alt="Connor" width={32} height={32} /> : null}
        <button className="text-btn" type="button" aria-pressed={showAvatar} onClick={toggleAvatar}>
          {showAvatar ? "Hide portrait" : "Show portrait"}
        </button>
      </header>
      <div className="workspace">
        <Sidebar
          palette={palette}
          open={menuOpen}
          selectedId={selected?.id ?? null}
          matchCount={matchCount}
          onSelect={onSelect}
        />
        <div className="stage">
          <SampleFrame
            className="sample-frame"
            title={`${palette.name} sample`}
            srcDoc={srcDoc}
            highlightId={selected?.id ?? null}
            highlightLabel={selected?.label ?? ""}
            onHighlightResult={(id, count) => {
              if (id === (selected?.id ?? null)) setMatchCount(count)
            }}
          />
        </div>
      </div>
    </div>
  )
}
