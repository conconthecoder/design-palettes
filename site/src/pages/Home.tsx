import { useEffect } from "react"
import { Link } from "react-router-dom"
import { Credit } from "../components/Credit"
import { palettes } from "../data/palettes"
import { SITE_TITLE } from "../site"

export function Home() {
  useEffect(() => {
    document.title = SITE_TITLE
  }, [])

  return (
    <main className="home">
      <h1>{SITE_TITLE}</h1>
      <div className="cards">
        {palettes.map((palette) => (
          <article key={palette.name} className="card">
            {palette.previewUrl ? (
              <img src={palette.previewUrl} alt="" />
            ) : (
              <div className="card-fallback" />
            )}
            <h2>{palette.meta.title}</h2>
            {palette.meta.summary ? <p className="summary">{palette.meta.summary}</p> : null}
            {palette.meta.tags.length > 0 ? (
              <ul className="tags">
                {palette.meta.tags.map((tag) => (
                  <li key={tag}>{tag}</li>
                ))}
              </ul>
            ) : null}
            <Credit by={palette.meta.by} byUrl={palette.meta.byUrl} />
            <Link className="see-more" to={`/palettes/${palette.name}`}>
              <span aria-hidden="true">→</span> see more
            </Link>
          </article>
        ))}
      </div>
    </main>
  )
}
