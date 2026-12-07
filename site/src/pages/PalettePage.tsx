import { useEffect, useMemo, useRef, useState } from "react"
import { Link, useParams } from "react-router-dom"
import { AboutPanel } from "../components/AboutPanel"
import { CopyOverlay } from "../components/CopyOverlay"
import { Credit } from "../components/Credit"
import { ExamplesModal } from "../components/ExamplesModal"
import { SampleFrame, type HighlightBox, type SampleFrameHandle } from "../components/SampleFrame"
import { getPalette } from "../data/palettes"
import { AVATAR_KEY, SITE_TITLE } from "../site"
import { sampleSrcDoc } from "../sample/document"

type Panel = "copy" | "about" | "examples" | null

export function PalettePage() {
  const { name } = useParams()
  const palette = getPalette(name)
  const frameRef = useRef<SampleFrameHandle>(null)
  const [menuOpen, setMenuOpen] = useState(false)
  const [pinned, setPinned] = useState(false)
  const [panel, setPanel] = useState<Panel>(null)
  const [pinnedToken, setPinnedToken] = useState<{ id: string; label: string } | null>(null)
  const [hoveredToken, setHoveredToken] = useState<{ id: string; label: string } | null>(null)
  const [matchCount, setMatchCount] = useState<number | null>(null)
  const [box, setBox] = useState<HighlightBox | null>(null)
  const [showAvatar, setShowAvatar] = useState(() => {
    try {
      return localStorage.getItem(AVATAR_KEY) !== "0"
    } catch {
      return true
    }
  })
  const leaveTimer = useRef(0)
  const srcDoc = useMemo(() => (palette ? sampleSrcDoc(palette) : ""), [palette])
  const active = hoveredToken ?? pinnedToken

  useEffect(() => {
    document.title = SITE_TITLE
  }, [])

  useEffect(() => {
    setMenuOpen(false)
    setPinned(false)
    setPanel(null)
    setPinnedToken(null)
    setHoveredToken(null)
    setBox(null)
  }, [name])

  function openMenu() {
    window.clearTimeout(leaveTimer.current)
    setMenuOpen(true)
  }

  function scheduleClose() {
    if (pinned) return
    window.clearTimeout(leaveTimer.current)
    leaveTimer.current = window.setTimeout(() => setMenuOpen(false), 220)
  }

  function toggleAvatar() {
    setShowAvatar((current) => {
      const next = !current
      try {
        localStorage.setItem(AVATAR_KEY, next ? "1" : "0")
      } catch {
        // Private mode can block storage. The toggle still applies for this visit.
      }
      return next
    })
  }

  function openPanel(next: Panel) {
    setPanel(next)
    setMenuOpen(false)
    setPinned(false)
    if (next !== "about") {
      setPinnedToken(null)
      setHoveredToken(null)
      setBox(null)
    }
  }

  if (!palette) {
    return (
      <main className="home">
        <h1>No template named {name}.</h1>
        <Link className="see-more" to="/">
          <span aria-hidden="true">→</span> home
        </Link>
      </main>
    )
  }

  return (
    <div className="template">
      <SampleFrame
        ref={frameRef}
        className="sample-frame"
        title={`${palette.meta.title} sample`}
        srcDoc={srcDoc}
        highlightId={panel === "about" ? (active?.id ?? null) : null}
        highlightLabel={active?.label ?? ""}
        onHighlightResult={(id, count, rect) => {
          if (id !== (active?.id ?? null)) return
          setMatchCount(count)
          setBox(rect)
        }}
      />

      <div
        className="face-anchor"
        onMouseEnter={openMenu}
        onMouseLeave={scheduleClose}
      >
        {showAvatar ? (
          <button
            className="face"
            type="button"
            aria-expanded={menuOpen}
            aria-controls="face-menu"
            onClick={() => {
              setPinned((value) => !value)
              setMenuOpen(true)
            }}
          >
            <img src="/connor.png" alt="Connor" width={56} height={56} />
          </button>
        ) : (
          <button className="menu-fallback" type="button" onClick={openMenu}>
            Menu
          </button>
        )}
      </div>

      <aside
        id="face-menu"
        className={menuOpen ? "slide open" : "slide"}
        onMouseEnter={openMenu}
        onMouseLeave={scheduleClose}
      >
        <nav>
          <Link to="/" onClick={() => setMenuOpen(false)}>
            Go home
          </Link>
          <button type="button" onClick={() => openPanel("copy")}>
            Copy
          </button>
          <button type="button" onClick={() => openPanel("about")}>
            About
          </button>
          <button type="button" onClick={() => openPanel("examples")}>
            Examples
          </button>
        </nav>
        <div className="slide-foot">
          <button type="button" aria-pressed={showAvatar} onClick={toggleAvatar}>
            {showAvatar ? "Hide portrait" : "Show portrait"}
          </button>
          <Credit by={palette.meta.by} byUrl={palette.meta.byUrl} />
        </div>
      </aside>

      {panel === "copy" ? <CopyOverlay palette={palette} onClose={() => setPanel(null)} /> : null}
      {panel === "about" ? (
        <AboutPanel
          palette={palette}
          frameRef={frameRef}
          selectedId={active?.id ?? null}
          matchCount={matchCount}
          box={box}
          onHover={(id, label) => {
            setMatchCount(null)
            setHoveredToken(id ? { id, label } : null)
          }}
          onSelect={(id, label) => {
            setMatchCount(null)
            setPinnedToken((current) => (current?.id === id ? null : { id, label }))
            setHoveredToken(null)
          }}
          onClose={() => {
            setPanel(null)
            setPinnedToken(null)
            setHoveredToken(null)
            setBox(null)
          }}
        />
      ) : null}
      {panel === "examples" ? (
        <ExamplesModal examples={palette.examples} onClose={() => setPanel(null)} />
      ) : null}
    </div>
  )
}
