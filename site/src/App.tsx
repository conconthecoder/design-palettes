import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom"
import { Home } from "./pages/Home"
import { PalettePage } from "./pages/PalettePage"
import { RawSample } from "./pages/RawSample"

function PathAlias() {
  const { pathname } = useLocation()
  const rest = pathname.replace(/^\/palettes\/path/, "")
  return <Navigate to={`/palettes/si${rest}`} replace />
}

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/palettes" element={<Navigate to="/" replace />} />
        <Route path="/palettes/path" element={<PathAlias />} />
        <Route path="/palettes/path/*" element={<PathAlias />} />
        <Route path="/raw/:name" element={<RawSample />} />
        <Route path="/palettes/:name" element={<PalettePage />} />
        <Route path="*" element={<Home />} />
      </Routes>
    </BrowserRouter>
  )
}
