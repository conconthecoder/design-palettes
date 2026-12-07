import { BrowserRouter, Route, Routes } from "react-router-dom"
import { Browse } from "./pages/Browse"
import { Home } from "./pages/Home"
import { PalettePage } from "./pages/PalettePage"

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/palettes" element={<Browse />} />
        <Route path="/palettes/:name" element={<PalettePage />} />
        <Route path="*" element={<Home />} />
      </Routes>
    </BrowserRouter>
  )
}
