import { useState, useEffect } from 'react'
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { navigationConfig } from '../config/navigation'
import { LogOut, Menu, X, LayoutGrid, PanelLeft, ArrowLeft } from 'lucide-react'

const STORAGE_KEY_VIEW = 'waynanet_vista_simple'

export default function MainLayout() {
  const auth = useAuth()
  const { profile } = auth
  const signOutFn = auth?.signOut || auth?.logout
  const location = useLocation()
  const navigate = useNavigate()

  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
  const [vistaSimple, setVistaSimple] = useState(() => {
    try {
      return localStorage.getItem(STORAGE_KEY_VIEW) === 'true'
    } catch {
      return false
    }
  })

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_VIEW, String(vistaSimple))
    } catch {
      // Ignorar si localStorage no está disponible
    }
  }, [vistaSimple])

  const rolNombre = (profile?.roles?.nombre || '').toUpperCase()

  // Filtrar las opciones del menú según el rol del usuario
  const allowedNavigation = navigationConfig.filter((item) =>
    item.roles.map((r) => r.toUpperCase()).includes(rolNombre)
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

  const isEnDashboard = location.pathname === '/dashboard' || location.pathname === '/'

  return (
    <div className="min-h-screen bg-slate-100/80 flex flex-col md:flex-row">
      {/* Sidebar fijo a la ventana para Desktop (solo en Vista Detallada) */}
      {!vistaSimple && (
        <aside className="hidden md:flex md:w-64 bg-slate-900 text-white flex-col justify-between p-4 shadow-lg sticky top-0 h-screen shrink-0">
          <div className="flex flex-col min-h-0 flex-1">
            {/* Header del Sidebar / Identidad */}
            <div className="flex items-center gap-3 px-2 py-4 border-b border-slate-800 shrink-0">
              <div className="w-9 h-9 rounded-lg bg-blue-600 flex items-center justify-center font-bold text-white shadow">
                IE
              </div>
              <div>
                <h2 className="font-bold text-sm tracking-wide text-white">WAYNANET</h2>
                <p className="text-xs text-slate-400">Panel de Control</p>
              </div>
            </div>

            {/* Menú Dinámico con scroll interno si hiciera falta */}
            <nav className="mt-6 flex flex-col gap-1 overflow-y-auto flex-1 pr-1">
              {allowedNavigation.map((item) => {
                const Icon = item.icon
                const isActive = location.pathname === item.path

                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors shrink-0 ${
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

          {/* Botón Cerrar Sesión siempre fijo en la parte inferior */}
          <div className="border-t border-slate-800 pt-4 mt-2 shrink-0">
            <button
              onClick={handleSignOut}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-rose-400 hover:bg-rose-500/10 hover:text-rose-300 transition-colors cursor-pointer"
            >
              <LogOut className="w-5 h-5" />
              <span>Cerrar Sesión</span>
            </button>
          </div>
        </aside>
      )}

      {/* Header Mobile (solo en Vista Detallada) */}
      {!vistaSimple && (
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
      )}

      {/* Menú Mobile Desplegable (solo en Vista Detallada) */}
      {!vistaSimple && isMobileMenuOpen && (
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
        {/* Navbar Superior Fija */}
        <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-xs border-b border-slate-200 px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-3 shadow-2xs">
          <div className="flex items-center gap-3">
            {vistaSimple && (
              <Link
                to="/dashboard"
                className="w-9 h-9 rounded-xl bg-blue-600 hover:bg-blue-700 flex items-center justify-center font-bold text-white text-xs shadow-xs transition-colors"
                title="Volver al Menú Principal"
              >
                IE
              </Link>
            )}

            <div>
              <Link
                to="/dashboard"
                className="text-base sm:text-lg font-bold text-slate-800 hover:text-blue-700 leading-tight transition-colors"
              >
                I.E.P. Rijch'ariy Wayna
              </Link>
              {vistaSimple && (
                <p className="text-[11px] text-slate-400 font-medium">WaynaNet • Modo Simplificado</p>
              )}
            </div>

            {/* Botón prominente de retorno al Menú Principal en Vista Simplificada */}
            {vistaSimple && !isEnDashboard && (
              <Link
                to="/dashboard"
                className="ml-1 sm:ml-3 inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-all shadow-sm"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Menú Principal</span>
              </Link>
            )}
          </div>

          {/* Controles derechos: Switch Dual-Mode (solo en Dashboard) + Perfil */}
          <div className="flex items-center gap-3 sm:gap-4">
            {isEnDashboard && (
              <div
                className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200"
                role="group"
                aria-label="Selector de modo de interfaz"
              >
                <button
                  type="button"
                  onClick={() => setVistaSimple(false)}
                  className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    !vistaSimple
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                  title="Interfaz completa con menú lateral y métricas"
                >
                  <PanelLeft className="w-3.5 h-3.5 text-blue-600" />
                  <span className="hidden sm:inline">Detallada</span>
                </button>

                <button
                  type="button"
                  onClick={() => setVistaSimple(true)}
                  className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    vistaSimple
                      ? 'bg-emerald-600 text-white shadow-xs'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                  title="Interfaz simplificada con botones grandes de acceso rápido"
                >
                  <LayoutGrid className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Simplificada</span>
                </button>
              </div>
            )}

            {/* Perfil del Usuario Conectado */}
            <div className="flex items-center gap-2.5 pl-2 border-l border-slate-200">
              <div className="text-right hidden md:block">
                <p className="text-xs font-bold text-slate-800">
                  {profile?.nombre} {profile?.apellido}
                </p>
                <span className="inline-block px-2 py-0.5 text-[10px] font-bold bg-blue-100 text-blue-800 rounded-full">
                  {rolNombre}
                </span>
              </div>

              <div className="w-9 h-9 rounded-full bg-slate-800 text-white flex items-center justify-center font-bold text-xs shadow-xs">
                {profile?.nombre?.[0]}
                {profile?.apellido?.[0]}
              </div>

              {/* Botón salir compacto visible en Vista Simplificada (donde no hay sidebar) */}
              {vistaSimple && (
                <button
                  type="button"
                  onClick={handleSignOut}
                  title="Cerrar Sesión"
                  className="p-2 rounded-xl text-rose-600 hover:bg-rose-50 border border-transparent hover:border-rose-200 transition-colors cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        </header>

        {/* Contenido Dinámico */}
        <main className="flex-1 p-4 sm:p-6">
          <Outlet context={{ vistaSimple, setVistaSimple }} />
        </main>
      </div>
    </div>
  )
}