import { useState, useEffect, useMemo } from 'react'
import { Calendar, Clock, Plus, Trash2, CheckCircle, AlertCircle, X, BookOpen, AlertTriangle, Coffee } from 'lucide-react'
import { horariosService } from '../../services/horariosService'
import { cargaAcademicaService } from '../../services/cargaAcademicaService'

const DIAS_SEMANA = [
  { id: 1, nombre: 'Lunes' },
  { id: 2, nombre: 'Martes' },
  { id: 3, nombre: 'Miércoles' },
  { id: 4, nombre: 'Jueves' },
  { id: 5, nombre: 'Viernes' }
]

const PALETA_CURSOS = [
  { card: 'bg-blue-50/90 border-blue-200 text-blue-950', badge: 'bg-blue-600 text-white', sub: 'text-blue-700' },
  { card: 'bg-emerald-50/90 border-emerald-200 text-emerald-950', badge: 'bg-emerald-600 text-white', sub: 'text-emerald-700' },
  { card: 'bg-violet-50/90 border-violet-200 text-violet-950', badge: 'bg-violet-600 text-white', sub: 'text-violet-700' },
  { card: 'bg-amber-50/90 border-amber-200 text-amber-950', badge: 'bg-amber-600 text-white', sub: 'text-amber-700' },
  { card: 'bg-rose-50/90 border-rose-200 text-rose-950', badge: 'bg-rose-600 text-white', sub: 'text-rose-700' },
  { card: 'bg-cyan-50/90 border-cyan-200 text-cyan-950', badge: 'bg-cyan-600 text-white', sub: 'text-cyan-700' },
  { card: 'bg-indigo-50/90 border-indigo-200 text-indigo-950', badge: 'bg-indigo-600 text-white', sub: 'text-indigo-700' },
  { card: 'bg-orange-50/90 border-orange-200 text-orange-950', badge: 'bg-orange-600 text-white', sub: 'text-orange-700' },
  { card: 'bg-teal-50/90 border-teal-200 text-teal-950', badge: 'bg-teal-600 text-white', sub: 'text-teal-700' }
]

function getColorCurso(materiaId, materiaNombre = '') {
  const clave = Number(materiaId) || [...materiaNombre].reduce((acc, ch) => acc + ch.charCodeAt(0), 0)
  return PALETA_CURSOS[Math.abs(clave) % PALETA_CURSOS.length]
}

const horaAMinutos = (hhmm) => {
  const [h, m] = (hhmm || '00:00').slice(0, 5).split(':').map(Number)
  return h * 60 + m
}

function construirGrillaAtomica(bloques) {
  if (!bloques || bloques.length === 0) return []

  const puntosSet = new Set()
  for (const b of bloques) {
    puntosSet.add((b.hora_inicio || '').slice(0, 5))
    puntosSet.add((b.hora_fin || '').slice(0, 5))
  }

  const puntos = Array.from(puntosSet).sort((a, b) => a.localeCompare(b))
  const filas = []

  for (let i = 0; i < puntos.length - 1; i++) {
    const ini = puntos[i]
    const fin = puntos[i + 1]
    const duracionMin = horaAMinutos(fin) - horaAMinutos(ini)

    const hayClaseEnIntervalo = bloques.some((b) => {
      const bIni = (b.hora_inicio || '').slice(0, 5)
      const bFin = (b.hora_fin || '').slice(0, 5)
      return bIni < fin && bFin > ini
    })

    if (hayClaseEnIntervalo) {
      filas.push({
        tipo: 'CLASE',
        key: `${ini}-${fin}`,
        inicio: ini,
        fin
      })
    } else if (duracionMin >= 15) {
      filas.push({
        tipo: 'RECREO',
        key: `recreo-${ini}-${fin}`,
        inicio: ini,
        fin,
        minutos: duracionMin
      })
    }
  }

  return filas
}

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
  const [formDuracion, setFormDuracion] = useState('50')
  const [formHoraFin, setFormHoraFin] = useState('')

  // Modal eliminar
  const [claseAEliminar, setClaseAEliminar] = useState(null)
  const [deletingId, setDeletingId] = useState(null)

  useEffect(() => {
    cargarCatalogos()
  }, [])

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
      setSeccionSeleccionada('')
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

  const filasHorarias = useMemo(() => construirGrillaAtomica(horarioActual), [horarioActual])

  const cursosUnicos = useMemo(() => {
    return Array.from(
      new Map(
        horarioActual.map((b) => {
          const mat = b.profesor_materia_seccion?.materias
          const id = mat?.id || b.profesor_materia_seccion?.materia_id || mat?.nombre
          return [id, { id, nombre: mat?.nombre || 'Curso' }]
        })
      ).values()
    )
  }, [horarioActual])

  if (loading) return <div className="p-12 text-center text-slate-500 font-medium text-sm">Cargando módulos...</div>

  const salonActivo = gradoSeleccionado && seccionSeleccionada
  const rangoHorario = nivelSeleccionado === 'INICIAL' ? '08:30 - 13:30' : '08:00 - 14:00'

  // Control de celdas ocupadas por rowSpan en cada día
  const celdasOcupadas = new Set()

  return (
    <div className="space-y-6 p-6 max-w-350 mx-auto">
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

      {/* PANEL DE SELECCIÓN DE SALÓN (VERTICAL 1 -> 2 -> 3) */}
      <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs space-y-4">
        {/* 1. Nivel Educativo */}
        <div>
          <label className="block text-[11px] font-bold text-slate-500 uppercase mb-2">
            1. Nivel Educativo
          </label>
          <div className="flex bg-slate-100 p-1 rounded-xl w-max">
            <button
              onClick={() => handleCambiarNivel('INICIAL')}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                nivelSeleccionado === 'INICIAL'
                  ? 'bg-white shadow-sm text-blue-700'
                  : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              Inicial
            </button>
            <button
              onClick={() => handleCambiarNivel('PRIMARIA')}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                nivelSeleccionado === 'PRIMARIA'
                  ? 'bg-white shadow-sm text-blue-700'
                  : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              Primaria
            </button>
          </div>
        </div>

        {/* 2. Seleccionar Grado */}
        <div className="pt-4 border-t border-slate-100">
          <label className="block text-[11px] font-bold text-slate-500 uppercase mb-2">
            2. Seleccionar Grado
          </label>
          <div className="flex flex-wrap gap-2">
            {gradosFiltrados.map((g) => (
              <button
                key={g.id}
                onClick={() => handleSeleccionarGrado(g.id)}
                className={`px-4 py-2 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                  Number(gradoSeleccionado) === Number(g.id)
                    ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {g.nombre}
              </button>
            ))}
          </div>
        </div>

        {/* 3. Sección */}
        {gradoSeleccionado && (
          <div className="pt-4 border-t border-slate-100">
            <label className="block text-[11px] font-bold text-slate-500 uppercase mb-2">
              3. Sección
            </label>
            {nivelSeleccionado === 'INICIAL' ? (
              <span className="inline-flex items-center px-3.5 py-2 rounded-xl bg-blue-50 border border-blue-200 text-xs font-bold text-blue-700">
                Sección Única
              </span>
            ) : (
              <div className="flex flex-wrap gap-2">
                {seccionesPrimaria.map((sec) => (
                  <button
                    key={sec.id}
                    onClick={() => setSeccionSeleccionada(sec.id)}
                    className={`px-4 py-2 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                      Number(seccionSeleccionada) === Number(sec.id)
                        ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    Sección {sec.letra}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* CUADRÍCULA DEL HORARIO CON EJE DE HORAS, COLORES Y BLOQUES DOBLES */}
      {salonActivo ? (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="p-4 bg-slate-50 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Calendar className="h-5 w-5 text-blue-600" />
              <h2 className="text-sm font-bold text-slate-900">
                Horario Semanal — Rango oficial: <span className="text-blue-700">{rangoHorario}</span>
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {cursosUnicos.map((curso) => {
                const color = getColorCurso(curso.id, curso.nombre)
                return (
                  <span
                    key={curso.id}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-bold ${color.card}`}
                  >
                    <span className={`w-2 h-2 rounded-full ${color.badge}`} />
                    {curso.nombre}
                  </span>
                )
              })}

              <span className="text-xs font-bold text-slate-500 bg-white px-3 py-1 rounded-lg border border-slate-200">
                {horarioActual.length} clases programadas
              </span>
            </div>
          </div>

          {filasHorarias.length === 0 ? (
            <div className="p-16 text-center text-slate-400">
              <Clock className="h-10 w-10 mx-auto text-slate-300 mb-2" />
              <p className="text-sm font-bold text-slate-600">Este salón aún no tiene bloques programados</p>
              <p className="text-xs mt-1">Haz clic en &ldquo;Añadir bloque de clase&rdquo; para comenzar a armar su horario.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-205 border-collapse">
                <thead>
                  <tr className="bg-white border-b border-slate-200">
                    <th className="w-28 p-3 text-center text-[11px] font-extrabold text-slate-500 uppercase tracking-wider border-r border-slate-200 bg-slate-50/70">
                      Hora
                    </th>
                    {DIAS_SEMANA.map((dia) => (
                      <th
                        key={dia.id}
                        className="p-3 text-center text-xs font-bold text-slate-700 uppercase tracking-wider border-r last:border-r-0 border-slate-100"
                      >
                        {dia.nombre}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filasHorarias.map((fila, rowIdx) => {
                    if (fila.tipo === 'RECREO') {
                      return (
                        <tr key={fila.key} className="bg-amber-50/70 border-y border-amber-200/70">
                          <td className="p-2.5 text-center border-r border-amber-200/70 bg-amber-100/50">
                            <span className="block text-[11px] font-extrabold text-amber-900">{fila.inicio}</span>
                            <span className="block text-[10px] font-semibold text-amber-700">{fila.fin}</span>
                          </td>
                          <td colSpan={5} className="p-2.5 text-center">
                            <div className="inline-flex items-center gap-2 text-xs font-extrabold text-amber-800 tracking-wide">
                              <Coffee className="h-4 w-4 text-amber-600" />
                              <span>RECREO / LONCHERA</span>
                              <span className="text-[11px] font-semibold text-amber-700">
                                ({fila.inicio} – {fila.fin} • {fila.minutos} min)
                              </span>
                            </div>
                          </td>
                        </tr>
                      )
                    }

                    return (
                      <tr key={fila.key} className="h-24">
                        {/* Eje izquierdo de hora */}
                        <td className="p-3 text-center border-r border-slate-200 bg-slate-50/60 align-middle">
                          <span className="block text-xs font-extrabold text-slate-800">{fila.inicio}</span>
                          <span className="block text-[10px] font-bold text-slate-400 my-0.5">a</span>
                          <span className="block text-xs font-bold text-slate-600">{fila.fin}</span>
                        </td>

                        {/* Celdas de Lunes a Viernes */}
                        {DIAS_SEMANA.map((dia) => {
                          const cellKey = `${dia.id}-${rowIdx}`
                          if (celdasOcupadas.has(cellKey)) {
                            return null
                          }

                          const claseQueInicia = horarioActual.find((c) => {
                            if (Number(c.dia_semana) !== dia.id) return false
                            const cIni = (c.hora_inicio || '').slice(0, 5)
                            const cFin = (c.hora_fin || '').slice(0, 5)
                            return cIni <= fila.inicio && cFin >= fila.fin
                          })

                          if (!claseQueInicia) {
                            return (
                              <td
                                key={dia.id}
                                className="p-2 border-r last:border-r-0 border-slate-100 bg-slate-50/20 min-w-40 align-stretch"
                              >
                                <div className="h-full min-h-20.5 rounded-xl border border-dashed border-slate-200/80 flex items-center justify-center">
                                  <span className="text-[10px] font-medium text-slate-300">Libre</span>
                                </div>
                              </td>
                            )
                          }

                          // Calcular cuántas filas consecutivas abarca este bloque (ej. bloques dobles)
                          const cFin = (claseQueInicia.hora_fin || '').slice(0, 5)
                          let spanCount = 1
                          for (let nextIdx = rowIdx + 1; nextIdx < filasHorarias.length; nextIdx++) {
                            const nextFila = filasHorarias[nextIdx]
                            if (nextFila.tipo !== 'CLASE') break
                            if (nextFila.fin <= cFin) {
                              spanCount++
                              celdasOcupadas.add(`${dia.id}-${nextIdx}`)
                            } else {
                              break
                            }
                          }

                          const pms = claseQueInicia.profesor_materia_seccion
                          const materiaNombre = pms?.materias?.nombre || 'Curso'
                          const materiaId = pms?.materias?.id || pms?.materia_id
                          const color = getColorCurso(materiaId, materiaNombre)

                          return (
                            <td
                              key={dia.id}
                              rowSpan={spanCount}
                              className="p-2 border-r last:border-r-0 border-slate-100 bg-slate-50/20 min-w-38.75 align-top"
                            >
                              <div
                                style={{ minHeight: spanCount > 1 ? `${spanCount * 96 - 16}px` : '82px' }}
                                className={`group relative rounded-xl border p-3 shadow-2xs hover:shadow-md transition-all flex flex-col justify-between ${color.card}`}
                              >
                                <div className="flex flex-col gap-1">
                                  <span className="text-xs font-extrabold leading-tight pr-5">
                                    {materiaNombre}
                                  </span>
                                  <div className={`flex items-center gap-1 text-[11px] font-semibold ${color.sub}`}>
                                    <Clock className="h-3 w-3 shrink-0" />
                                    {claseQueInicia.hora_inicio.slice(0, 5)} - {claseQueInicia.hora_fin.slice(0, 5)}
                                  </div>
                                </div>

                                <span className="text-[11px] font-bold opacity-85 truncate mt-2 pt-1.5 border-t border-black/10">
                                  Prof. {pms?.trabajadores?.usuarios?.nombre?.split(' ')[0]}{' '}
                                  {pms?.trabajadores?.usuarios?.apellido?.split(' ')[0]}
                                </span>

                                <button
                                  onClick={() => setClaseAEliminar(claseQueInicia)}
                                  className="absolute top-2 right-2 p-1.5 bg-white/90 text-red-600 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-50 shadow-xs cursor-pointer"
                                  title="Eliminar bloque"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </td>
                          )
                        })}
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : (
        <div className="bg-slate-50 border border-dashed border-slate-300 rounded-2xl p-12 text-center">
          <BookOpen className="h-10 w-10 text-slate-300 mx-auto mb-3" />
          <h3 className="text-sm font-bold text-slate-700">Seleccione un salón</h3>
          <p className="text-xs text-slate-500 mt-1">Debe elegir el Nivel y Grado para armar o ver el horario.</p>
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
                    <option value="50">50 minutos</option>
                    <option value="90">90 minutos (Bloque doble)</option>
                    <option value="100">100 minutos (Bloque doble)</option>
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