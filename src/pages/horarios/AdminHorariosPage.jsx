import { useState, useEffect } from 'react'
import { Calendar, Clock, Plus, Trash2, CheckCircle, AlertCircle, X, BookOpen, AlertTriangle } from 'lucide-react'
import { horariosService } from '../../services/horariosService'
import { cargaAcademicaService } from '../../services/cargaAcademicaService'

const DIAS_SEMANA = [
  { id: 1, nombre: 'Lunes' },
  { id: 2, nombre: 'Martes' },
  { id: 3, nombre: 'Miércoles' },
  { id: 4, nombre: 'Jueves' },
  { id: 5, nombre: 'Viernes' }
]

export default function AdminHorariosPage() {
  const [opciones, setOpciones] = useState({ grados: [], secciones: [] })
  const [loading, setLoading] = useState(true)
  const [message, setMessage] = useState(null)

  // Filtros principales
  const [nivelSeleccionado, setNivelSeleccionado] = useState('INICIAL')
  const [gradoSeleccionado, setGradoSeleccionado] = useState('')
  const [seccionSeleccionada, setSeccionSeleccionada] = useState('')

  // Datos del horario
  const [cursosDisponibles, setCursosDisponibles] = useState([])
  const [horarioActual, setHorarioActual] = useState([])

  // Modal de agregar clase
  const [showAddModal, setShowAddModal] = useState(false)
  const [saving, setSaving] = useState(false)
  
  const [formAsignacionId, setFormAsignacionId] = useState('')
  const [formDia, setFormDia] = useState(1)
  const [formHoraInicio, setFormHoraInicio] = useState('')
  const [formDuracion, setFormDuracion] = useState('45')
  const [formHoraFin, setFormHoraFin] = useState('')

  // Modal eliminar
  const [claseAEliminar, setClaseAEliminar] = useState(null)
  const [deletingId, setDeletingId] = useState(null)

  useEffect(() => {
    cargarCatalogos()
  }, [])

  // Disparador cuando cambia el salón seleccionado
  useEffect(() => {
    if (gradoSeleccionado && seccionSeleccionada) {
      cargarDatosDelSalon(gradoSeleccionado, seccionSeleccionada)
    } else {
      setCursosDisponibles([])
      setHorarioActual([])
    }
  }, [gradoSeleccionado, seccionSeleccionada])

  const cargarCatalogos = async () => {
    try {
      setLoading(true)
      const opts = await cargaAcademicaService.getOpcionesAsignacion()
      setOpciones(opts)
    } catch (err) {
      setMessage({ type: 'error', text: 'Error al cargar grados y secciones.' })
    } finally {
      setLoading(false)
    }
  }

  const cargarDatosDelSalon = async (gradoId, seccionId) => {
    try {
      const [cursos, horario] = await Promise.all([
        horariosService.getCursosPorSalon(gradoId, seccionId),
        horariosService.getHorarioPorSalon(gradoId, seccionId)
      ])
      setCursosDisponibles(cursos)
      setHorarioActual(horario)
    } catch (error) {
      setMessage({ type: 'error', text: error.message })
    }
  }

  // --- Lógica de Filtros (Inicial vs Primaria) ---
  const tieneNombresConAnio = opciones.grados.some((g) => (g.nombre || '').toLowerCase().includes('año'))
  const esGradoInicial = (grado) => {
    const nombre = (grado.nombre || '').toLowerCase()
    if (tieneNombresConAnio) return nombre.includes('año') || nombre.includes('inicial')
    return Number(grado.nivel_id) === 1
  }

  const gradosFiltrados = opciones.grados.filter((g) =>
    nivelSeleccionado === 'INICIAL' ? esGradoInicial(g) : !esGradoInicial(g)
  )

  const seccionA = opciones.secciones.find((s) => s.letra?.toUpperCase() === 'A')
  const seccionB = opciones.secciones.find((s) => s.letra?.toUpperCase() === 'B')
  const seccionesPrimaria = [seccionA, seccionB].filter(Boolean)
  const seccionBaseInicial = opciones.secciones.find((s) => ['ÚNICA', 'UNICA'].includes(s.letra?.toUpperCase())) || seccionA || opciones.secciones[0]

  const handleCambiarNivel = (nivel) => {
    setNivelSeleccionado(nivel)
    setGradoSeleccionado('')
    setSeccionSeleccionada('')
  }

  const handleSeleccionarGrado = (gradoId) => {
    setGradoSeleccionado(gradoId)
    if (nivelSeleccionado === 'INICIAL' && seccionBaseInicial) {
      setSeccionSeleccionada(seccionBaseInicial.id)
    } else {
      setSeccionSeleccionada('') // Obliga a elegir A o B en primaria
    }
  }

  // --- Lógica del Formulario de Tiempos ---
  const calcularHoraFin = (inicio, minutos) => {
    if (!inicio || minutos === 'custom') return ''
    const [h, m] = inicio.split(':').map(Number)
    const date = new Date()
    date.setHours(h, m + Number(minutos), 0)
    return date.toTimeString().slice(0, 5)
  }

  const handleHoraInicioChange = (e) => {
    const inicio = e.target.value
    setFormHoraInicio(inicio)
    if (formDuracion !== 'custom') {
      setFormHoraFin(calcularHoraFin(inicio, formDuracion))
    }
  }

  const handleDuracionChange = (e) => {
    const dur = e.target.value
    setFormDuracion(dur)
    if (dur !== 'custom') {
      setFormHoraFin(calcularHoraFin(formHoraInicio, dur))
    }
  }

  // --- Guardar y Eliminar ---
  const handleGuardarClase = async (e) => {
    e.preventDefault()
    if (!formAsignacionId || !formHoraInicio || !formHoraFin) {
      return setMessage({ type: 'error', text: 'Complete todos los campos del bloque.' })
    }
    
    if (formHoraInicio >= formHoraFin) {
      return setMessage({ type: 'error', text: 'La hora de inicio debe ser menor a la hora de fin.' })
    }

    try {
      setSaving(true)
      setMessage(null)
      
      const trabajadorId = cursosDisponibles.find(c => Number(c.id) === Number(formAsignacionId))?.trabajador_id

      await horariosService.agregarClase({
        asignacion_id: formAsignacionId,
        dia_semana: formDia,
        hora_inicio: formHoraInicio,
        hora_fin: formHoraFin,
        grado_id: gradoSeleccionado,
        seccion_id: seccionSeleccionada,
        trabajador_id: trabajadorId
      })

      setMessage({ type: 'success', text: 'Clase programada exitosamente.' })
      setShowAddModal(false)
      cargarDatosDelSalon(gradoSeleccionado, seccionSeleccionada)
      
      // Limpiar un poco para el siguiente (dejamos el día y la hora fin como nuevo inicio sugerido)
      setFormHoraInicio(formHoraFin)
      if (formDuracion !== 'custom') {
        setFormHoraFin(calcularHoraFin(formHoraFin, formDuracion))
      }
    } catch (error) {
      setMessage({ type: 'error', text: error.message })
    } finally {
      setSaving(false)
    }
  }

  const confirmarEliminacion = async () => {
    if (!claseAEliminar) return
    try {
      setDeletingId(claseAEliminar.id)
      setMessage(null)
      await horariosService.eliminarClase(claseAEliminar.id)
      setMessage({ type: 'success', text: 'Bloque de clase eliminado.' })
      cargarDatosDelSalon(gradoSeleccionado, seccionSeleccionada)
      setClaseAEliminar(null)
    } catch (error) {
      setMessage({ type: 'error', text: error.message })
    } finally {
      setDeletingId(null)
    }
  }

  if (loading) return <div className="p-12 text-center text-slate-500 font-medium text-sm">Cargando módulos...</div>

  const salonActivo = gradoSeleccionado && seccionSeleccionada
  const rangoHorario = nivelSeleccionado === 'INICIAL' ? '08:30 - 13:30' : '08:00 - 14:00'

  return (
    <div className="space-y-6 p-6 max-w-[1400px] mx-auto">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Gestión de Horarios</h1>
          <p className="text-sm text-slate-500">Programa las clases semanales evitando choques de docentes y aulas</p>
        </div>
        {salonActivo && (
          <button onClick={() => setShowAddModal(true)} className="flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-md shadow-blue-600/20 transition-all cursor-pointer">
            <Plus className="h-4 w-4" /> Añadir bloque de clase
          </button>
        )}
      </div>

      {message && (
        <div className={`p-4 rounded-xl flex items-center justify-between gap-3 text-xs font-bold ${message.type === 'success' ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' : 'bg-red-50 text-red-800 border border-red-200'}`}>
          <div className="flex items-center gap-3">
            {message.type === 'success' ? <CheckCircle className="h-5 w-5" /> : <AlertCircle className="h-5 w-5" />}
            {message.text}
          </div>
          <button onClick={() => setMessage(null)}><X className="h-4 w-4 opacity-50 hover:opacity-100 cursor-pointer" /></button>
        </div>
      )}

      {/* PANEL DE SELECCIÓN DE SALÓN */}
      <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs">
        <div className="flex flex-col md:flex-row gap-6">
          {/* Nivel */}
          <div className="flex-shrink-0">
            <label className="block text-[11px] font-bold text-slate-500 uppercase mb-2">1. Nivel Educativo</label>
            <div className="flex bg-slate-100 p-1 rounded-xl w-max">
              <button onClick={() => handleCambiarNivel('INICIAL')} className={`px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${nivelSeleccionado === 'INICIAL' ? 'bg-white shadow-sm text-blue-700' : 'text-slate-500 hover:text-slate-700'}`}>
                Inicial
              </button>
              <button onClick={() => handleCambiarNivel('PRIMARIA')} className={`px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${nivelSeleccionado === 'PRIMARIA' ? 'bg-white shadow-sm text-blue-700' : 'text-slate-500 hover:text-slate-700'}`}>
                Primaria
              </button>
            </div>
          </div>

          {/* Grado */}
          <div className="flex-1">
            <label className="block text-[11px] font-bold text-slate-500 uppercase mb-2">2. Seleccionar Grado</label>
            <div className="flex flex-wrap gap-2">
              {gradosFiltrados.map((g) => (
                <button
                  key={g.id}
                  onClick={() => handleSeleccionarGrado(g.id)}
                  className={`px-4 py-2 rounded-xl border text-xs font-bold transition-all cursor-pointer ${Number(gradoSeleccionado) === Number(g.id) ? 'bg-blue-600 text-white border-blue-600 shadow-xs' : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'}`}
                >
                  {g.nombre}
                </button>
              ))}
            </div>
          </div>

          {/* Sección (Solo Primaria) */}
          {nivelSeleccionado === 'PRIMARIA' && gradoSeleccionado && (
            <div className="flex-shrink-0 pl-6 border-l border-slate-100">
              <label className="block text-[11px] font-bold text-slate-500 uppercase mb-2">3. Sección</label>
              <div className="flex gap-2">
                {seccionesPrimaria.map((sec) => (
                  <button
                    key={sec.id}
                    onClick={() => setSeccionSeleccionada(sec.id)}
                    className={`px-4 py-2 rounded-xl border text-xs font-bold transition-all cursor-pointer ${Number(seccionSeleccionada) === Number(sec.id) ? 'bg-blue-600 text-white border-blue-600 shadow-xs' : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'}`}
                  >
                    {sec.letra}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* CUADRÍCULA DEL HORARIO */}
      {salonActivo ? (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="p-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Calendar className="h-5 w-5 text-blue-600" />
              <h2 className="text-sm font-bold text-slate-900">
                Horario Semanal — Rango oficial: <span className="text-blue-700">{rangoHorario}</span>
              </h2>
            </div>
            <span className="text-xs font-bold text-slate-500 bg-white px-3 py-1 rounded-lg border border-slate-200">
              {horarioActual.length} clases programadas
            </span>
          </div>

          <div className="grid grid-cols-5 divide-x divide-slate-100 min-h-[500px]">
            {DIAS_SEMANA.map((dia) => {
              const clasesDelDia = horarioActual
                .filter(c => Number(c.dia_semana) === dia.id)
                .sort((a, b) => a.hora_inicio.localeCompare(b.hora_inicio))

              return (
                <div key={dia.id} className="bg-white flex flex-col">
                  {/* Cabecera del día */}
                  <div className="p-3 text-center border-b border-slate-100 bg-white sticky top-0">
                    <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">{dia.nombre}</span>
                  </div>
                  
                  {/* Bloques de clase */}
                  <div className="p-2.5 flex-1 flex flex-col gap-2.5 bg-slate-50/30">
                    {clasesDelDia.length === 0 ? (
                      <div className="h-full flex items-center justify-center">
                        <span className="text-[10px] font-medium text-slate-400 text-center px-4">Libre</span>
                      </div>
                    ) : (
                      clasesDelDia.map((clase) => (
                        <div key={clase.id} className="group relative bg-white border border-slate-200 rounded-xl p-3 shadow-sm hover:shadow-md transition-shadow hover:border-blue-300">
                          <div className="flex flex-col gap-1">
                            <span className="text-[11px] font-bold text-slate-900 leading-tight">
                              {clase.profesor_materia_seccion?.materias?.nombre}
                            </span>
                            <div className="flex items-center gap-1 text-[10px] font-semibold text-slate-500">
                              <Clock className="h-3 w-3" />
                              {clase.hora_inicio.slice(0, 5)} - {clase.hora_fin.slice(0, 5)}
                            </div>
                            <span className="text-[10px] text-slate-500 truncate mt-1 pt-1 border-t border-slate-100">
                              Prof. {clase.profesor_materia_seccion?.trabajadores?.usuarios?.nombre.split(' ')[0]} {clase.profesor_materia_seccion?.trabajadores?.usuarios?.apellido.split(' ')[0]}
                            </span>
                          </div>
                          
                          <button
                            onClick={() => setClaseAEliminar(clase)}
                            className="absolute top-2 right-2 p-1.5 bg-red-50 text-red-600 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-100 cursor-pointer"
                            title="Eliminar bloque"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      ) : (
        <div className="bg-slate-50 border border-dashed border-slate-300 rounded-2xl p-12 text-center">
          <BookOpen className="h-10 w-10 text-slate-300 mx-auto mb-3" />
          <h3 className="text-sm font-bold text-slate-700">Seleccione un salón</h3>
          <p className="text-xs text-slate-500 mt-1">Debe elegir el Nivel y Grado para armar el horario.</p>
        </div>
      )}

      {/* MODAL: Añadir Bloque */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-[1px] p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-md w-full overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
              <h3 className="text-sm font-bold text-slate-900">Programar Clase</h3>
              <button onClick={() => setShowAddModal(false)} className="text-slate-400 hover:text-slate-700 cursor-pointer"><X className="h-5 w-5" /></button>
            </div>
            
            <form onSubmit={handleGuardarClase} className="p-5 space-y-4">
              <div>
                <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Materia y Docente</label>
                <select required value={formAsignacionId} onChange={e => setFormAsignacionId(e.target.value)} className="w-full p-2.5 bg-white border border-slate-300 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:border-blue-600">
                  <option value="">Seleccione el curso a programar...</option>
                  {cursosDisponibles.map(c => (
                    <option key={c.id} value={c.id}>
                      {c.materias?.nombre} — Prof. {c.trabajadores?.usuarios?.apellido}
                    </option>
                  ))}
                </select>
                {cursosDisponibles.length === 0 && <p className="text-[10px] text-red-500 mt-1">Este salón no tiene cursos asignados aún.</p>}
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Día de la semana</label>
                <select value={formDia} onChange={e => setFormDia(Number(e.target.value))} className="w-full p-2.5 bg-white border border-slate-300 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:border-blue-600">
                  {DIAS_SEMANA.map(d => <option key={d.id} value={d.id}>{d.nombre}</option>)}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Hora Inicio</label>
                  <input type="time" required value={formHoraInicio} onChange={handleHoraInicioChange} className="w-full p-2.5 bg-white border border-slate-300 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:border-blue-600" />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Duración</label>
                  <select value={formDuracion} onChange={handleDuracionChange} className="w-full p-2.5 bg-white border border-slate-300 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:border-blue-600">
                    <option value="45">45 minutos</option>
                    <option value="90">90 minutos (Bloque doble)</option>
                    <option value="custom">Personalizado</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Hora Fin</label>
                <input type="time" required value={formHoraFin} onChange={e => setFormHoraFin(e.target.value)} readOnly={formDuracion !== 'custom'} className={`w-full p-2.5 border border-slate-300 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:border-blue-600 ${formDuracion !== 'custom' ? 'bg-slate-100 text-slate-600' : 'bg-white'}`} />
              </div>

              <div className="pt-3 border-t border-slate-100 flex justify-end gap-2">
                <button type="button" onClick={() => setShowAddModal(false)} className="px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer">Cancelar</button>
                <button type="submit" disabled={saving || cursosDisponibles.length === 0} className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-md shadow-blue-600/20 disabled:opacity-50 transition-all cursor-pointer">
                  {saving ? 'Guardando...' : 'Guardar Bloque'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Eliminar Bloque */}
      {claseAEliminar && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-[1px] p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-sm w-full p-6 space-y-4">
            <div className="flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-red-50 border border-red-100 text-red-600 flex items-center justify-center shrink-0">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div className="space-y-1">
                <h3 className="text-sm font-bold text-slate-900">¿Eliminar bloque de clase?</h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Se borrará la clase de <span className="font-bold text-slate-900">{claseAEliminar.profesor_materia_seccion?.materias?.nombre}</span> de {claseAEliminar.hora_inicio.slice(0,5)} a {claseAEliminar.hora_fin.slice(0,5)}.
                </p>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button type="button" disabled={Boolean(deletingId)} onClick={() => setClaseAEliminar(null)} className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50 cursor-pointer">Mantener</button>
              <button type="button" disabled={Boolean(deletingId)} onClick={confirmarEliminacion} className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold shadow-sm disabled:opacity-50 cursor-pointer">
                {deletingId ? 'Eliminando...' : 'Eliminar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}