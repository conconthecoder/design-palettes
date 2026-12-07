import { useEffect, useMemo } from "react"
import { Link } from "react-router-dom"
import { palettes } from "../data/palettes"
import { sampleSrcDoc } from "../sample/document"

export function Browse() {
  useEffect(() => {
    document.title = "Browse · Design palettes"
  }, [])

  const previews = useMemo(
    () => palettes.map((palette) => ({ palette, srcDoc: sampleSrcDoc(palette) })),
    [],
  )

  return (
    <main className="browse">
      <p className="lede">
        <Link to="/">Design palettes</Link>
      </p>
      <h1>Browse</h1>
      <p className="lede">Each card is a live render of that palette. A new folder in palettes/ shows up here.</p>
      <div className="grid">
        {previews.map(({ palette, srcDoc }) => (
          <Link key={palette.name} className="card" to={`/palettes/${palette.name}`}>
            <div className="mini">
              <iframe title="" srcDoc={srcDoc} tabIndex={-1} aria-hidden="true" />
              <span className="view">View</span>
            </div>
            <div className="card-foot">
              <h2>{palette.name}</h2>
              <p>{palette.description}</p>
            </div>
          </Link>
        ))}
      </div>
    </main>
  )
}
