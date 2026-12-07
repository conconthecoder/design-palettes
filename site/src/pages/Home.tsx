import { useEffect } from "react"
import { Link } from "react-router-dom"
import { palettes } from "../data/palettes"

export function Home() {
  useEffect(() => {
    document.title = "Design palettes"
  }, [])

  return (
    <main className="home">
      <h1>Design palettes</h1>
      <p className="lede">
        Drop-in profiles for new builds. Cursor, T3 Code, and Claude Code read the same spec and match the look.
      </p>
      <Link className="home-link" to="/palettes">
        Browse palettes
      </Link>
      <ul className="palette-index">
        {palettes.map((palette) => (
          <li key={palette.name}>
            <Link to={`/palettes/${palette.name}`}>
              <strong>{palette.name}</strong>
              <span>{palette.description}</span>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  )
}
