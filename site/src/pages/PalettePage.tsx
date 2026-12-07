import { useEffect, useMemo, useRef, useState } from "react"
import { Link, useParams } from "react-router-dom"
import { AboutPanel } from "../components/AboutPanel"
import { CopyOverlay } from "../components/CopyOverlay"
import { Credit } from "../components/Credit"
import { ExamplesModal } from "../components/ExamplesModal"
import { SampleFrame, type HighlightBox, type SampleFrameHandle } from "../components/SampleFrame"
import { getPalette } from "../data/palettes"
import { SITE_TITLE } from "../site"
import { sampleSrcDoc } from "../sample/document"

type Panel = "copy" | "details" | "examples" | null

const MENU = [
  { id: "home", label: "Go home", hint: "back to all templates" },
  { id: "copy", label: "Copy", hint: "how to add it to your ai-generated websites simply" },
  { id: "details", label: "Details", hint: "each of the style choices" },
  { id: "examples", label: "Examples", hint: "see it in action" },
] as const

export function PalettePage() {
  const { name } = useParams()
  const palette = getPalette(name)
  const frameRef = useRef<SampleFrameHandle>(null)
  const [menuOpen, setMenuOpen] = useState(false)
  const [panel, setPanel] = useState<Panel>(null)
  const [pinnedToken, setPinnedToken] = useState<{ id: string; label: string } | null>(null)
  const [hoveredToken, setHoveredToken] = useState<{ id: string; label: string } | null>(null)
  const [matchCount, setMatchCount] = useState<number | null>(null)
  const [box, setBox] = useState<HighlightBox | null>(null)
  const [narrow, setNarrow] = useState(false)
  const [reserve, setReserve] = useState(0)
  const srcDoc = useMemo(() => (palette ? sampleSrcDoc(palette) : ""), [palette])
  const active = hoveredToken ?? pinnedToken

  function closePanel() {
    setPanel(null)
    setPinnedToken(null)
    setHoveredToken(null)
    setBox(null)
    frameRef.current?.element?.contentWindow?.postMessage(
      { type: "palette-highlight", id: null, label: "", reserveBottom: 0 },
      "*",
    )
  }

  useEffect(() => {
    document.title = SITE_TITLE
  }, [])

  useEffect(() => {
    setMenuOpen(false)
    setPanel(null)
    setPinnedToken(null)
    setHoveredToken(null)
    setBox(null)
  }, [name])

  useEffect(() => {
    const query = window.matchMedia("(max-width: 720px)")
    const apply = () => {
      const isNarrow = query.matches
      setNarrow(isNarrow)
      setReserve(isNarrow ? Math.round(window.innerHeight * 0.58) : 0)
    }
    apply()
    query.addEventListener("change", apply)
    window.addEventListener("resize", apply)
    return () => {
      query.removeEventListener("change", apply)
      window.removeEventListener("resize", apply)
    }
  }, [])

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key !== "Escape") return
      if (panel) {
        closePanel()
        return
      }
      setMenuOpen(false)
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [panel])

  function openPanel(next: Exclude<Panel, null>) {
    setPanel(next)
    setMenuOpen(false)
    if (next !== "details") {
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
        highlightId={panel === "details" ? (active?.id ?? null) : null}
        highlightLabel={active?.label ?? ""}
        highlightReserve={panel === "details" ? reserve : 0}
        onEscape={() => {
          if (panel) closePanel()
          else setMenuOpen(false)
        }}
        onHighlightResult={(id, count, rect) => {
          if (id !== (active?.id ?? null)) return
          setMatchCount(count)
          setBox(rect && rect.width >= 2 && rect.height >= 2 ? rect : null)
        }}
      />

      <div className="face-anchor">
        <button
          className="face"
          type="button"
          aria-expanded={menuOpen}
          aria-controls="face-menu"
          onClick={() => setMenuOpen((open) => !open)}
        >
          <img src="/connor.png" alt="Connor" width={56} height={56} />
        </button>
        {menuOpen ? (
          <>
            <button className="menu-blur" type="button" aria-label="Close menu" onClick={() => setMenuOpen(false)} />
            <nav id="face-menu" className="face-menu" aria-label="Template">
              {MENU.map((item) => {
                const hint = (
                  <span className="hint" aria-hidden="true">
                    {item.hint}
                  </span>
                )
                if (item.id === "home") {
                  return (
                    <Link key={item.id} className="face-item" to="/">
                      {item.label}
                      {hint}
                    </Link>
                  )
                }
                return (
                  <button
                    key={item.id}
                    className="face-item"
                    type="button"
                    onClick={() => openPanel(item.id)}
                  >
                    {item.label}
                    {hint}
                  </button>
                )
              })}
              <Credit by={palette.meta.by} byUrl={palette.meta.byUrl} />
            </nav>
          </>
        ) : null}
      </div>

      {panel === "copy" ? <CopyOverlay palette={palette} onClose={closePanel} /> : null}
      {panel === "details" ? (
        <AboutPanel
          palette={palette}
          frameRef={frameRef}
          selectedId={active?.id ?? null}
          anchorId={pinnedToken?.id ?? null}
          matchCount={matchCount}
          box={box}
          narrow={narrow}
          onHover={(id, label) => {
            setMatchCount(null)
            setHoveredToken(id ? { id, label } : null)
          }}
          onSelect={(id, label) => {
            setMatchCount(null)
            setPinnedToken((current) => (current?.id === id ? null : { id, label }))
            setHoveredToken(null)
          }}
          onClose={closePanel}
        />
      ) : null}
      {panel === "examples" ? (
        <ExamplesModal examples={palette.examples} onClose={() => setPanel(null)} />
      ) : null}
    </div>
  )
}
