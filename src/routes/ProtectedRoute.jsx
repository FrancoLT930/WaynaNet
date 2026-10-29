import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function ProtectedRoute({ allowedRoles, children }) {
  const { user, profile, loading } = useAuth()

  // 1. Mientras verifica la sesión en Supabase
  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-900 text-white">
        <p className="text-lg animate-pulse font-medium">Cargando sesión...</p>
      </div>
    )
  }

  // 2. Si no hay ningún usuario logueado -> mandar al Login
  if (!user) {
    return <Navigate to="/login" replace />
  }

  // 3. Obtener el nombre del rol de forma segura
  const userRole = profile?.roles?.nombre

  // 4. Si el perfil ya cargó y el rol no coincide con el permitido
  if (allowedRoles && userRole && !allowedRoles.includes(userRole)) {
    if (userRole === 'KIOSKO') {
      return <Navigate to="/quiosco" replace />
    }
    return <Navigate to="/dashboard" replace />
  }

  // Renderiza los componentes hijos (MainLayout) o el Outlet por defecto
  return children ? children : <Outlet />
}