import { useState, useEffect } from 'react'
import {
  X,
  Save,
  User,
  CreditCard,
  Calendar,
  GraduationCap,
  Search,
  UserCheck,
  ShieldCheck,
  ArrowRight,
  Plus,
  AlertCircle,
  Phone,
  Layers
} from 'lucide-react'
import { estudianteService } from '../../services/estudianteService'

export default function StudentModal({
  isOpen,
  onClose,
  onSave,
  currentStudent,
  onOpenQuickCreateParent
}) {
  const [formData, setFormData] = useState({
    dni: '',
    nombre: '',
    apellido: '',
    fecha_nacimiento: '',
    genero: 'MASCULINO',
    grado_id: '',
    apoderado_id: ''
  })

  const [apoderados, setApoderados] = useState([])
  const [grados, setGrados] = useState([])
  const [searchParent, setSearchParent] = useState('')
  const [selectedApoderado, setSelectedApoderado] = useState(null)
  const [seccionInfo, setSeccionInfo] = useState(null)
  const [seccionError, setSeccionError] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const getUsuario = (apod) => {
    if (!apod) return null
    if (Array.isArray(apod.usuarios)) return apod.usuarios[0] || null
    if (apod.usuarios && typeof apod.usuarios === 'object') return apod.usuarios
    return apod
  }

  useEffect(() => {
    if (isOpen) {
      cargarCatalogos()
    }
  }, [isOpen])

  const cargarCatalogos = async () => {
    try {
      const apodData = await estudianteService.getApoderados().catch((err) => {
        console.error('❌ Error al consultar getApoderados():', err)
        return []
      })

      const gradData = await estudianteService.getGrados().catch((err) => {
        console.error('❌ Error al consultar getGrados():', err)
        return []
      })

      setApoderados(apodData || [])
      setGrados(gradData || [])
    } catch (err) {
      console.error('❌ Error general al cargar catálogos:', err)
    }
  }

  useEffect(() => {
    if (currentStudent) {
      setFormData({
        dni: currentStudent.dni || '',
        nombre: currentStudent.nombre || '',
        apellido: currentStudent.apellido || '',
        fecha_nacimiento: currentStudent.fecha_nacimiento || '',
        genero: currentStudent.genero || 'MASCULINO',
        grado_id: currentStudent.grado_id || '',
        apoderado_id: currentStudent.apoderado_id || ''
      })

      if (currentStudent.apoderados) {
        setSelectedApoderado(currentStudent.apoderados)
      } else {
        setSelectedApoderado(null)
      }
    } else {
      setFormData({
        dni: '',
        nombre: '',
        apellido: '',
        fecha_nacimiento: '',
        genero: 'MASCULINO',
        grado_id: grados[0]?.id || '',
        apoderado_id: ''
      })
      setSelectedApoderado(null)
    }
    setSearchParent('')
    setError('')
  }, [currentStudent, isOpen, grados])

  // Consultar sección automática disponible cuando cambia el grado
  useEffect(() => {
    let activo = true
    const verificarSeccion = async () => {
      if (!isOpen || !formData.grado_id) {
        setSeccionInfo(null)
        setSeccionError('')
        return
      }

      // Si estamos editando y mantiene su mismo grado con sección ya asignada
      if (
        currentStudent &&
        Number(currentStudent.grado_id) === Number(formData.grado_id) &&
        currentStudent.secciones?.letra
      ) {
        setSeccionInfo({
          letra: currentStudent.secciones.letra,
          esActual: true
        })
        setSeccionError('')
        return
      }

      try {
        setSeccionError('')
        const disp = await estudianteService.calcularSeccionDisponible(
          formData.grado_id,
          currentStudent?.id || null
        )
        if (activo) setSeccionInfo(disp)
      } catch (err) {
        if (activo) {
          setSeccionInfo(null)
          setSeccionError(err.message)
        }
      }
    }

    verificarSeccion()
    return () => {
      activo = false
    }
  }, [formData.grado_id, isOpen, currentStudent])

  if (!isOpen) return null

  const apoderadosFiltrados = apoderados.filter((apod) => {
    const u = getUsuario(apod)
    if (!searchParent.trim()) return true
    const busqueda = searchParent.toLowerCase().trim()
    const nombreCompleto = `${u?.nombre || ''} ${u?.apellido || ''}`.toLowerCase()
    const dniStr = (u?.dni || '').toString()
    return dniStr.includes(busqueda) || nombreCompleto.includes(busqueda)
  })

  const handleSelectApoderado = (apod) => {
    setSelectedApoderado(apod)
    setFormData((prev) => ({ ...prev, apoderado_id: apod.id }))
    setSearchParent('')
  }

  const handleClearApoderado = () => {
    setSelectedApoderado(null)
    setFormData((prev) => ({ ...prev, apoderado_id: '' }))
  }

  const calcularEdad = (fecha) => {
    if (!fecha) return null
    const dob = new Date(fecha)
    const today = new Date()
    let age = today.getFullYear() - dob.getFullYear()
    const monthDiff = today.getMonth() - dob.getMonth()
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < dob.getDate())) {
      age--
    }
    return age >= 0 ? age : null
  }

  const edadAlumno = calcularEdad(formData.fecha_nacimiento)
  const gradoSeleccionadoObj = grados.find((g) => Number(g.id) === Number(formData.grado_id))
  const uSelected = getUsuario(selectedApoderado)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    if (formData.dni.length !== 8) {
      setError('El DNI del estudiante debe tener exactamente 8 dígitos.')
      return
    }

    if (!formData.apoderado_id) {
      setError('⚠️ Es obligatorio vincular un Apoderado/Padre de familia para matricular al estudiante.')
      return
    }

    if (seccionError) {
      setError(seccionError)
      return
    }

    try {
      setLoading(true)
      await onSave(formData)
      onClose()
    } catch (err) {
      console.error(err)
      setError(err.message || 'Error al guardar la matrícula del estudiante.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
      <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl border border-slate-200">
        
        {/* Cabecera */}
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2">
            <div className="rounded-xl bg-blue-100 p-2 text-blue-600">
              <GraduationCap className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-900">
                {currentStudent ? 'Editar Ficha de Estudiante' : 'Matricular Nuevo Estudiante'}
              </h2>
              <p className="text-xs text-slate-500">Registro académico y vinculación familiar</p>
            </div>
          </div>
          <button
            onClick={onClose}
            type="button"
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {error && (
          <div className="mt-4 flex items-center gap-2 rounded-xl bg-red-50 p-3 text-sm font-medium text-red-600 border border-red-200">
            <AlertCircle className="h-5 w-5 shrink-0 text-red-500" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} autoComplete="off" className="mt-4 space-y-5">
          
          {/* SECCIÓN 1: DATOS BÁSICOS DEL ESTUDIANTE */}
          <div className="space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              1. Información Personal del Alumno
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* DNI */}
              <div>
                <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-slate-700">
                  DNI del Estudiante *
                </label>
                <div className="relative">
                  <input
                    type="text"
                    required
                    maxLength={8}
                    value={formData.dni}
                    onChange={(e) => setFormData({ ...formData, dni: e.target.value.replace(/\D/g, '') })}
                    placeholder="78945612"
                    className="w-full rounded-xl bg-slate-50 border border-slate-300 p-3 pl-10 text-slate-900 focus:bg-white focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 focus:outline-none transition-all font-medium text-sm"
                  />
                  <CreditCard className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                </div>
              </div>

              {/* Grado */}
              <div>
                <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-slate-700">
                  Grado de Matrícula *
                </label>
                <div className="relative">
                  <select
                    required
                    value={formData.grado_id}
                    onChange={(e) => setFormData({ ...formData, grado_id: e.target.value })}
                    className="w-full rounded-xl bg-slate-50 border border-slate-300 p-3 pl-10 text-slate-900 focus:bg-white focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 focus:outline-none transition-all font-medium text-sm appearance-none"
                  >
                    <option value="" disabled>Selecciona un grado</option>
                    {grados.map((gra) => (
                      <option key={gra.id} value={gra.id}>
                        {gra.nombre} {gra.niveles_educativos?.nombre ? `(${gra.niveles_educativos.nombre})` : ''}
                      </option>
                    ))}
                  </select>
                  <GraduationCap className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                </div>

                {/* Indicador de Sección Automática */}
                {seccionInfo && (
                  <p className="mt-1.5 flex items-center gap-1.5 text-[11px] font-bold text-blue-700 bg-blue-50 px-2.5 py-1 rounded-lg border border-blue-200">
                    <Layers className="h-3.5 w-3.5 shrink-0" />
                    {seccionInfo.esActual
                      ? `Sección asignada: "${seccionInfo.letra}"`
                      : `Sección automática: "${seccionInfo.letra}" (${seccionInfo.ocupados}/${seccionInfo.limite} cupos)`}
                  </p>
                )}
                {seccionError && (
                  <p className="mt-1.5 text-[11px] font-bold text-red-600 bg-red-50 px-2.5 py-1 rounded-lg border border-red-200">
                    {seccionError}
                  </p>
                )}
              </div>
            </div>

            {/* Nombres y Apellidos */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-slate-700">
                  Nombres *
                </label>
                <div className="relative">
                  <input
                    type="text"
                    required
                    value={formData.nombre}
                    onChange={(e) => setFormData({ ...formData, nombre: e.target.value })}
                    placeholder="ej: Lucas Mateo"
                    className="w-full rounded-xl bg-slate-50 border border-slate-300 p-3 pl-10 text-slate-900 focus:bg-white focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 focus:outline-none transition-all font-medium text-sm"
                  />
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-slate-700">
                  Apellidos *
                </label>
                <div className="relative">
                  <input
                    type="text"
                    required
                    value={formData.apellido}
                    onChange={(e) => setFormData({ ...formData, apellido: e.target.value })}
                    placeholder="ej: Loja Gómez"
                    className="w-full rounded-xl bg-slate-50 border border-slate-300 p-3 pl-10 text-slate-900 focus:bg-white focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 focus:outline-none transition-all font-medium text-sm"
                  />
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                </div>
              </div>
            </div>

            {/* Fecha de Nacimiento y Género */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-slate-700">
                  Fecha de Nacimiento
                </label>
                <div className="relative">
                  <input
                    type="date"
                    value={formData.fecha_nacimiento}
                    onChange={(e) => setFormData({ ...formData, fecha_nacimiento: e.target.value })}
                    className="w-full rounded-xl bg-slate-50 border border-slate-300 p-3 pl-10 text-slate-900 focus:bg-white focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 focus:outline-none transition-all font-medium text-sm"
                  />
                  <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-slate-700">
                  Género
                </label>
                <select
                  value={formData.genero}
                  onChange={(e) => setFormData({ ...formData, genero: e.target.value })}
                  className="w-full rounded-xl bg-slate-50 border border-slate-300 p-3 text-slate-900 focus:bg-white focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 focus:outline-none transition-all font-medium text-sm"
                >
                  <option value="MASCULINO">Masculino</option>
                  <option value="FEMENINO">Femenino</option>
                </select>
              </div>
            </div>
          </div>

          <hr className="border-slate-100" />

          {/* SECCIÓN 2: VINCULACIÓN DE APODERADO */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                2. Apoderado / Padre de Familia Responsable *
              </h3>
              {onOpenQuickCreateParent && !selectedApoderado && (
                <button
                  type="button"
                  onClick={onOpenQuickCreateParent}
                  className="flex items-center gap-1 text-xs font-bold text-blue-600 hover:text-blue-800 transition-colors"
                >
                  <Plus className="h-3.5 w-3.5" /> Crear Nuevo Apoderado
                </button>
              )}
            </div>

            {!selectedApoderado ? (
              <div className="space-y-2">
                <div className="relative">
                  <input
                    type="text"
                    value={searchParent}
                    onChange={(e) => setSearchParent(e.target.value)}
                    placeholder="Filtrar apoderado por Nombre, Apellido o DNI..."
                    className="w-full rounded-xl bg-blue-50/50 border border-blue-200 p-3 pl-10 text-slate-900 placeholder-slate-400 focus:bg-white focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 focus:outline-none transition-all text-sm font-medium"
                  />
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-blue-500" />
                </div>

                <div className="max-h-48 overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-md divide-y divide-slate-100">
                  {apoderadosFiltrados.length > 0 ? (
                    apoderadosFiltrados.map((apod) => {
                      const u = getUsuario(apod)
                      return (
                        <div
                          key={apod.id}
                          onClick={() => handleSelectApoderado(apod)}
                          className="flex items-center justify-between p-3 hover:bg-blue-50 cursor-pointer transition-colors"
                        >
                          <div className="flex items-center gap-2.5">
                            <UserCheck className="h-4 w-4 text-emerald-600 shrink-0" />
                            <div>
                              <p className="text-sm font-bold text-slate-800">
                                {u?.nombre} {u?.apellido}
                              </p>
                              <p className="text-xs text-slate-500">
                                DNI: {u?.dni || 'Sin DNI'} {u?.telefono ? `• Tel: ${u?.telefono}` : ''}
                              </p>
                            </div>
                          </div>
                          <span className="text-xs font-bold text-blue-600 bg-blue-100 px-2.5 py-1 rounded-lg">
                            Seleccionar
                          </span>
                        </div>
                      )
                    })
                  ) : (
                    <div className="p-4 text-center text-xs font-medium text-slate-500">
                      No hay apoderados registrados o no coinciden con el criterio de búsqueda.
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-between rounded-xl bg-emerald-50/80 border border-emerald-200 p-3.5">
                <div className="flex items-center gap-3">
                  <div className="rounded-xl bg-emerald-600 p-2 text-white shadow-md shadow-emerald-600/20">
                    <ShieldCheck className="h-5 w-5" />
                  </div>
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-md">
                      Apoderado Asignado
                    </span>
                    <h4 className="text-sm font-bold text-slate-900 mt-0.5">
                      {uSelected?.nombre} {uSelected?.apellido}
                    </h4>
                    <p className="text-xs text-slate-600">
                      DNI: {uSelected?.dni} • Tel: {uSelected?.telefono || 'Sin teléfono'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleClearApoderado}
                  className="text-xs font-bold text-slate-500 hover:text-red-600 bg-white border border-slate-200 hover:border-red-200 px-3 py-1.5 rounded-lg transition-all"
                >
                  Cambiar
                </button>
              </div>
            )}
          </div>

          {/* SECCIÓN 3: CARD VISUAL DE VINCULACIÓN */}
          {formData.nombre && formData.apellido && selectedApoderado && (
            <div className="mt-4 rounded-2xl bg-linear-to-r from-blue-50 via-slate-50 to-emerald-50 p-4 border border-slate-200/80 shadow-inner">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 text-center mb-3">
                Vista Previa de Vinculación Familiar
              </p>

              <div className="flex items-center justify-between gap-2">
                <div className="flex-1 rounded-xl bg-white p-3 shadow-sm border border-slate-200 text-center">
                  <div className="mx-auto flex h-9 w-9 items-center justify-center rounded-full bg-blue-100 text-blue-600 mb-1">
                    <User className="h-5 w-5" />
                  </div>
                  <p className="text-xs font-bold text-slate-900 line-clamp-1">
                    {formData.nombre} {formData.apellido}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {edadAlumno !== null ? `${edadAlumno} años` : 'Edad no def.'} •{' '}
                    {gradoSeleccionadoObj?.nombre || 'Grado sin def.'}
                    {seccionInfo?.letra ? ` - Sec. ${seccionInfo.letra}` : ''}
                  </p>
                </div>

                <div className="flex flex-col items-center justify-center px-1">
                  <span className="text-[9px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                    Hijo / Carga
                  </span>
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-600 text-white shadow-lg shadow-blue-600/30 animate-pulse">
                    <ArrowRight className="h-4 w-4" />
                  </div>
                </div>

                <div className="flex-1 rounded-xl bg-white p-3 shadow-sm border border-slate-200 text-center">
                  <div className="mx-auto flex h-9 w-9 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 mb-1">
                    <ShieldCheck className="h-5 w-5" />
                  </div>
                  <p className="text-xs font-bold text-slate-900 line-clamp-1">
                    {uSelected?.nombre} {uSelected?.apellido}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5 flex items-center justify-center gap-1">
                    <Phone className="h-3 w-3 text-slate-400 inline" />
                    {uSelected?.telefono || 'S/T'}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Botones de Acción */}
          <div className="mt-6 flex justify-end gap-3 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={loading || !formData.apoderado_id || Boolean(seccionError)}
              className="flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-bold text-white shadow-lg shadow-blue-600/30 hover:bg-blue-700 transition-all disabled:opacity-50"
            >
              <Save className="h-4 w-4" />
              {loading ? 'Guardando...' : 'Confirmar Matrícula'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}