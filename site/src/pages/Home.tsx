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
      <header className="intro">
        <h1>{SITE_TITLE}</h1>
        <div className="intro-point">
          <svg className="intro-arrow intro-arrow-right" viewBox="0 0 168 72" fill="none" aria-hidden="true">
            <path
              d="M6 46C24 42 26 18 48 26c22 8 16 30 40 22 18-6 22-24 48-16"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
            />
            <path d="M118 20c8 4 16 10 24 16" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
            <path d="M116 50c10-2 20-8 28-14" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
          </svg>
          <svg className="intro-arrow intro-arrow-down" viewBox="0 0 72 88" fill="none" aria-hidden="true">
            <path
              d="M34 6c-2 16-16 18-12 34 4 16 22 12 16 30"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
            />
            <path d="M22 62c6 6 12 12 16 18" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
            <path d="M50 60c-4 8-8 14-12 20" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
          </svg>
          <p>this is connor btw</p>
          <a href="https://instagram.com/connorjchung" target="_blank" rel="noreferrer">
            view insta
          </a>
        </div>
        <img className="hero" src="/connor-hero.webp" alt="Connor" width={600} height={803} />
      </header>
      <div className="cards">
        {palettes.map((palette) => (
          <article key={palette.name} className="card">
            {palette.previewUrl ? (
              <img src={palette.previewUrl} alt="" />
            ) : (
              <div className="card-fallback" />
            )}
            <h2>{palette.meta.title}</h2>
            <Link className="see-more" to={`/palettes/${palette.name}`}>
              <span aria-hidden="true">→</span> see more
            </Link>
            <Credit by={palette.meta.by} byUrl={palette.meta.byUrl} />
            {palette.meta.summary ? <p className="summary">{palette.meta.summary}</p> : null}
            {palette.meta.tags.length > 0 ? (
              <ul className="tags">
                {palette.meta.tags.map((tag) => (
                  <li key={tag}>{tag}</li>
                ))}
              </ul>
            ) : null}
          </article>
        ))}
      </div>
    </main>
  )
}
