import { forwardRef, useEffect, useImperativeHandle, useRef } from "react"

export type HighlightBox = {
  top: number
  left: number
  width: number
  height: number
}

type SampleFrameProps = {
  srcDoc: string
  title: string
  className?: string
  highlightId?: string | null
  highlightLabel?: string
  onHighlightResult?: (id: string | null, count: number, rect: HighlightBox | null) => void
  interactive?: boolean
}

export type SampleFrameHandle = {
  element: HTMLIFrameElement | null
}

export const SampleFrame = forwardRef<SampleFrameHandle, SampleFrameProps>(function SampleFrame(
  {
    srcDoc,
    title,
    className,
    highlightId = null,
    highlightLabel = "",
    onHighlightResult,
    interactive = true,
  },
  ref,
) {
  const frameRef = useRef<HTMLIFrameElement>(null)
  const onResult = useRef(onHighlightResult)
  onResult.current = onHighlightResult

  useImperativeHandle(ref, () => ({
    get element() {
      return frameRef.current
    },
  }))

  function postHighlight() {
    if (!interactive) return
    frameRef.current?.contentWindow?.postMessage(
      { type: "palette-highlight", id: highlightId, label: highlightLabel },
      "*",
    )
  }

  useEffect(() => {
    if (!interactive) return
    frameRef.current?.contentWindow?.postMessage(
      { type: "palette-highlight", id: highlightId, label: highlightLabel },
      "*",
    )
  }, [interactive, highlightId, highlightLabel, srcDoc])

  useEffect(() => {
    if (!interactive) return
    function onMessage(event: MessageEvent) {
      if (event.source !== frameRef.current?.contentWindow) return
      const data = event.data as {
        type?: string
        id?: string | null
        count?: number
        rect?: HighlightBox | null
      } | null
      if (!data || data.type !== "palette-highlight-result") return
      onResult.current?.(data.id ?? null, data.count ?? 0, data.rect ?? null)
    }
    window.addEventListener("message", onMessage)
    return () => window.removeEventListener("message", onMessage)
  }, [interactive])

  return (
    <iframe
      ref={frameRef}
      className={className}
      title={title}
      srcDoc={srcDoc}
      onLoad={postHighlight}
      tabIndex={interactive ? 0 : -1}
      aria-hidden={interactive ? undefined : true}
    />
  )
})
