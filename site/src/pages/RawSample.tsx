import { useMemo } from "react"
import { useParams } from "react-router-dom"
import { SampleFrame } from "../components/SampleFrame"
import { getPalette } from "../data/palettes"
import { sampleSrcDoc } from "../sample/document"

export function RawSample() {
  const { name } = useParams()
  const palette = getPalette(name)
  const srcDoc = useMemo(() => (palette ? sampleSrcDoc(palette) : ""), [palette])
  if (!palette) return null
  return (
    <div className="raw">
      <SampleFrame className="sample-frame" title={`${palette.meta.title} sample`} srcDoc={srcDoc} interactive={false} />
    </div>
  )
}
