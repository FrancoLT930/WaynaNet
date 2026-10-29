import { useState } from 'react'
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { navigationConfig } from '../config/navigation'
import { LogOut, Menu, X } from 'lucide-react'

export default function MainLayout() {
  const auth = useAuth()
  const { profile } = auth
  const signOutFn = auth?.signOut || auth?.logout
  const location = useLocation()
  const navigate = useNavigate()
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)

  // Filtrar las opciones del menú según el rol del usuario
  const allowedNavigation = navigationConfig.filter((item) =>
    item.roles.includes(profile?.roles?.nombre)
  )

  const handleSignOut = async () => {
    try {
      if (signOutFn) {
        await signOutFn()
      }
      navigate('/login', { replace: true })
    } catch (error) {
      console.error('Error al cerrar sesión:', error)
    }
  }

  return (
    <div className="min-h-screen bg-gray-100 flex flex-col md:flex-row">
      {/* Sidebar para Desktop */}
      <aside className="hidden md:flex md:w-64 bg-slate-900 text-white flex-col justify-between p-4 shadow-lg min-h-screen">
        <div>
          {/* Header del Sidebar / Identidad */}
          <div className="flex items-center gap-3 px-2 py-4 border-b border-slate-800">
            <div className="w-9 h-9 rounded-lg bg-blue-600 flex items-center justify-center font-bold text-white shadow">
              IE
            </div>
            <div>
              <h2 className="font-bold text-sm tracking-wide text-white">WAYNANET</h2>
              <p className="text-xs text-slate-400">Panel de Control</p>
            </div>
          </div>

          {/* Menú Dinámico */}
          <nav className="mt-6 flex flex-col gap-1">
            {allowedNavigation.map((item) => {
              const Icon = item.icon
              const isActive = location.pathname === item.path

              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-blue-600 text-white shadow-sm'
                      : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                  <span>{item.title}</span>
                </Link>
              )
            })}
          </nav>
        </div>

        {/* Botón Cerrar Sesión en el Sidebar */}
        <div className="border-t border-slate-800 pt-4">
          <button
            onClick={handleSignOut}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-rose-400 hover:bg-rose-500/10 hover:text-rose-300 transition-colors"
          >
            <LogOut className="w-5 h-5" />
            <span>Cerrar Sesión</span>
          </button>
        </div>
      </aside>

      {/* Header Mobile */}
      <header className="md:hidden bg-slate-900 text-white p-4 flex items-center justify-between border-b border-slate-800">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded bg-blue-600 flex items-center justify-center font-bold text-xs">
            IE
          </div>
          <span className="font-bold text-sm">WAYNANET</span>
        </div>

        <button
          onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          className="p-1 rounded-lg hover:bg-slate-800 text-slate-300"
        >
          {isMobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </header>

      {/* Menú Mobile Desplegable */}
      {isMobileMenuOpen && (
        <div className="md:hidden bg-slate-900 text-white border-b border-slate-800 px-4 py-3 flex flex-col gap-1">
          {allowedNavigation.map((item) => {
            const Icon = item.icon
            const isActive = location.pathname === item.path

            return (
              <Link
                key={item.path}
                to={item.path}
                onClick={() => setIsMobileMenuOpen(false)}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium ${
                  isActive ? 'bg-blue-600 text-white' : 'text-slate-300 hover:bg-slate-800'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span>{item.title}</span>
              </Link>
            )
          })}
          <button
            onClick={handleSignOut}
            className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-rose-400 hover:bg-rose-500/10 mt-2"
          >
            <LogOut className="w-5 h-5" />
            <span>Cerrar Sesión</span>
          </button>
        </div>
      )}

      {/* Área Principal de Contenido */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Navbar Superior */}
        <header className="bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between shadow-sm">
          <div className="flex items-center gap-2">
            <h1 className="text-lg font-semibold text-gray-800">I.E.P. Rijch'ariy Wayna</h1>
          </div>

          {/* Perfil del Usuario Conectado */}
          <div className="flex items-center gap-3">
            <div className="text-right hidden sm:block">
              <p className="text-sm font-semibold text-gray-800">
                {profile?.nombre} {profile?.apellido}
              </p>
              <span className="inline-block px-2 py-0.5 text-xs font-semibold bg-blue-100 text-blue-800 rounded-full">
                {profile?.roles?.nombre}
              </span>
            </div>

            <div className="w-10 h-10 rounded-full bg-slate-800 text-white flex items-center justify-center font-bold text-sm shadow">
              {profile?.nombre?.[0]}
              {profile?.apellido?.[0]}
            </div>
          </div>
        </header>

        {/* Contenido Dinámico */}
        <main className="flex-1 p-6 overflow-y-auto">
          <Outlet />
        </main>
      </div>
    </div>
  )
}