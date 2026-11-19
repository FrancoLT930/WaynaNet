import { useState, useEffect } from 'react'
import { Calendar, Clock, AlertCircle, GraduationCap, BookOpen } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { horariosService } from '../../services/horariosService'

const DIAS_SEMANA = [
  { id: 1, nombre: 'Lunes', corto: 'Lun' },
  { id: 2, nombre: 'Martes', corto: 'Mar' },
  { id: 3, nombre: 'Miércoles', corto: 'Mié' },
  { id: 4, nombre: 'Jueves', corto: 'Jue' },
  { id: 5, nombre: 'Viernes', corto: 'Vie' }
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

export default function MiHorarioPage() {
  const { profile } = useAuth()
  const rol = (profile?.roles?.nombre || '').toUpperCase()

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  // Para PROFESOR
  const [horarioDocente, setHorarioDocente] = useState([])

  // Para PADRE
  const [hijosData, setHijosData] = useState([])
  const [hijoActivoIndex, setHijoActivoIndex] = useState(0)

  const hoyDiaSemana = new Date().getDay() // 1 = Lunes ... 5 = Viernes

  useEffect(() => {
    if (!profile?.id) return
    cargarHorario()
  }, [profile?.id, rol])

  const cargarHorario = async () => {
    try {
      setLoading(true)
      setError(null)

      if (rol === 'PROFESOR') {
        const data = await horariosService.getHorarioPorUsuarioDocente(profile.id)
        setHorarioDocente(data)
      } else if (rol === 'PADRE') {
        const hijos = await horariosService.getHijosYHorariosPorApoderado(profile.id)
        setHijosData(hijos)
        setHijoActivoIndex(0)
      }
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return <div className="p-12 text-center text-slate-500 font-medium text-sm">Cargando horario semanal...</div>
  }

  const hijoSeleccionado = rol === 'PADRE' ? hijosData[hijoActivoIndex] : null
  const bloquesActivos = rol === 'PROFESOR' ? horarioDocente : (hijoSeleccionado?.horario || [])

  // Extraer lista única de cursos para la leyenda de colores
  const cursosUnicos = Array.from(
    new Map(
      bloquesActivos.map((b) => {
        const mat = b.profesor_materia_seccion?.materias
        const id = mat?.id || b.profesor_materia_seccion?.materia_id || mat?.nombre
        return [id, { id, nombre: mat?.nombre || 'Curso' }]
      })
    ).values()
  )

  return (
    <div className="space-y-6 p-6 max-w-350 mx-auto">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Mi Horario</h1>
          <p className="text-sm text-slate-500">
            {rol === 'PROFESOR'
              ? 'Distribución semanal de tus cursos y salones asignados'
              : 'Horario semanal de clases programadas'}
          </p>
        </div>

        {/* Selector de hijo si el apoderado tiene más de uno */}
        {rol === 'PADRE' && hijosData.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            {hijosData.map((hijo, idx) => (
              <button
                key={hijo.estudiante_id}
                onClick={() => setHijoActivoIndex(idx)}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                  idx === hijoActivoIndex
                    ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                <GraduationCap className="h-4 w-4" />
                <span>{hijo.nombreCompleto}</span>
                <span className={`text-[10px] px-2 py-0.5 rounded-md ${idx === hijoActivoIndex ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'}`}>
                  {hijo.gradoNombre}{hijo.seccionLetra && !hijo.gradoNombre.toLowerCase().includes('año') ? ` - ${hijo.seccionLetra}` : ''}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-50 text-red-800 border border-red-200 flex items-center gap-3 text-xs font-bold">
          <AlertCircle className="h-5 w-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {rol === 'PADRE' && hijosData.length === 0 && !error ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center">
          <BookOpen className="h-10 w-10 text-slate-300 mx-auto mb-3" />
          <h3 className="text-sm font-bold text-slate-800">Sin estudiantes vinculados</h3>
          <p className="text-xs text-slate-500 mt-1">No se encontraron estudiantes matriculados asociados a tu cuenta de apoderado.</p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          {/* Barra superior con resumen y leyenda de colores */}
          <div className="p-4 bg-slate-50/80 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Calendar className="h-5 w-5 text-blue-600" />
              <span className="text-sm font-bold text-slate-900">
                {rol === 'PADRE' && hijoSeleccionado
                  ? `${hijoSeleccionado.nombreCompleto} — ${hijoSeleccionado.gradoNombre}${
                      hijoSeleccionado.seccionLetra && !hijoSeleccionado.gradoNombre.toLowerCase().includes('año')
                        ? ` (Sección ${hijoSeleccionado.seccionLetra})`
                        : ''
                    }`
                  : 'Semana Académica (Lunes a Viernes)'}
              </span>
            </div>

            {cursosUnicos.length > 0 && (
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
              </div>
            )}
          </div>

          {/* Cuadrícula de Lunes a Viernes */}
          <div className="grid grid-cols-1 md:grid-cols-5 divide-y md:divide-y-0 md:divide-x divide-slate-100 min-h-120">
            {DIAS_SEMANA.map((dia) => {
              const esHoy = hoyDiaSemana === dia.id
              const clasesDelDia = bloquesActivos
                .filter((c) => Number(c.dia_semana) === dia.id)
                .sort((a, b) => a.hora_inicio.localeCompare(b.hora_inicio))

              return (
                <div key={dia.id} className="flex flex-col bg-white">
                  {/* Cabecera del día */}
                  <div className="p-3 border-b border-slate-100 flex items-center justify-center">
                    <span
                      className={`px-3.5 py-1 rounded-lg text-xs font-bold tracking-wide ${
                        esHoy ? 'bg-indigo-100 text-indigo-700' : 'text-slate-700'
                      }`}
                    >
                      {dia.nombre}
                    </span>
                  </div>

                  {/* Tarjetas de clase */}
                  <div className="p-3 flex-1 flex flex-col gap-3 bg-slate-50/30">
                    {clasesDelDia.length === 0 ? (
                      <div className="flex-1 flex items-center justify-center py-8">
                        <span className="text-xs font-medium text-slate-400">Sin clases</span>
                      </div>
                    ) : (
                      clasesDelDia.map((clase) => {
                        const pms = clase.profesor_materia_seccion
                        const materiaNombre = pms?.materias?.nombre || 'Curso'
                        const materiaId = pms?.materias?.id || pms?.materia_id
                        const color = getColorCurso(materiaId, materiaNombre)

                        const gradoNombre = pms?.grados?.nombre || ''
                        const seccionLetra = pms?.secciones?.letra || ''
                        const esInicial = gradoNombre.toLowerCase().includes('año') || gradoNombre.toLowerCase().includes('inicial')

                        const profNombre = pms?.trabajadores?.usuarios
                          ? `Prof. ${pms.trabajadores.usuarios.nombre.split(' ')[0]} ${pms.trabajadores.usuarios.apellido.split(' ')[0]}`
                          : ''

                        return (
                          <div
                            key={clase.id}
                            className={`rounded-xl border p-3.5 shadow-2xs transition-all flex flex-col justify-between gap-2.5 ${color.card}`}
                          >
                            <div className="space-y-1">
                              <h3 className="text-xs font-extrabold leading-snug">{materiaNombre}</h3>
                              <div className={`flex items-center gap-1.5 text-[11px] font-semibold ${color.sub}`}>
                                <Clock className="h-3.5 w-3.5 shrink-0" />
                                <span>
                                  {clase.hora_inicio.slice(0, 5)} - {clase.hora_fin.slice(0, 5)}
                                </span>
                              </div>
                            </div>

                            <div className="pt-2 border-t border-black/5 text-[11px] font-bold opacity-85">
                              {rol === 'PROFESOR'
                                ? `${gradoNombre}${!esInicial && seccionLetra ? ` - Sección ${seccionLetra}` : ''}`
                                : profNombre}
                            </div>
                          </div>
                        )
                      })
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}