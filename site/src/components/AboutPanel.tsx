import { useEffect, useRef, useState, type PointerEvent, type RefObject } from "react"
import { ABOUT_GROUPS, aboutItems } from "../data/about"
import type { Palette } from "../data/palettes"
import type { HighlightBox, SampleFrameHandle } from "./SampleFrame"

type AboutPanelProps = {
  palette: Palette
  frameRef: RefObject<SampleFrameHandle | null>
  selectedId: string | null
  matchCount: number | null
  box: HighlightBox | null
  onSelect: (id: string, label: string) => void
  onHover: (id: string | null, label: string) => void
  onClose: () => void
}

export function AboutPanel({
  palette,
  frameRef,
  selectedId,
  matchCount,
  box,
  onSelect,
  onHover,
  onClose,
}: AboutPanelProps) {
  const panelRef = useRef<HTMLDivElement>(null)
  const [position, setPosition] = useState(dock("right"))
  const [side, setSide] = useState<"left" | "right">("right")
  const drag = useRef<{ dx: number; dy: number } | null>(null)
  const items = aboutItems(palette)
  const activeRef = useRef<HTMLButtonElement | null>(null)

  useEffect(() => {
    function place() {
      if (drag.current) return
      const panel = panelRef.current
      const width = panel?.offsetWidth ?? 352
      const margin = 16
      const vw = window.innerWidth
      const iframe = frameRef.current?.element?.getBoundingClientRect()
      let next: "left" | "right" = "right"
      if (selectedId && box && iframe && box.width > 0) {
        const centerX = iframe.left + box.left + box.width / 2
        next = centerX < vw / 2 ? "right" : "left"
        if (panel) {
          const pr = panel.getBoundingClientRect()
          const hx1 = iframe.left + box.left
          const hy1 = iframe.top + box.top
          const hx2 = hx1 + box.width
          const hy2 = hy1 + box.height
          const overlaps =
            pr.left < hx2 - 8 && pr.right > hx1 + 8 && pr.top < hy2 - 8 && pr.bottom > hy1 + 8
          const current = pr.left + pr.width / 2 < vw / 2 ? "left" : "right"
          if (!overlaps && current === next) return
        }
      } else if (panel) {
        const pr = panel.getBoundingClientRect()
        if (pr.left + pr.width / 2 >= vw / 2) return
      }
      setSide(next)
      setPosition({
        x: next === "right" ? Math.max(margin, vw - width - margin) : margin,
        y: next === "left" ? 96 : 20,
      })
    }
    place()
    window.addEventListener("resize", place)
    return () => window.removeEventListener("resize", place)
  }, [box, frameRef, selectedId])

  useEffect(() => {
    let frame = 0
    function draw() {
      const svg = document.getElementById("about-arrow")
      const line = svg?.querySelector("line")
      const head = svg?.querySelector("polygon")
      if (!svg || !line || !head || !selectedId || !box) {
        line?.setAttribute("visibility", "hidden")
        head?.setAttribute("visibility", "hidden")
        frame = window.requestAnimationFrame(draw)
        return
      }
      const item = activeRef.current?.getBoundingClientRect()
      const iframe = frameRef.current?.element?.getBoundingClientRect()
      if (!item || !iframe) {
        frame = window.requestAnimationFrame(draw)
        return
      }
      const fromX = item.left + item.width / 2
      const fromY = item.top + item.height / 2
      const toX = iframe.left + box.left + box.width / 2
      const toY = iframe.top + box.top + Math.min(box.height / 2, 28)
      const angle = Math.atan2(toY - fromY, toX - fromX)
      const tipX = toX - Math.cos(angle) * 10
      const tipY = toY - Math.sin(angle) * 10
      line.setAttribute("x1", String(fromX))
      line.setAttribute("y1", String(fromY))
      line.setAttribute("x2", String(tipX))
      line.setAttribute("y2", String(tipY))
      line.setAttribute("visibility", "visible")
      const size = 8
      const left = angle + Math.PI * 0.82
      const right = angle - Math.PI * 0.82
      head.setAttribute(
        "points",
        `${tipX},${tipY} ${tipX + Math.cos(left) * size},${tipY + Math.sin(left) * size} ${tipX + Math.cos(right) * size},${tipY + Math.sin(right) * size}`,
      )
      head.setAttribute("visibility", "visible")
      frame = window.requestAnimationFrame(draw)
    }
    frame = window.requestAnimationFrame(draw)
    return () => window.cancelAnimationFrame(frame)
  }, [box, frameRef, selectedId])

  function onPointerDown(event: PointerEvent<HTMLDivElement>) {
    const rect = panelRef.current?.getBoundingClientRect()
    if (!rect) return
    drag.current = { dx: event.clientX - rect.left, dy: event.clientY - rect.top }
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  function onPointerMove(event: PointerEvent<HTMLDivElement>) {
    if (!drag.current) return
    setPosition({
      x: Math.max(8, event.clientX - drag.current.dx),
      y: Math.max(8, event.clientY - drag.current.dy),
    })
  }

  function onPointerUp() {
    drag.current = null
  }

  return (
    <>
      <svg id="about-arrow" className="arrow-layer" aria-hidden="true">
        <line visibility="hidden" />
        <polygon visibility="hidden" />
      </svg>
      <div
        ref={panelRef}
        className="about-panel glass"
        data-side={side}
        role="dialog"
        aria-labelledby="about-title"
        style={{ left: position.x, top: position.y }}
      >
        <div
          className="overlay-head drag-handle"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
        >
          <h2 id="about-title">Details</h2>
          <button type="button" onClick={onClose}>
            Close
          </button>
        </div>
        {selectedId && matchCount === 0 ? <p className="quiet">Nothing in this sample uses this.</p> : null}
        <div className="about-scroll">
          {ABOUT_GROUPS.map((group) => {
            const groupItems = items.filter((item) => item.group === group)
            if (groupItems.length === 0) return null
            return (
              <section key={group}>
                <h3>{group}</h3>
                {groupItems.map((item) => {
                  const label = `${item.label} ${item.value}`
                  const pressed = selectedId === item.id
                  return (
                    <button
                      key={item.id}
                      ref={pressed ? activeRef : undefined}
                      type="button"
                      className="about-item"
                      aria-pressed={pressed}
                      onMouseEnter={() => onHover(item.id, label)}
                      onMouseLeave={() => onHover(null, "")}
                      onClick={() => onSelect(item.id, label)}
                    >
                      {item.swatch ? (
                        <span className="swatch" style={{ background: item.swatch }} />
                      ) : item.radius ? (
                        <span className="radius-swatch" style={{ borderRadius: item.radius }} />
                      ) : item.mark && palette.markSvg ? (
                        <img className="mark-swatch" alt="" src={svgDataUri(palette.markSvg)} />
                      ) : (
                        <span />
                      )}
                      <strong>{item.label}</strong>
                      <em>{item.value}</em>
                      {item.role ? <small>{item.role}</small> : null}
                    </button>
                  )
                })}
              </section>
            )
          })}
        </div>
      </div>
    </>
  )
}

function svgDataUri(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
}

function dock(side: "left" | "right") {
  const margin = 16
  const width = 352
  const vw = typeof window === "undefined" ? 1280 : window.innerWidth
  return {
    x: side === "right" ? Math.max(margin, vw - width - margin) : margin,
    y: side === "left" ? 96 : 20,
  }
}
