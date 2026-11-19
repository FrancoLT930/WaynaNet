import { useState, useEffect } from 'react'
import {
  GraduationCap,
  Plus,
  Search,
  Filter,
  UserCheck,
  Edit2,
  Trash2,
  Phone,
  AlertCircle,
  RefreshCw,
  Users
} from 'lucide-react'
import { estudianteService } from '../../services/estudianteService'
import { userService } from '../../services/userService'
import StudentModal from '../../components/students/StudentModal'
import UserModal from '../../components/users/UserModal'

export default function StudentsPage() {
  const [estudiantes, setEstudiantes] = useState([])
  const [grados, setGrados] = useState([])
  const [roles, setRoles] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // Filtros
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedGrado, setSelectedGrado] = useState('ALL')

  // Modales
  const [isStudentModalOpen, setIsStudentModalOpen] = useState(false)
  const [currentStudent, setCurrentStudent] = useState(null)

  const [isQuickUserModalOpen, setIsQuickUserModalOpen] = useState(false)

  useEffect(() => {
    cargarDatos()
  }, [])

  const cargarDatos = async () => {
    try {
      setLoading(true)
      setError('')
      const [estData, gradData, rolesData] = await Promise.all([
        estudianteService.getEstudiantes(),
        estudianteService.getGrados(),
        userService.getRoles()
      ])
      setEstudiantes(estData || [])
      setGrados(gradData || [])
      setRoles(rolesData || [])
    } catch (err) {
      console.error('Error al cargar la lista de estudiantes:', err)
      setError('No se pudieron cargar los estudiantes. Intenta de nuevo.')
    } finally {
      setLoading(false)
    }
  }

  // Guardar o Actualizar Estudiante
  const handleSaveStudent = async (formData) => {
    if (currentStudent) {
      await estudianteService.updateEstudiante(currentStudent.id, formData)
    } else {
      await estudianteService.createEstudiante(formData)
    }
    cargarDatos()
  }

  // Eliminar Estudiante
  const handleDeleteStudent = async (student) => {
    const confirmDelete = window.confirm(
      `⚠️ ¿Estás seguro de eliminar la matrícula de ${student.nombre} ${student.apellido}?`
    )
    if (!confirmDelete) return

    try {
      await estudianteService.deleteEstudiante(student.id)
      cargarDatos()
    } catch (err) {
      alert(err.message || 'Error al eliminar el estudiante.')
    }
  }

  // Abrir Modal de Edición
  const handleEditStudent = (student) => {
    setCurrentStudent(student)
    setIsStudentModalOpen(true)
  }

  // Abrir Modal para Nuevo Registro
  const handleNewStudent = () => {
    setCurrentStudent(null)
    setIsStudentModalOpen(true)
  }

  // Atajo para Crear Apoderado desde el StudentModal
  const handleOpenQuickCreateParent = () => {
    setIsStudentModalOpen(false)
    setIsQuickUserModalOpen(true)
  }

  // Guardar Apoderado Rápido desde UserModal
  const handleSaveQuickParent = async (parentFormData) => {
    await userService.createUser(parentFormData)
    await cargarDatos()
    setIsQuickUserModalOpen(false)
    setIsStudentModalOpen(true)
  }

  // Filtrado de la lista
  const estudiantesFiltrados = estudiantes.filter((est) => {
    const busqueda = searchTerm.toLowerCase().trim()
    const nombreEstudiante = `${est.nombre} ${est.apellido}`.toLowerCase()
    const dniEstudiante = est.dni || ''

    const apoderadoUsuario = est.apoderados?.usuarios
    const nombreApoderado = apoderadoUsuario
      ? `${apoderadoUsuario.nombre} ${apoderadoUsuario.apellido}`.toLowerCase()
      : ''

    const coincideBusqueda =
      nombreEstudiante.includes(busqueda) ||
      dniEstudiante.includes(busqueda) ||
      nombreApoderado.includes(busqueda)

    const coincideGrado =
      selectedGrado === 'ALL' || Number(est.grado_id) === Number(selectedGrado)

    return coincideBusqueda && coincideGrado
  })

  // Helper para edad
  const calcularEdad = (fecha) => {
    if (!fecha) return 'S/F'
    const dob = new Date(fecha)
    const today = new Date()
    let age = today.getFullYear() - dob.getFullYear()
    const monthDiff = today.getMonth() - dob.getMonth()
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < dob.getDate())) {
      age--
    }
    return age >= 0 ? `${age} años` : 'S/F'
  }

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      
      {/* Encabezado Principal */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h1 className="text-2xl font-black text-slate-900 flex items-center gap-2">
            <GraduationCap className="h-7 w-7 text-blue-600" />
            Módulo de Estudiantes y Matrículas
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Gestión general de alumnos matriculados y vinculación con apoderados
          </p>
        </div>

        <button
          onClick={handleNewStudent}
          className="flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-bold text-white shadow-lg shadow-blue-600/30 hover:bg-blue-700 transition-all"
        >
          <Plus className="h-4 w-4" /> Matricular Estudiante
        </button>
      </div>

      {/* Barra de Búsqueda y Filtros */}
      <div className="flex flex-col sm:flex-row items-center gap-4 bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
        
        {/* Input Buscador */}
        <div className="relative flex-1 w-full">
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Buscar por DNI, Nombre de alumno o Apoderado..."
            className="w-full rounded-xl bg-slate-50 border border-slate-300 p-2.5 pl-10 text-slate-900 text-sm focus:bg-white focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 focus:outline-none transition-all font-medium"
          />
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
        </div>

        {/* Filtro por Grado */}
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <Filter className="h-4 w-4 text-slate-400 shrink-0" />
          <select
            value={selectedGrado}
            onChange={(e) => setSelectedGrado(e.target.value)}
            className="w-full sm:w-56 rounded-xl bg-slate-50 border border-slate-300 p-2.5 text-slate-900 text-sm font-medium focus:border-blue-600 focus:outline-none"
          >
            <option value="ALL">Todos los Grados</option>
            {grados.map((gra) => (
              <option key={gra.id} value={gra.id}>
                {gra.nombre} {gra.niveles_educativos?.nombre ? `(${gra.niveles_educativos.nombre})` : ''}
              </option>
            ))}
          </select>
        </div>

        {/* Botón Recargar */}
        <button
          onClick={cargarDatos}
          title="Recargar datos"
          className="p-2.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 transition-colors"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin text-blue-600' : ''}`} />
        </button>
      </div>

      {/* Mensaje de Error */}
      {error && (
        <div className="flex items-center gap-2 rounded-xl bg-red-50 p-4 text-sm font-medium text-red-600 border border-red-200">
          <AlertCircle className="h-5 w-5 shrink-0 text-red-500" />
          <span>{error}</span>
        </div>
      )}

      {/* Tabla de Resultados */}
      <div className="overflow-hidden rounded-2xl bg-white border border-slate-200 shadow-sm">
        {loading ? (
          <div className="p-12 text-center text-slate-500 font-medium space-y-2">
            <RefreshCw className="h-8 w-8 animate-spin mx-auto text-blue-600" />
            <p className="text-sm">Cargando la lista de alumnos...</p>
          </div>
        ) : estudiantesFiltrados.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="p-4">Estudiante</th>
                  <th className="p-4">DNI</th>
                  <th className="p-4">Grado y Sección</th>
                  <th className="p-4">Edad</th>
                  <th className="p-4">Apoderado Asignado</th>
                  <th className="p-4 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {estudiantesFiltrados.map((est) => {
                  const apodUsuario = est.apoderados?.usuarios
                  return (
                    <tr key={est.id} className="hover:bg-slate-50/80 transition-colors">
                      {/* Nombre Estudiante */}
                      <td className="p-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-100 font-bold text-blue-700 text-xs">
                            {est.nombre?.[0]}
                            {est.apellido?.[0]}
                          </div>
                          <div>
                            <p className="font-bold text-slate-900">
                              {est.nombre} {est.apellido}
                            </p>
                            <span className="inline-block px-2 py-0.5 text-[10px] font-bold rounded-md bg-emerald-100 text-emerald-700">
                              Matriculado
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* DNI */}
                      <td className="p-4 font-mono font-medium text-slate-700">
                        {est.dni || 'Sin DNI'}
                      </td>

                      {/* Grado y Sección */}
                      <td className="p-4 font-semibold text-slate-800">
                        <div className="flex items-center gap-2">
                          <span>{est.grados?.nombre || 'Por asignar'}</span>
                          {est.secciones?.letra && (
                            <span className="px-2 py-0.5 text-xs font-extrabold rounded-md bg-indigo-100 text-indigo-700">
                              Sec. {est.secciones.letra}
                            </span>
                          )}
                        </div>
                        {est.grados?.niveles_educativos?.nombre && (
                          <span className="block text-xs font-normal text-slate-500 mt-0.5">
                            {est.grados.niveles_educativos.nombre}
                          </span>
                        )}
                      </td>

                      {/* Edad */}
                      <td className="p-4 text-slate-600 font-medium">
                        {calcularEdad(est.fecha_nacimiento)}
                      </td>

                      {/* Apoderado */}
                      <td className="p-4">
                        {apodUsuario ? (
                          <div className="space-y-0.5">
                            <p className="font-bold text-slate-800 flex items-center gap-1.5">
                              <UserCheck className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                              {apodUsuario.nombre} {apodUsuario.apellido}
                            </p>
                            <p className="text-xs text-slate-500 flex items-center gap-1">
                              <Phone className="h-3 w-3 text-slate-400" />
                              {apodUsuario.telefono || 'Sin teléfono'} • DNI: {apodUsuario.dni}
                            </p>
                          </div>
                        ) : (
                          <span className="text-xs font-bold text-amber-600 bg-amber-50 px-2 py-1 rounded-lg border border-amber-200">
                            ⚠️ Sin Apoderado
                          </span>
                        )}
                      </td>

                      {/* Acciones */}
                      <td className="p-4 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => handleEditStudent(est)}
                            title="Editar Ficha"
                            className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-blue-600 transition-colors"
                          >
                            <Edit2 className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => handleDeleteStudent(est)}
                            title="Eliminar Matrícula"
                            className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-red-600 transition-colors"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-12 text-center text-slate-500">
            <Users className="h-10 w-10 mx-auto text-slate-300 mb-2" />
            <p className="font-bold text-slate-700">No se encontraron estudiantes matriculados.</p>
            <p className="text-xs text-slate-400 mt-1">Prueba cambiando los filtros o registra uno nuevo.</p>
          </div>
        )}
      </div>

      {/* Modal Principal de Estudiante */}
      <StudentModal
        isOpen={isStudentModalOpen}
        onClose={() => setIsStudentModalOpen(false)}
        onSave={handleSaveStudent}
        currentStudent={currentStudent}
        onOpenQuickCreateParent={handleOpenQuickCreateParent}
      />

      {/* Modal de Creación Rápida de Apoderado (UserModal) */}
      <UserModal
        isOpen={isQuickUserModalOpen}
        onClose={() => {
          setIsQuickUserModalOpen(false)
          setIsStudentModalOpen(true)
        }}
        onSave={handleSaveQuickParent}
        roles={roles}
        lockRole={true}
      />
    </div>
  )
}