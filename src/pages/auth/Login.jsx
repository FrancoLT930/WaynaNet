import { useState, useEffect } from 'react'
import { useAuth } from '../../context/AuthContext'
import { useNavigate } from 'react-router-dom'
import { LogIn, GraduationCap, Eye, EyeOff, BookOpen, Bell, Calendar } from 'lucide-react'

export default function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [loadingBtn, setLoadingBtn] = useState(false)

  // Extraemos user, loading y la función de login desde AuthContext
  const auth = useAuth()
  const { user, loading } = auth
  const loginFn = auth?.login || auth?.signIn
  const navigate = useNavigate()

  // Redirigir automáticamente si ya hay un usuario logueado
  useEffect(() => {
    if (!loading && user) {
      navigate('/dashboard', { replace: true })
    }
  }, [user, loading, navigate])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoadingBtn(true)

    try {
      if (!loginFn) {
        throw new Error('La función de inicio de sesión no está definida en AuthContext.')
      }
      await loginFn(email, password)
      navigate('/dashboard')
    } catch (err) {
      console.error('Error al iniciar sesión:', err)
      setError('Credenciales incorrectas o error de conexión.')
    } finally {
      setLoadingBtn(false)
    }
  }

  // Mientras se verifica si existe una sesión activa
  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-900 text-white">
        <p className="animate-pulse font-medium">Verificando sesión...</p>
      </div>
    )
  }

  return (
    <div className="flex min-h-screen bg-slate-100 text-slate-800">
      {/* LADO IZQUIERDO: Panel Institucional (Visible en Pantallas Medianas y Grandes) */}
      <div className="hidden lg:flex lg:w-1/2 bg-linear-to-br from-blue-900 via-slate-900 to-blue-950 p-12 text-white flex-col justify-between relative overflow-hidden shadow-2xl">
        {/* Adorno visual en gradiente */}
        <div className="absolute -top-24 -left-24 w-96 h-96 bg-blue-600/30 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -right-24 w-96 h-96 bg-indigo-600/20 rounded-full blur-3xl pointer-events-none" />

        {/* Branding Superior */}
        <div className="relative z-10 flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-blue-600 flex items-center justify-center text-white shadow-lg shadow-blue-600/40">
            <GraduationCap className="w-7 h-7" />
          </div>
          <div>
            <h2 className="font-extrabold tracking-wider text-base text-white">I.E. RIJCH'ARIY WAYNA</h2>
            <p className="text-xs text-blue-200">Portal Educativo Unificado "WaynaNet"</p>
          </div>
        </div>

        {/* Contenido Central */}
        <div className="relative z-10 space-y-6 my-auto max-w-lg">
          <h1 className="text-4xl font-black tracking-tight text-white leading-tight">
            Bienvenido a WaynaNet, tu plataforma educativa integral
          </h1>
          <p className="text-blue-100 text-base leading-relaxed">
            Un espacio digital diseñado para facilitar la comunicación, el seguimiento académico y la gestión de nuestra comunidad educativa.
          </p>

          <div className="space-y-4 pt-3">
            <div className="flex items-start gap-3.5">
              <div className="p-2.5 rounded-xl bg-white/10 border border-white/10 text-blue-300 backdrop-blur-md">
                <BookOpen className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-semibold text-sm text-white">Seguimiento Académico</h3>
                <p className="text-xs text-blue-200/80">Consulta de notas, horarios y rendimiento escolar.</p>
              </div>
            </div>

            <div className="flex items-start gap-3.5">
              <div className="p-2.5 rounded-xl bg-white/10 border border-white/10 text-blue-300 backdrop-blur-md">
                <Bell className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-semibold text-sm text-white">Avisos y Comunicados</h3>
                <p className="text-xs text-blue-200/80">Entérate al instante de los comunicados del colegio.</p>
              </div>
            </div>

            <div className="flex items-start gap-3.5">
              <div className="p-2.5 rounded-xl bg-white/10 border border-white/10 text-blue-300 backdrop-blur-md">
                <Calendar className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-semibold text-sm text-white">Asistencia y Agenda</h3>
                <p className="text-xs text-blue-200/80">Control de puntualidad</p>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="relative z-10 text-xs text-blue-300/60">
          © {new Date().getFullYear()} Institución Educativa. Todos los derechos reservados.
        </div>
      </div>

      {/* LADO DERECHO: Formulario de Login (Fondo Blanco Limpio) */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-6 md:p-12 bg-white">
        <div className="w-full max-w-md space-y-8">
          
          {/* Header Exclusivo de Móvil */}
          <div className="lg:hidden text-center pb-2">
            <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-600 text-white shadow-xl shadow-blue-600/30">
              <GraduationCap className="h-9 w-9" />
            </div>
            <h1 className="text-2xl font-black text-slate-900 tracking-tight">WAYNANET</h1>
            <p className="text-xs font-medium text-slate-500 mt-1">Plataforma Digital Educativa </p>
          </div>

          {/* Saludo de bienvenida en Desktop */}
          <div className="hidden lg:block">
            <h2 className="text-3xl font-black text-slate-900 tracking-tight">Bienvenido de nuevo</h2>
            <p className="mt-2 text-sm text-slate-500">
              Ingresa tus credenciales para acceder a la plataforma.
            </p>
          </div>

          {error && (
            <div className="rounded-xl bg-red-50 p-4 text-sm font-medium text-red-600 border border-red-200 shadow-sm">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-700">
                Correo Electrónico
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="ejemplo@colegio.edu.pe"
                className="w-full rounded-xl bg-slate-50 border border-slate-300 p-3.5 text-slate-900 placeholder-slate-400 focus:bg-white focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 focus:outline-none transition-all font-medium"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-700">
                Contraseña
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-xl bg-slate-50 border border-slate-300 p-3.5 pr-11 text-slate-900 placeholder-slate-400 focus:bg-white focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 focus:outline-none transition-all font-medium"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 transition-colors"
                >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loadingBtn}
              className="w-full flex items-center justify-center gap-2 rounded-xl bg-blue-600 p-3.5 font-bold text-white shadow-lg shadow-blue-600/30 hover:bg-blue-700 active:scale-[0.99] transition-all disabled:opacity-50 text-base"
            >
              <LogIn className="h-5 w-5" />
              {loadingBtn ? 'Iniciando sesión...' : 'Iniciar Sesión'}
            </button>
          </form>

          {/* Ayuda de acceso */}
          <div className="text-center pt-2">
            <p className="text-xs text-slate-500">
              ¿Olvidaste tu contraseña?{' '}
              <span className="text-blue-600 font-bold cursor-pointer hover:underline">
                Contacta a la secretaría del colegio
              </span>
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}