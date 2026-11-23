import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import ProtectedRoute from './routes/ProtectedRoute'
import UsersPage from './pages/users/UsersPage'
import StudentsPage from './pages/students/StudentsPage'
import AsistenciasPage from './pages/asistencia/AsistenciasPage'
import ConfiguracionPage from './pages/configuracion/ConfiguracionPage'
import CargaAcademicaPage from './pages/cargaAcademica/CargaAcademicaPage'
import AdminHorariosPage from './pages/horarios/AdminHorariosPage'
import MiHorarioPage from './pages/horarios/MiHorarioPage'
import AdminBoletasPage from './pages/boletas/AdminBoletasPage'
import MisBoletasPage from './pages/boletas/MisBoletasPage'
import GestionPensiones from './pages/pensiones/GestionPensiones'
import MisPensiones from './pages/pensiones/MisPensiones'

// Layouts
import MainLayout from './layouts/MainLayout'
import QuioscoLayout from './layouts/QuioscoLayout'

// Vistas / Páginas
import Login from './pages/auth/Login'
import Dashboard from './pages/dashboard/Dashboard'
import MarcadorQuiosco from './pages/quiosco/MarcadorQuiosco'

// Componente temporal para secciones en desarrollo
function PlaceholderPage({ title }) {
  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-8">
      <h2 className="text-xl font-bold text-gray-800">{title}</h2>
      <p className="text-gray-500 mt-2">Módulo en construcción para el siguiente día.</p>
    </div>
  )
}

export default function App() {
  return (
    <Router>
      <AuthProvider>
        <Routes>
          {/* Ruta pública */}
          <Route path="/login" element={<Login />} />

          {/* Rutas protegidas bajo MainLayout */}
          <Route
            element={
              <ProtectedRoute allowedRoles={['ADMIN', 'PROFESOR', 'TRABAJADOR', 'PADRE']}>
                <MainLayout />
              </ProtectedRoute>
            }
          >
            <Route path="/dashboard" element={<Dashboard />} />
            <Route
              path="/usuarios"
              element={
                <ProtectedRoute allowedRoles={['ADMIN']}>
                  <UsersPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/estudiantes"
              element={
                <ProtectedRoute allowedRoles={['ADMIN']}>
                  <StudentsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/asistencia"
              element={
                <ProtectedRoute allowedRoles={['ADMIN', 'PROFESOR', 'TRABAJADOR', 'PADRE']}>
                  <AsistenciasPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/pensiones"
              element={
                <ProtectedRoute allowedRoles={['ADMIN']}>
                  <GestionPensiones />
                </ProtectedRoute>
              }
            />
            <Route
              path="/mis-pensiones"
              element={
                <ProtectedRoute allowedRoles={['PADRE']}>
                  <MisPensiones />
                </ProtectedRoute>
              }
            />
            <Route
              path="/boletas"
              element={
                <ProtectedRoute allowedRoles={['ADMIN']}>
                  <AdminBoletasPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/mis-boletas"
              element={
                <ProtectedRoute allowedRoles={['PROFESOR', 'TRABAJADOR']}>
                  <MisBoletasPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/carga-academica"
              element={
                <ProtectedRoute allowedRoles={['ADMIN']}>
                  <CargaAcademicaPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/horarios"
              element={
                <ProtectedRoute allowedRoles={['ADMIN']}>
                  <AdminHorariosPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/mi-horario"
              element={
                <ProtectedRoute allowedRoles={['PROFESOR', 'PADRE']}>
                  <MiHorarioPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/notas"
              element={
                <ProtectedRoute allowedRoles={['ADMIN', 'PROFESOR', 'PADRE']}>
                  <PlaceholderPage title="Gestión de Calificaciones" />
                </ProtectedRoute>
              }
            />
            <Route
              path="/configuracion"
              element={
                <ProtectedRoute allowedRoles={['ADMIN']}>
                  <ConfiguracionPage />
                </ProtectedRoute>
              }
            />
          </Route>

          {/* Ruta protegida bajo QuioscoLayout */}
          <Route
            element={
              <ProtectedRoute allowedRoles={['ADMIN', 'KIOSKO']}>
                <QuioscoLayout />
              </ProtectedRoute>
            }
          >
            <Route path="/quiosco" element={<MarcadorQuiosco />} />
          </Route>

          {/* Redirección por defecto */}
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </AuthProvider>
    </Router>
  )
}