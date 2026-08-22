import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import AdminApp from './pages/AdminApp'
import EquipoPage from './pages/EquipoPage'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/equipo" element={<EquipoPage />} />
        <Route path="/" element={<AdminApp />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
