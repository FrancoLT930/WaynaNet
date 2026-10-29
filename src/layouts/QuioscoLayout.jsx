import { Outlet } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { LogOut } from 'lucide-react'

export default function QuioscoLayout() {
  const { logout } = useAuth()

  return (
    <div className="relative min-h-screen bg-slate-900 text-white">
      {/* Botón temporal para cerrar sesión */}
      <button
        onClick={logout}
        type="button"
        className="absolute top-4 right-4 z-50 flex items-center gap-2 rounded-xl bg-slate-800/90 border border-slate-700 px-4 py-2 text-xs font-bold text-slate-300 hover:bg-red-600 hover:text-white hover:border-red-500 transition-all shadow-lg backdrop-blur-sm"
        title="Salir del modo Quiosco"
      >
        <LogOut className="h-4 w-4" />
        <span>Cerrar Sesión</span>
      </button>

      {/* Contenido principal del quiosco */}
      <main className="min-h-screen">
        <Outlet />
      </main>
    </div>
  )
}