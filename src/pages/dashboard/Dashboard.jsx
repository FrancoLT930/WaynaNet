import { useState, useEffect, useMemo } from 'react'
import { Link, useOutletContext } from 'react-router-dom'
import {
  Chart as ChartJS,
  ArcElement,
  Tooltip,
  Legend
} from 'chart.js'
import { Doughnut } from 'react-chartjs-2'
import {
  Users,
  Briefcase,
  Clock,
  GraduationCap,
  UserCheck,
  BookOpen,
  Settings,
  Calendar,
  FileText,
  CreditCard,
  Wallet,
  ArrowUpRight,
  AlertTriangle,
  Sparkles,
  ChevronRight,
  ChevronLeft,
  PieChart,
  Coffee
} from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { supabase } from '../../lib/supabaseClient'
import { attendanceService } from '../../services/attendanceService'
import { boletasService } from '../../services/boletasService'
import { horariosService } from '../../services/horariosService'
import { pensionesService } from '../../services/pensionesService'

ChartJS.register(ArcElement, Tooltip, Legend)

const MESES_ES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
]

const MESES_ESCOLARES = [
  { num: 3, nombre: 'Marzo' },
  { num: 4, nombre: 'Abril' },
  { num: 5, nombre: 'Mayo' },
  { num: 6, nombre: 'Junio' },
  { num: 7, nombre: 'Julio' },
  { num: 8, nombre: 'Agosto' },
  { num: 9, nombre: 'Septiembre' },
  { num: 10, nombre: 'Octubre' },
  { num: 11, nombre: 'Noviembre' },
  { num: 12, nombre: 'Diciembre' }
]

const DIAS_ES = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado']

const DIAS_SEMANA_HORARIO = [
  { id: 1, nombre: 'Lunes' },
  { id: 2, nombre: 'Martes' },
  { id: 3, nombre: 'Miércoles' },
  { id: 4, nombre: 'Jueves' },
  { id: 5, nombre: 'Viernes' }
]

const MES_ACTUAL_DEFECTO = 11 // Noviembre 2026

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

const PASTEL_STYLES = {
  blue: {
    card: 'bg-blue-50/90 hover:bg-blue-100/80 border-blue-200/80',
    iconWrap: 'bg-blue-600/10 text-blue-600',
    arrow: 'text-blue-400 group-hover:text-blue-600'
  },
  amber: {
    card: 'bg-amber-50/90 hover:bg-amber-100/80 border-amber-200/80',
    iconWrap: 'bg-amber-500/15 text-amber-700',
    arrow: 'text-amber-500 group-hover:text-amber-700'
  },
  violet: {
    card: 'bg-violet-50/90 hover:bg-violet-100/80 border-violet-200/80',
    iconWrap: 'bg-violet-600/10 text-violet-600',
    arrow: 'text-violet-400 group-hover:text-violet-600'
  },
  emerald: {
    card: 'bg-emerald-50/90 hover:bg-emerald-100/80 border-emerald-200/80',
    iconWrap: 'bg-emerald-600/10 text-emerald-600',
    arrow: 'text-emerald-500 group-hover:text-emerald-700'
  },
  indigo: {
    card: 'bg-indigo-50/90 hover:bg-indigo-100/80 border-indigo-200/80',
    iconWrap: 'bg-indigo-600/10 text-indigo-600',
    arrow: 'text-indigo-400 group-hover:text-indigo-600'
  },
  rose: {
    card: 'bg-rose-50/90 hover:bg-rose-100/80 border-rose-200/80',
    iconWrap: 'bg-rose-600/10 text-rose-600',
    arrow: 'text-rose-400 group-hover:text-rose-600'
  },
  sky: {
    card: 'bg-sky-50/90 hover:bg-sky-100/80 border-sky-200/80',
    iconWrap: 'bg-sky-600/10 text-sky-600',
    arrow: 'text-sky-400 group-hover:text-sky-600'
  },
  teal: {
    card: 'bg-teal-50/90 hover:bg-teal-100/80 border-teal-200/80',
    iconWrap: 'bg-teal-600/10 text-teal-700',
    arrow: 'text-teal-500 group-hover:text-teal-700'
  },
  slate: {
    card: 'bg-slate-100/90 hover:bg-slate-200/70 border-slate-200',
    iconWrap: 'bg-slate-600/10 text-slate-700',
    arrow: 'text-slate-400 group-hover:text-slate-700'
  }
}

function getFechaLocalISO() {
  const hoy = new Date()
  return `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, '0')}-${String(hoy.getDate()).padStart(2, '0')}`
}

function getMesLocalISO() {
  const hoy = new Date()
  return `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, '0')}`
}

function formatearFechaLarga() {
  const hoy = new Date()
  return `${DIAS_ES[hoy.getDay()]}, ${hoy.getDate()} de ${MESES_ES[hoy.getMonth()]} de ${hoy.getFullYear()}`
}

// Ordena grados de menor a mayor: 3 años -> 4 años -> 5 años -> 1ro Primaria -> ... -> 6to Primaria
function obtenerPesoGrado(nombre = '') {
  const txt = nombre.toLowerCase()
  const matchNum = txt.match(/(\d+)/)
  const num = matchNum ? parseInt(matchNum[1], 10) : 99

  if (txt.includes('año') || txt.includes('inicial')) {
    return num // 3, 4, 5
  }
  if (txt.includes('primaria')) {
    return 10 + num // 11..16
  }
  if (txt.includes('secundaria')) {
    return 20 + num // 21..25
  }
  return 50 + num
}

// Obtiene resumen mensual de asistencia de estudiantes (paginado en bloques de 1,000)
async function obtenerResumenAsistenciaMensual(anio, mes, totalEstudiantes) {
  const fechaInicio = `${anio}-${String(mes).padStart(2, '0')}-01`
  const ultimoDia = new Date(anio, mes, 0).getDate()
  const fechaFin = `${anio}-${String(mes).padStart(2, '0')}-${String(ultimoDia).padStart(2, '0')}`
  const hoyStr = getFechaLocalISO()

  const pageSize = 1000
  let from = 0
  let registros = []
  let hayMas = true

  while (hayMas) {
    const { data, error } = await supabase
      .from('asistencia_estudiantes')
      .select('estado, fecha')
      .gte('fecha', fechaInicio)
      .lte('fecha', fechaFin)
      .range(from, from + pageSize - 1)

    if (error) {
      console.error('Error al consultar asistencia mensual:', error)
      break
    }

    const bloque = data || []
    registros = registros.concat(bloque)

    if (bloque.length < pageSize) {
      hayMas = false
    } else {
      from += pageSize
    }
  }

  let puntuales = 0
  let tardanzas = 0
  let faltasExplicitas = 0

  for (const r of registros) {
    if (r.estado === 'PRESENTE' || r.estado === 'PUNTUAL') puntuales += 1
    else if (r.estado === 'TARDANZA') tardanzas += 1
    else if (r.estado === 'FALTA') faltasExplicitas += 1
  }

  let diasHabilesTranscurridos = 0
  const tieneRegistrosHoy = registros.some((r) => r.fecha === hoyStr)

  for (let d = 1; d <= ultimoDia; d++) {
    const fechaIter = `${anio}-${String(mes).padStart(2, '0')}-${String(d).padStart(2, '0')}`
    const diaSem = new Date(anio, mes - 1, d).getDay()
    if (diaSem === 0 || diaSem === 6) continue
    if (fechaIter < hoyStr || (fechaIter === hoyStr && tieneRegistrosHoy)) {
      diasHabilesTranscurridos += 1
    }
  }

  const totalEsperado = totalEstudiantes * diasHabilesTranscurridos
  const faltasImplicitas = Math.max(0, totalEsperado - (puntuales + tardanzas + faltasExplicitas))
  const faltas = faltasExplicitas + faltasImplicitas

  return { puntuales, tardanzas, faltas, diasHabilesTranscurridos }
}

export default function Dashboard() {
  const { profile } = useAuth()
  const outletContext = useOutletContext()
  const vistaSimple = Boolean(outletContext?.vistaSimple)

  const rol = (profile?.roles?.nombre || '').toUpperCase()
  const isAdmin = rol === 'ADMIN'
  const isProfesor = rol === 'PROFESOR'
  const isTrabajador = rol === 'TRABAJADOR'
  const isPadre = rol === 'PADRE'

  const [loading, setLoading] = useState(true)
  const [adminData, setAdminData] = useState(null)
  const [staffData, setStaffData] = useState(null)
  const [padreData, setPadreData] = useState(null)

  // Selector de mes para el Dashboard Admin (Marzo = 3 ... Diciembre = 12)
  const [mesSeleccionado, setMesSeleccionado] = useState(MES_ACTUAL_DEFECTO)
  const [metricasPeriodoAdmin, setMetricasPeriodoAdmin] = useState(null)
  const [loadingPeriodo, setLoadingPeriodo] = useState(false)

  // Visor general de horarios por grado (Solo lectura para Admin)
  const [gradosOrdenados, setGradosOrdenados] = useState([])
  const [seccionesCatalogo, setSeccionesCatalogo] = useState([])
  const [indiceGradoHorario, setIndiceGradoHorario] = useState(0)
  const [seccionHorarioId, setSeccionHorarioId] = useState(null)
  const [bloquesHorarioVisor, setBloquesHorarioVisor] = useState([])
  const [loadingHorarioVisor, setLoadingHorarioVisor] = useState(false)

  const hoy = new Date()
  const fechaHoy = getFechaLocalISO()
  const mesActualStr = getMesLocalISO()
  const mesActualNum = hoy.getMonth() + 1
  const hoyDiaSemana = hoy.getDay()
  const diaSemanaActual = hoyDiaSemana === 0 ? 7 : hoyDiaSemana

  // Carga inicial principal por rol
  useEffect(() => {
    if (!profile?.id) return
    cargarDatosDashboard()
  }, [profile?.id, rol])

  const cargarDatosDashboard = async () => {
    try {
      setLoading(true)

      if (isAdmin) {
        const [
          estudiantesHoy,
          trabajadoresHoy,
          todasPensiones,
          gradosRaw,
          seccionesRes
        ] = await Promise.all([
          attendanceService.getStudentAttendanceReport(fechaHoy),
          attendanceService.getWorkerAttendanceReport(fechaHoy),
          pensionesService.getTodasLasPensiones(2026),
          attendanceService.getGrados(),
          supabase.from('secciones').select('id, letra').order('id', { ascending: true })
        ])

        const estPresentes = estudiantesHoy.filter(
          (e) => e.estado === 'PRESENTE' || e.estado === 'PUNTUAL' || e.estado === 'TARDANZA'
        ).length
        const estTardanzas = estudiantesHoy.filter((e) => e.estado === 'TARDANZA').length
        const estFaltas = estudiantesHoy.filter((e) => e.estado === 'FALTA').length
        const estadoEspecialEst = estudiantesHoy.find((e) =>
          ['VACACIONES', 'NO_LABORABLE', 'PROGRAMADO', 'PENDIENTE'].includes(e.estado)
        )?.estado

        const trabPresentes = trabajadoresHoy.filter(
          (t) => t.estado === 'PRESENTE' || t.estado === 'PUNTUAL' || t.estado === 'TARDANZA'
        ).length
        const trabSalidasPendientes = trabajadoresHoy.filter(
          (t) =>
            (t.estado === 'PRESENTE' || t.estado === 'PUNTUAL' || t.estado === 'TARDANZA') &&
            !t.horaSalida
        )

        // Ordenar catálogo de grados de 3 años hasta 6to Primaria
        const gradosSorted = [...(gradosRaw || [])].sort(
          (a, b) => obtenerPesoGrado(a.nombre) - obtenerPesoGrado(b.nombre)
        )
        const secs = seccionesRes?.data || []

        setGradosOrdenados(gradosSorted)
        setSeccionesCatalogo(secs)
        setIndiceGradoHorario(0)
        if (secs.length > 0) {
          setSeccionHorarioId(secs[0].id)
        }

        setAdminData({
          totalEstudiantes: estudiantesHoy.length,
          estPresentes,
          estTardanzas,
          estFaltas,
          estadoEspecialEst,
          totalTrabajadores: trabajadoresHoy.length,
          trabPresentes,
          trabSalidasPendientes,
          todasPensiones: todasPensiones || []
        })
      } else if (isProfesor || isTrabajador) {
        const [asistenciasMes, misBoletas, horarioDocente] = await Promise.all([
          attendanceService.getMyWorkerAttendance(profile.id, mesActualStr),
          boletasService.getMisBoletasUltimos3Meses(profile.id),
          isProfesor ? horariosService.getHorarioPorUsuarioDocente(profile.id) : Promise.resolve([])
        ])

        const marcacionHoy = asistenciasMes.find((a) => a.fecha === fechaHoy) || null
        const puntualesMes = asistenciasMes.filter(
          (a) => a.estado === 'PRESENTE' || a.estado === 'PUNTUAL'
        ).length
        const tardanzasMes = asistenciasMes.filter((a) => a.estado === 'TARDANZA').length

        const clasesHoy = (horarioDocente || [])
          .filter((c) => Number(c.dia_semana) === diaSemanaActual)
          .sort((a, b) => (a.hora_inicio || '').localeCompare(b.hora_inicio || ''))

        setStaffData({
          marcacionHoy,
          puntualesMes,
          tardanzasMes,
          totalDiasMes: asistenciasMes.length,
          ultimasMarcaciones: asistenciasMes.slice(0, 5),
          ultimaBoleta: misBoletas?.[0] || null,
          totalBoletasDisponibles: misBoletas?.length || 0,
          clasesHoy
        })
      } else if (isPadre) {
        const [{ hijos, registros }, hijosHorarios, misPensiones] = await Promise.all([
          attendanceService.getChildrenAttendance(profile.id, mesActualStr),
          horariosService.getHijosYHorariosPorApoderado(profile.id),
          pensionesService.getMisPensiones(profile.id, 2026)
        ])

        const hijosResumen = (hijos || []).map((h) => {
          const regsHijo = (registros || []).filter((r) => Number(r.estudiante_id) === Number(h.id))
          const hoyReg = regsHijo.find((r) => r.fecha === fechaHoy) || null
          const puntuales = regsHijo.filter(
            (r) => r.estado === 'PRESENTE' || r.estado === 'PUNTUAL'
          ).length
          const tardanzas = regsHijo.filter((r) => r.estado === 'TARDANZA').length
          const horInfo = (hijosHorarios || []).find((hh) => Number(hh.estudiante_id) === Number(h.id))
          const clasesHoy = (horInfo?.horario || [])
            .filter((c) => Number(c.dia_semana) === diaSemanaActual)
            .sort((a, b) => (a.hora_inicio || '').localeCompare(b.hora_inicio || ''))

          return {
            ...h,
            hoyReg,
            puntuales,
            tardanzas,
            clasesHoy
          }
        })

        const cuotaActual = (misPensiones || []).find((p) => Number(p.mes) === MES_ACTUAL_DEFECTO) || null

        setPadreData({
          hijosResumen,
          cuotaActual
        })
      }
    } catch (err) {
      console.error('Error al cargar dashboard:', err)
    } finally {
      setLoading(false)
    }
  }

  // Recalcular KPIs y gráficos del Admin al cambiar de mes (Marzo - Diciembre 2026)
  useEffect(() => {
    if (!isAdmin || !adminData) return

    let activo = true
    const actualizarPorMes = async () => {
      try {
        setLoadingPeriodo(true)

        const [boletasMes, resumenAsistenciaMes] = await Promise.all([
          boletasService.getEstadoMensualPersonal(2026, mesSeleccionado),
          obtenerResumenAsistenciaMensual(2026, mesSeleccionado, adminData.totalEstudiantes)
        ])

        if (!activo) return

        const boletasPublicadas = boletasMes.filter((b) => Boolean(b.boleta)).length
        const boletasPendientes = boletasMes.filter((b) => !b.boleta)

        const pensionesMes = (adminData.todasPensiones || []).filter(
          (p) => Number(p.mes) === Number(mesSeleccionado)
        )
        const pensionesCanceladas = pensionesMes.filter((p) => p.estado === 'CANCELADO')
        const pensionesPendientes = pensionesMes.filter((p) => p.estado === 'PENDIENTE')
        const recaudadoMes = pensionesCanceladas.reduce(
          (acc, p) => acc + Number(p.monto || 0),
          0
        )

        setMetricasPeriodoAdmin({
          boletasPublicadas,
          totalPersonalBoletas: boletasMes.length,
          boletasPendientes,
          recaudadoMes,
          pensionesCanceladasCount: pensionesCanceladas.length,
          pensionesPendientesCount: pensionesPendientes.length,
          totalFamiliasPensiones: pensionesMes.length,
          asistenciaMes: resumenAsistenciaMes
        })
      } catch (err) {
        console.error('Error al actualizar periodo:', err)
      } finally {
        if (activo) setLoadingPeriodo(false)
      }
    }

    actualizarPorMes()
    return () => {
      activo = false
    }
  }, [isAdmin, adminData, mesSeleccionado])

  // Cargar bloques del horario para el grado/sección seleccionado en el visor del Admin
  useEffect(() => {
    if (!isAdmin || gradosOrdenados.length === 0 || !seccionHorarioId) return

    const gradoActual = gradosOrdenados[indiceGradoHorario]
    if (!gradoActual) return

    let activo = true
    const cargarHorarioSalon = async () => {
      try {
        setLoadingHorarioVisor(true)
        const data = await horariosService.getHorarioPorSalon(gradoActual.id, seccionHorarioId)
        if (activo) setBloquesHorarioVisor(data || [])
      } catch (err) {
        console.error('Error al cargar visor de horario:', err)
        if (activo) setBloquesHorarioVisor([])
      } finally {
        if (activo) setLoadingHorarioVisor(false)
      }
    }

    cargarHorarioSalon()
    return () => {
      activo = false
    }
  }, [isAdmin, gradosOrdenados, indiceGradoHorario, seccionHorarioId])

  // Grilla atómica y leyenda de cursos del visor de horarios (estilo MiHorarioPage)
  const filasHorariasVisor = useMemo(
    () => construirGrillaAtomica(bloquesHorarioVisor),
    [bloquesHorarioVisor]
  )

  const cursosUnicosVisor = useMemo(() => {
    return Array.from(
      new Map(
        bloquesHorarioVisor.map((b) => {
          const mat = b.profesor_materia_seccion?.materias
          const id = mat?.id || b.profesor_materia_seccion?.materia_id || mat?.nombre
          return [id, { id, nombre: mat?.nombre || 'Curso' }]
        })
      ).values()
    )
  }, [bloquesHorarioVisor])

  // Datos y configuración de Chart.js para Asistencia Mensual
  const chartAsistencia = useMemo(() => {
    const asis = metricasPeriodoAdmin?.asistenciaMes || { puntuales: 0, tardanzas: 0, faltas: 0 }
    const total = asis.puntuales + asis.tardanzas + asis.faltas
    const pctPuntualidad = total > 0 ? Math.round((asis.puntuales / total) * 100) : 0

    return {
      total,
      pctPuntualidad,
      puntuales: asis.puntuales,
      tardanzas: asis.tardanzas,
      faltas: asis.faltas,
      data: {
        labels: ['Puntuales', 'Tardanzas', 'Faltas'],
        datasets: [
          {
            data: total > 0 ? [asis.puntuales, asis.tardanzas, asis.faltas] : [1],
            backgroundColor: total > 0 ? ['#10b981', '#f59e0b', '#f43f5e'] : ['#e2e8f0'],
            borderColor: '#ffffff',
            borderWidth: 3,
            hoverOffset: 4
          }
        ]
      }
    }
  }, [metricasPeriodoAdmin])

  // Datos y configuración de Chart.js para Pensiones del Mes
  const chartPensiones = useMemo(() => {
    const canceladas = metricasPeriodoAdmin?.pensionesCanceladasCount || 0
    const pendientes = metricasPeriodoAdmin?.pensionesPendientesCount || 0
    const total = canceladas + pendientes
    const pctPagado = total > 0 ? Math.round((canceladas / total) * 100) : 0

    return {
      total,
      pctPagado,
      canceladas,
      pendientes,
      data: {
        labels: ['Canceladas', 'Pendientes'],
        datasets: [
          {
            data: total > 0 ? [canceladas, pendientes] : [1],
            backgroundColor: total > 0 ? ['#10b981', '#f59e0b'] : ['#e2e8f0'],
            borderColor: '#ffffff',
            borderWidth: 3,
            hoverOffset: 4
          }
        ]
      }
    }
  }, [metricasPeriodoAdmin])

  const doughnutOptions = {
    responsive: true,
    maintainAspectRatio: false,
    cutout: '70%',
    plugins: {
      legend: { display: false },
      tooltip: {
        callbacks: {
          label: (ctx) => {
            const dataset = ctx.dataset.data
            const sum = dataset.reduce((a, b) => a + b, 0)
            const val = ctx.parsed || 0
            const pct = sum > 0 ? ((val / sum) * 100).toFixed(1) : 0
            return ` ${ctx.label}: ${val} (${pct}%)`
          }
        }
      }
    }
  }

  // Definición de botones con paleta Modern SaaS Pastel por rol para la VISTA SIMPLIFICADA
  const getAccionesSimplificadas = () => {
    if (isAdmin) {
      return [
        {
          title: 'Pensiones',
          subtitle: 'Control de pagos y recaudación familiar',
          path: '/pensiones',
          icon: CreditCard,
          color: 'emerald'
        },
        {
          title: 'Control de Asistencia',
          subtitle: 'Ver quiénes ingresaron hoy y tardanzas',
          path: '/asistencia',
          icon: Clock,
          color: 'blue'
        },
        {
          title: 'Estudiantes',
          subtitle: 'Padrón de alumnos y matrículas',
          path: '/estudiantes',
          icon: GraduationCap,
          color: 'amber'
        },
        {
          title: 'Gestión de Usuarios',
          subtitle: 'Cuentas, roles y accesos',
          path: '/usuarios',
          icon: Users,
          color: 'violet'
        },
        {
          title: 'Carga Académica',
          subtitle: 'Asignar cursos a docentes',
          path: '/carga-academica',
          icon: UserCheck,
          color: 'teal'
        },
        {
          title: 'Horarios Escolares',
          subtitle: 'Ver y organizar bloques por salón',
          path: '/horarios',
          icon: Calendar,
          color: 'indigo'
        },
        {
          title: 'Boletas de Pago',
          subtitle: 'Subir y revisar boletas PDF del personal',
          path: '/boletas',
          icon: FileText,
          color: 'rose'
        },
        {
          title: 'Calificaciones',
          subtitle: 'Registro y consulta de notas',
          path: '/notas',
          icon: BookOpen,
          color: 'sky'
        },
        {
          title: 'Configuración',
          subtitle: 'Hora límite de ingreso y parámetros',
          path: '/configuracion',
          icon: Settings,
          color: 'slate'
        }
      ]
    }

    if (isProfesor) {
      return [
        {
          title: 'Mi Horario',
          subtitle: 'Ver mis clases de la semana',
          path: '/mi-horario',
          icon: Calendar,
          color: 'indigo'
        },
        {
          title: 'Mi Asistencia',
          subtitle: 'Revisar mis ingresos y salidas del mes',
          path: '/asistencia',
          icon: Clock,
          color: 'blue'
        },
        {
          title: 'Mis Boletas',
          subtitle: 'Ver y descargar mis boletas de pago',
          path: '/mis-boletas',
          icon: FileText,
          color: 'rose'
        },
        {
          title: 'Calificaciones',
          subtitle: 'Registrar notas de mis cursos',
          path: '/notas',
          icon: BookOpen,
          color: 'sky'
        }
      ]
    }

    if (isTrabajador) {
      return [
        {
          title: 'Mi Asistencia',
          subtitle: 'Consultar mis marcaciones de ingreso y salida',
          path: '/asistencia',
          icon: Clock,
          color: 'blue'
        },
        {
          title: 'Mis Boletas',
          subtitle: 'Descargar mis boletas de pago en PDF',
          path: '/mis-boletas',
          icon: FileText,
          color: 'rose'
        }
      ]
    }

    // PADRE
    return [
      {
        title: 'Mis Pensiones',
        subtitle: 'Pagar y revisar mensualidades escolares',
        path: '/mis-pensiones',
        icon: CreditCard,
        color: 'amber'
      },
      {
        title: 'Asistencia de mis Hijos',
        subtitle: 'Revisar ingresos al colegio del mes',
        path: '/asistencia',
        icon: Clock,
        color: 'blue'
      },
      {
        title: 'Horario Escolar',
        subtitle: 'Consultar cursos y horarios de clase',
        path: '/mi-horario',
        icon: Calendar,
        color: 'indigo'
      },
      {
        title: 'Calificaciones',
        subtitle: 'Ver libreta y notas académicas',
        path: '/notas',
        icon: BookOpen,
        color: 'emerald'
      }
    ]
  }

  // =========================================================================
  // MODO 1: VISTA SIMPLIFICADA (MODERN SAAS PASTEL CON BOTONES GRANDES)
  // =========================================================================
  if (vistaSimple) {
    const acciones = getAccionesSimplificadas()

    return (
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-blue-950 to-blue-900 text-white p-6 sm:p-8 shadow-md">
          <div className="relative z-10 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div className="space-y-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-blue-100 text-xs font-semibold backdrop-blur-xs">
                <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                I.E.P. Rijch'ariy Wayna • {formatearFechaLarga()}
              </span>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                ¡Bienvenido(a), {profile?.nombre || 'Usuario'}!
              </h1>
              <p className="text-sm text-blue-100/90 max-w-xl">
                Todo lo que necesitas en un solo lugar. Selecciona una opción para continuar.
              </p>
            </div>

            {!loading && (
              <div className="bg-white/10 border border-white/15 backdrop-blur-xs rounded-2xl p-4 min-w-[245px]">
                {isAdmin && adminData && (
                  <div className="space-y-1">
                    <p className="text-[11px] uppercase tracking-wider text-blue-200 font-bold">Resumen Operativo</p>
                    <p className="text-lg font-extrabold text-white">
                      {adminData.estadoEspecialEst === 'NO_LABORABLE'
                        ? 'Fin de Semana'
                        : adminData.estadoEspecialEst === 'VACACIONES'
                        ? 'Periodo Vacacional'
                        : `${adminData.estPresentes} / ${adminData.totalEstudiantes} Alumnos`}
                    </p>
                    <p className="text-xs text-emerald-300 font-mono font-semibold">
                      Pensiones {MESES_ES[mesSeleccionado - 1]}: S/ {(metricasPeriodoAdmin?.recaudadoMes || 0).toFixed(2)}
                    </p>
                  </div>
                )}

                {(isProfesor || isTrabajador) && staffData && (
                  <div className="space-y-1">
                    <p className="text-[11px] uppercase tracking-wider text-blue-200 font-bold">Tu Jornada Hoy</p>
                    <p className="text-lg font-extrabold text-white">
                      {staffData.marcacionHoy
                        ? `Ingreso: ${staffData.marcacionHoy.horaEntrada?.slice(0, 5)}`
                        : diaSemanaActual >= 6
                        ? 'Día no laborable'
                        : 'Sin marcación hoy'}
                    </p>
                    <p className="text-xs text-blue-100">
                      Boletas disponibles: {staffData.totalBoletasDisponibles}
                    </p>
                  </div>
                )}

                {isPadre && padreData && (
                  <div className="space-y-1.5">
                    <p className="text-[11px] uppercase tracking-wider text-blue-200 font-bold">Estado Familiar</p>
                    {padreData.hijosResumen.map((h) => (
                      <p key={h.id} className="text-xs text-white font-semibold">
                        • {h.nombreCompleto.split(' ')[0]}:{' '}
                        <span className="text-sky-300">
                          {h.hoyReg
                            ? `Ingresó ${h.hoyReg.horaEntrada?.slice(0, 5)}`
                            : diaSemanaActual >= 6
                            ? 'Fin de semana'
                            : 'Aún sin ingreso'}
                        </span>
                      </p>
                    ))}
                    {padreData.cuotaActual && (
                      <p className="text-xs font-bold pt-1 border-t border-white/15">
                        Pensión Nov:{' '}
                        <span
                          className={
                            padreData.cuotaActual.estado === 'CANCELADO'
                              ? 'text-emerald-300'
                              : 'text-amber-300'
                          }
                        >
                          {padreData.cuotaActual.estado === 'CANCELADO'
                            ? 'Cancelada'
                            : `Pendiente (S/ ${Number(padreData.cuotaActual.monto).toFixed(2)})`}
                        </span>
                      </p>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        <div>
          <h2 className="text-base font-bold text-slate-800 mb-3 px-1">Acceso Rápido</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {acciones.map((item) => {
              const Icon = item.icon
              const style = PASTEL_STYLES[item.color] || PASTEL_STYLES.slate

              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`group relative rounded-2xl p-6 border transition-all duration-200 flex flex-col justify-between min-h-[154px] shadow-2xs hover:shadow-md hover:-translate-y-0.5 ${style.card}`}
                >
                  <div className="flex items-start justify-between">
                    <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${style.iconWrap}`}>
                      <Icon className="w-6 h-6" />
                    </div>

                    <ArrowUpRight
                      className={`w-5 h-5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 ${style.arrow}`}
                    />
                  </div>

                  <div className="mt-5">
                    <h3 className="text-lg font-extrabold text-slate-900 leading-snug">{item.title}</h3>
                    <p className="text-xs mt-1 font-medium text-slate-600">{item.subtitle}</p>
                  </div>
                </Link>
              )
            })}
          </div>
        </div>
      </div>
    )
  }

  // =========================================================================
  // MODO 2: VISTA DETALLADA (BENTO GRID MODERN SAAS CON MÉTRICAS REALES)
  // =========================================================================
  const gradoVisorActual = gradosOrdenados[indiceGradoHorario] || null
  const seccionVisorActual = seccionesCatalogo.find(
    (s) => Number(s.id) === Number(seccionHorarioId)
  )
  const celdasOcupadasVisor = new Set()

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Cabecera + Selector de Mes (Admin) */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            {isAdmin
              ? 'Panel Administrativo'
              : isProfesor
              ? 'Panel Docente'
              : isTrabajador
              ? 'Panel de Personal'
              : 'Portal de Familia'}
          </h1>
          <p className="text-xs sm:text-sm text-slate-500">
            Bienvenido(a), <strong>{profile?.nombre} {profile?.apellido}</strong> • {formatearFechaLarga()}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Selector de Mes con Flechas (Marzo a Diciembre 2026) para Admin */}
          {isAdmin && (
            <div className="inline-flex items-center bg-white border border-slate-200 rounded-xl p-1 shadow-2xs">
              <button
                type="button"
                onClick={() => setMesSeleccionado((m) => Math.max(3, m - 1))}
                disabled={mesSeleccionado <= 3}
                className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-100 disabled:opacity-35 disabled:pointer-events-none cursor-pointer transition-colors"
                title="Mes anterior"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              <select
                value={mesSeleccionado}
                onChange={(e) => setMesSeleccionado(Number(e.target.value))}
                className="bg-transparent text-xs font-extrabold text-slate-800 px-2 py-1 focus:outline-none cursor-pointer"
                aria-label="Seleccionar mes del dashboard"
              >
                {MESES_ESCOLARES.map((m) => (
                  <option key={m.num} value={m.num}>
                    {m.nombre} 2026
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={() => setMesSeleccionado((m) => Math.min(12, m + 1))}
                disabled={mesSeleccionado >= 12}
                className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-100 disabled:opacity-35 disabled:pointer-events-none cursor-pointer transition-colors"
                title="Mes siguiente"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}

          <Link
            to="/asistencia"
            className="px-3.5 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-xs font-bold text-slate-700 shadow-2xs transition-colors"
          >
            Ver Asistencia
          </Link>

          {(isProfesor || isTrabajador) && (
            <Link
              to="/mis-boletas"
              className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-xs font-bold text-white shadow-xs transition-colors"
            >
              Mis Boletas
            </Link>
          )}

          {isAdmin && (
            <Link
              to="/pensiones"
              className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-xs font-bold text-white shadow-xs transition-colors"
            >
              Control de Pensiones
            </Link>
          )}

          {isPadre && (
            <Link
              to="/mis-pensiones"
              className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-xs font-bold text-white shadow-xs transition-colors"
            >
              Mis Pensiones
            </Link>
          )}
        </div>
      </div>

      {loading ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-sm text-slate-500 font-medium">
          Cargando indicadores del sistema...
        </div>
      ) : (
        <>
          {/* ================= DASHBOARD ADMIN (BENTO GRID) ================= */}
          {isAdmin && adminData && (
            <div className="space-y-6">
              {/* Fila 1: 4 KPIs Principales */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase text-slate-400">Estudiantes Hoy</span>
                    <div className="p-2 rounded-xl bg-blue-50 text-blue-600">
                      <GraduationCap className="w-5 h-5" />
                    </div>
                  </div>
                  <p className="text-2xl font-extrabold text-slate-900 mt-3">
                    {adminData.estadoEspecialEst === 'NO_LABORABLE'
                      ? 'Fin de semana'
                      : adminData.estadoEspecialEst === 'VACACIONES'
                      ? 'Vacaciones'
                      : `${adminData.estPresentes} / ${adminData.totalEstudiantes}`}
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    {adminData.estadoEspecialEst
                      ? 'Sin conteo de faltas hoy'
                      : `${adminData.estTardanzas} tardanzas • ${adminData.estFaltas} faltas`}
                  </p>
                </div>

                <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase text-slate-400">Personal Activo</span>
                    <div className="p-2 rounded-xl bg-indigo-50 text-indigo-600">
                      <Briefcase className="w-5 h-5" />
                    </div>
                  </div>
                  <p className="text-2xl font-extrabold text-slate-900 mt-3">
                    {adminData.estadoEspecialEst === 'NO_LABORABLE'
                      ? `${adminData.totalTrabajadores} Activos`
                      : `${adminData.trabPresentes} / ${adminData.totalTrabajadores}`}
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    {adminData.trabSalidasPendientes.length} salida(s) pendiente(s) hoy
                  </p>
                </div>

                <Link
                  to="/pensiones"
                  className="bg-white rounded-2xl p-5 border border-slate-200 hover:border-emerald-300 shadow-2xs transition-colors block"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase text-slate-400">
                      Pensiones ({MESES_ES[mesSeleccionado - 1]})
                    </span>
                    <div className="p-2 rounded-xl bg-emerald-50 text-emerald-600">
                      <Wallet className="w-5 h-5" />
                    </div>
                  </div>
                  <p className="text-2xl font-extrabold font-mono text-emerald-700 mt-3">
                    S/ {(metricasPeriodoAdmin?.recaudadoMes || 0).toFixed(2)}
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    {metricasPeriodoAdmin?.pensionesCanceladasCount || 0} de{' '}
                    {metricasPeriodoAdmin?.totalFamiliasPensiones || 0} familias al día
                  </p>
                </Link>

                <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase text-slate-400">
                      Boletas ({MESES_ES[mesSeleccionado - 1]})
                    </span>
                    <div className="p-2 rounded-xl bg-amber-50 text-amber-600">
                      <FileText className="w-5 h-5" />
                    </div>
                  </div>
                  <p className="text-2xl font-extrabold text-slate-900 mt-3">
                    {metricasPeriodoAdmin?.boletasPublicadas || 0} /{' '}
                    {metricasPeriodoAdmin?.totalPersonalBoletas || 0}
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    {metricasPeriodoAdmin?.boletasPendientes?.length || 0} pendientes de subir
                  </p>
                </div>
              </div>

              {/* Fila 2: Dos Gráficos Circulares (Chart.js) + Alertas Operativas */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Gráfico 1: Asistencia Mensual (Puntuales, Tardanzas, Faltas) */}
                <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs flex flex-col justify-between">
                  <div className="flex items-center justify-between mb-3">
                    <div>
                      <h2 className="text-sm font-bold text-slate-800">
                        Asistencia ({MESES_ES[mesSeleccionado - 1]})
                      </h2>
                      <p className="text-xs text-slate-500">Distribución mensual de alumnos</p>
                    </div>
                    <div className="p-2 rounded-xl bg-blue-50 text-blue-600">
                      <PieChart className="w-4 h-4" />
                    </div>
                  </div>

                  <div className="relative h-44 my-2 flex items-center justify-center">
                    {loadingPeriodo ? (
                      <span className="text-xs text-slate-400">Calculando...</span>
                    ) : (
                      <>
                        <Doughnut data={chartAsistencia.data} options={doughnutOptions} />
                        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                          <span className="text-2xl font-extrabold text-slate-900">
                            {chartAsistencia.pctPuntualidad}%
                          </span>
                          <span className="text-[10px] font-bold uppercase text-slate-400">
                            Puntualidad
                          </span>
                        </div>
                      </>
                    )}
                  </div>

                  <div className="grid grid-cols-3 gap-2 pt-3 border-t border-slate-100 text-center text-xs">
                    <div className="p-2 rounded-xl bg-emerald-50/70">
                      <span className="inline-block w-2 h-2 rounded-full bg-emerald-500 mr-1" />
                      <span className="text-slate-600 font-medium">Asist.</span>
                      <p className="font-extrabold text-emerald-700 mt-0.5">
                        {chartAsistencia.total > 0
                          ? `${Math.round((chartAsistencia.puntuales / chartAsistencia.total) * 100)}%`
                          : '0%'}
                      </p>
                    </div>
                    <div className="p-2 rounded-xl bg-amber-50/70">
                      <span className="inline-block w-2 h-2 rounded-full bg-amber-500 mr-1" />
                      <span className="text-slate-600 font-medium">Tard.</span>
                      <p className="font-extrabold text-amber-700 mt-0.5">
                        {chartAsistencia.total > 0
                          ? `${Math.round((chartAsistencia.tardanzas / chartAsistencia.total) * 100)}%`
                          : '0%'}
                      </p>
                    </div>
                    <div className="p-2 rounded-xl bg-rose-50/70">
                      <span className="inline-block w-2 h-2 rounded-full bg-rose-500 mr-1" />
                      <span className="text-slate-600 font-medium">Faltas</span>
                      <p className="font-extrabold text-rose-700 mt-0.5">
                        {chartAsistencia.total > 0
                          ? `${Math.round((chartAsistencia.faltas / chartAsistencia.total) * 100)}%`
                          : '0%'}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Gráfico 2: Estado de Pensiones del Mes (Canceladas vs Pendientes) */}
                <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs flex flex-col justify-between">
                  <div className="flex items-center justify-between mb-3">
                    <div>
                      <h2 className="text-sm font-bold text-slate-800">
                        Pensiones ({MESES_ES[mesSeleccionado - 1]})
                      </h2>
                      <p className="text-xs text-slate-500">Cuotas familiares canceladas vs. pendientes</p>
                    </div>
                    <div className="p-2 rounded-xl bg-emerald-50 text-emerald-600">
                      <CreditCard className="w-4 h-4" />
                    </div>
                  </div>

                  <div className="relative h-44 my-2 flex items-center justify-center">
                    <Doughnut data={chartPensiones.data} options={doughnutOptions} />
                    <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                      <span className="text-2xl font-extrabold text-slate-900">
                        {chartPensiones.pctPagado}%
                      </span>
                      <span className="text-[10px] font-bold uppercase text-slate-400">
                        Cobrado
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-3 border-t border-slate-100 text-center text-xs">
                    <div className="p-2 rounded-xl bg-emerald-50/70">
                      <span className="inline-block w-2 h-2 rounded-full bg-emerald-500 mr-1" />
                      <span className="text-slate-600 font-medium">Pagadas ({chartPensiones.canceladas})</span>
                      <p className="font-extrabold text-emerald-700 mt-0.5">
                        {chartPensiones.pctPagado}%
                      </p>
                    </div>
                    <div className="p-2 rounded-xl bg-amber-50/70">
                      <span className="inline-block w-2 h-2 rounded-full bg-amber-500 mr-1" />
                      <span className="text-slate-600 font-medium">Pendientes ({chartPensiones.pendientes})</span>
                      <p className="font-extrabold text-amber-700 mt-0.5">
                        {chartPensiones.total > 0 ? 100 - chartPensiones.pctPagado : 0}%
                      </p>
                    </div>
                  </div>
                </div>

                {/* Columna 3: Alertas y Pendientes del Periodo */}
                <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs space-y-4">
                  <h2 className="text-sm font-bold text-slate-800">
                    Alertas ({MESES_ES[mesSeleccionado - 1]})
                  </h2>

                  <div className="space-y-3">
                    <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200 space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-emerald-950 flex items-center gap-1.5">
                          <CreditCard className="w-4 h-4 text-emerald-600" />
                          Pensiones por cobrar
                        </span>
                        <span className="text-xs font-extrabold font-mono text-emerald-800">
                          {metricasPeriodoAdmin?.pensionesPendientesCount || 0} pend.
                        </span>
                      </div>
                      <p className="text-[11px] text-emerald-900/80">
                        {(metricasPeriodoAdmin?.pensionesPendientesCount || 0) === 0
                          ? `Todas las familias cancelaron ${MESES_ES[mesSeleccionado - 1]}.`
                          : `${metricasPeriodoAdmin?.pensionesPendientesCount} familias con cuota pendiente en ${MESES_ES[mesSeleccionado - 1].toLowerCase()}.`}
                      </p>
                      <Link
                        to="/pensiones"
                        className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-800 hover:underline pt-1"
                      >
                        Ver control de pagos <ChevronRight className="w-3 h-3" />
                      </Link>
                    </div>

                    <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-amber-900 flex items-center gap-1.5">
                          <AlertTriangle className="w-4 h-4 text-amber-600" />
                          Boletas pendientes
                        </span>
                        <span className="text-xs font-extrabold text-amber-800">
                          {metricasPeriodoAdmin?.boletasPendientes?.length || 0}
                        </span>
                      </div>
                      <p className="text-[11px] text-amber-800/80">
                        {(metricasPeriodoAdmin?.boletasPendientes?.length || 0) === 0
                          ? 'Todo el personal activo tiene su boleta publicada.'
                          : `Faltan subir boletas de ${metricasPeriodoAdmin?.boletasPendientes?.length} trabajadores.`}
                      </p>
                      <Link
                        to="/boletas"
                        className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-900 hover:underline pt-1"
                      >
                        Ir a Boletas <ChevronRight className="w-3 h-3" />
                      </Link>
                    </div>

                    <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                          <Clock className="w-4 h-4 text-blue-600" />
                          Salidas sin marcar hoy
                        </span>
                        <span className="text-xs font-extrabold text-slate-900">
                          {adminData.trabSalidasPendientes.length}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500">
                        {adminData.trabSalidasPendientes.length === 0
                          ? 'No hay salidas pendientes registradas hoy.'
                          : 'Personal que marcó ingreso hoy y aún no registra salida.'}
                      </p>
                      <Link
                        to="/asistencia"
                        className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-600 hover:underline pt-1"
                      >
                        Revisar asistencia <ChevronRight className="w-3 h-3" />
                      </Link>
                    </div>
                  </div>
                </div>
              </div>

              {/* Fila 3: Visor General de Horarios (Estilo Cuadrícula Semanal de MiHorarioPage) */}
              <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
                {/* Cabecera de controles: Grado + Sección + Editar */}
                <div className="p-4 sm:p-5 bg-white border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <Calendar className="h-5 w-5 text-blue-600" />
                      <h2 className="text-sm sm:text-base font-bold text-slate-900">
                        Horario Semanal — {gradoVisorActual?.nombre || 'Grado'}
                        {seccionVisorActual ? ` (Sección ${seccionVisorActual.letra})` : ''}
                      </h2>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Consulta la programación semanal de clases y recreos desde 3 años hasta 6to de Primaria
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {/* Selector de Sección (A, B, etc.) */}
                    {seccionesCatalogo.length > 0 && (
                      <div className="inline-flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200">
                        {seccionesCatalogo.map((sec) => (
                          <button
                            key={sec.id}
                            type="button"
                            onClick={() => setSeccionHorarioId(sec.id)}
                            className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                              Number(seccionHorarioId) === Number(sec.id)
                                ? 'bg-white text-blue-700 shadow-2xs'
                                : 'text-slate-500 hover:text-slate-800'
                            }`}
                          >
                            Sección {sec.letra}
                          </button>
                        ))}
                      </div>
                    )}

                    {/* Flechas Izquierda / Derecha para cambiar de Grado */}
                    {gradosOrdenados.length > 0 && (
                      <div className="inline-flex items-center bg-blue-50 border border-blue-200 rounded-xl p-1">
                        <button
                          type="button"
                          onClick={() => setIndiceGradoHorario((i) => Math.max(0, i - 1))}
                          disabled={indiceGradoHorario <= 0}
                          className="p-1.5 rounded-lg text-blue-700 hover:bg-blue-100 disabled:opacity-35 disabled:pointer-events-none cursor-pointer transition-colors"
                          title="Grado anterior"
                        >
                          <ChevronLeft className="w-4 h-4" />
                        </button>

                        <select
                          value={indiceGradoHorario}
                          onChange={(e) => setIndiceGradoHorario(Number(e.target.value))}
                          className="bg-transparent text-xs font-extrabold text-blue-900 px-2.5 py-1 focus:outline-none cursor-pointer"
                          aria-label="Seleccionar grado para ver horario"
                        >
                          {gradosOrdenados.map((g, idx) => (
                            <option key={g.id} value={idx}>
                              {g.nombre}
                            </option>
                          ))}
                        </select>

                        <button
                          type="button"
                          onClick={() =>
                            setIndiceGradoHorario((i) => Math.min(gradosOrdenados.length - 1, i + 1))
                          }
                          disabled={indiceGradoHorario >= gradosOrdenados.length - 1}
                          className="p-1.5 rounded-lg text-blue-700 hover:bg-blue-100 disabled:opacity-35 disabled:pointer-events-none cursor-pointer transition-colors"
                          title="Siguiente grado"
                        >
                          <ChevronRight className="w-4 h-4" />
                        </button>
                      </div>
                    )}

                    <Link
                      to="/horarios"
                      className="text-xs font-bold text-blue-600 hover:underline ml-1"
                    >
                      Editar horarios
                    </Link>
                  </div>
                </div>

                {/* Barra de leyenda de colores por curso */}
                {cursosUnicosVisor.length > 0 && (
                  <div className="px-4 py-3 bg-slate-50/80 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                      Cursos del aula:
                    </span>
                    <div className="flex flex-wrap items-center gap-2">
                      {cursosUnicosVisor.map((curso) => {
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
                  </div>
                )}

                {/* Tabla Horaria Semanal (con eje de horas, bloques dobles y recreo) */}
                {loadingHorarioVisor ? (
                  <div className="p-12 text-center text-xs font-medium text-slate-400">
                    Cargando horario semanal de {gradoVisorActual?.nombre || 'salón'}...
                  </div>
                ) : filasHorariasVisor.length === 0 ? (
                  <div className="p-14 text-center text-slate-400">
                    <Clock className="h-9 w-9 mx-auto text-slate-300 mb-2" />
                    <p className="text-sm font-bold text-slate-600">
                      Aún no hay clases programadas para {gradoVisorActual?.nombre}
                      {seccionVisorActual ? ` (Sección ${seccionVisorActual.letra})` : ''}
                    </p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-205 border-collapse">
                      <thead>
                        <tr className="bg-white border-b border-slate-200">
                          <th className="w-28 p-3 text-center text-[11px] font-extrabold text-slate-500 uppercase tracking-wider border-r border-slate-200 bg-slate-50/70">
                            Hora
                          </th>
                          {DIAS_SEMANA_HORARIO.map((dia) => {
                            const esHoy = hoyDiaSemana === dia.id
                            return (
                              <th
                                key={dia.id}
                                className="p-3 text-center border-r last:border-r-0 border-slate-100"
                              >
                                <span
                                  className={`inline-block px-3.5 py-1 rounded-lg text-xs font-bold tracking-wide ${
                                    esHoy ? 'bg-indigo-100 text-indigo-700' : 'text-slate-700'
                                  }`}
                                >
                                  {dia.nombre}
                                </span>
                              </th>
                            )
                          })}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {filasHorariasVisor.map((fila, rowIdx) => {
                          if (fila.tipo === 'RECREO') {
                            return (
                              <tr key={fila.key} className="bg-amber-50/70 border-y border-amber-200/70">
                                <td className="p-2.5 text-center border-r border-amber-200/70 bg-amber-100/50">
                                  <span className="block text-[11px] font-extrabold text-amber-900">
                                    {fila.inicio}
                                  </span>
                                  <span className="block text-[10px] font-semibold text-amber-700">
                                    {fila.fin}
                                  </span>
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
                                <span className="block text-xs font-extrabold text-slate-800">
                                  {fila.inicio}
                                </span>
                                <span className="block text-[10px] font-bold text-slate-400 my-0.5">
                                  a
                                </span>
                                <span className="block text-xs font-bold text-slate-600">
                                  {fila.fin}
                                </span>
                              </td>

                              {/* Celdas de Lunes a Viernes */}
                              {DIAS_SEMANA_HORARIO.map((dia) => {
                                const cellKey = `${dia.id}-${rowIdx}`
                                if (celdasOcupadasVisor.has(cellKey)) {
                                  return null
                                }

                                const claseQueInicia = bloquesHorarioVisor.find((c) => {
                                  if (Number(c.dia_semana) !== dia.id) return false
                                  const cIni = (c.hora_inicio || '').slice(0, 5)
                                  const cFin = (c.hora_fin || '').slice(0, 5)
                                  return cIni <= fila.inicio && cFin >= fila.fin
                                })

                                if (!claseQueInicia) {
                                  return (
                                    <td
                                      key={dia.id}
                                      className="p-2.5 border-r last:border-r-0 border-slate-100 bg-slate-50/20 min-w-40 align-stretch"
                                    >
                                      <div className="h-full min-h-20.5 rounded-xl border border-dashed border-slate-200/80 flex items-center justify-center">
                                        <span className="text-[11px] font-medium text-slate-300">
                                          Libre
                                        </span>
                                      </div>
                                    </td>
                                  )
                                }

                                const cFin = (claseQueInicia.hora_fin || '').slice(0, 5)
                                let spanCount = 1
                                for (
                                  let nextIdx = rowIdx + 1;
                                  nextIdx < filasHorariasVisor.length;
                                  nextIdx++
                                ) {
                                  const nextFila = filasHorariasVisor[nextIdx]
                                  if (nextFila.tipo !== 'CLASE') break
                                  if (nextFila.fin <= cFin) {
                                    spanCount++
                                    celdasOcupadasVisor.add(`${dia.id}-${nextIdx}`)
                                  } else {
                                    break
                                  }
                                }

                                const pms = claseQueInicia.profesor_materia_seccion
                                const materiaNombre = pms?.materias?.nombre || 'Curso'
                                const materiaId = pms?.materias?.id || pms?.materia_id
                                const color = getColorCurso(materiaId, materiaNombre)

                                const docente = pms?.trabajadores?.usuarios
                                const profNombre = docente
                                  ? `Prof. ${docente.nombre} ${docente.apellido}`
                                  : ''

                                return (
                                  <td
                                    key={dia.id}
                                    rowSpan={spanCount}
                                    className="p-2 border-r last:border-r-0 border-slate-100 bg-slate-50/20 min-w-38.75 align-top"
                                  >
                                    <div
                                      style={{
                                        minHeight:
                                          spanCount > 1 ? `${spanCount * 96 - 16}px` : '82px'
                                      }}
                                      className={`group relative rounded-xl border p-3 shadow-2xs hover:shadow-md transition-all flex flex-col justify-between ${color.card}`}
                                    >
                                      <div className="space-y-1">
                                        <h3 className="text-xs font-extrabold leading-snug">
                                          {materiaNombre}
                                        </h3>
                                        <div
                                          className={`flex items-center gap-1.5 text-[11px] font-semibold ${color.sub}`}
                                        >
                                          <Clock className="h-3.5 w-3.5 shrink-0" />
                                          <span>
                                            {claseQueInicia.hora_inicio.slice(0, 5)} -{' '}
                                            {claseQueInicia.hora_fin.slice(0, 5)}
                                          </span>
                                        </div>
                                      </div>

                                      <div className="pt-2 border-t border-black/5 text-[11px] font-bold leading-tight opacity-85">
                                        {profNombre || 'Docente asignado'}
                                      </div>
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
            </div>
          )}

          {/* ================= DASHBOARD PROFESOR / TRABAJADOR ================= */}
          {(isProfesor || isTrabajador) && staffData && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs">
                  <span className="text-xs font-bold uppercase text-slate-400">Ingreso Hoy</span>
                  <p className="text-2xl font-extrabold text-slate-900 mt-2">
                    {staffData.marcacionHoy
                      ? staffData.marcacionHoy.horaEntrada?.slice(0, 5)
                      : diaSemanaActual >= 6
                      ? 'Fin de semana'
                      : 'Pendiente'}
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    {staffData.marcacionHoy
                      ? `Estado: ${staffData.marcacionHoy.estado}`
                      : 'Marca tu DNI en el quiosco al ingresar'}
                  </p>
                </div>

                <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs">
                  <span className="text-xs font-bold uppercase text-slate-400">
                    Puntuales ({MESES_ES[mesActualNum - 1]})
                  </span>
                  <p className="text-2xl font-extrabold text-emerald-600 mt-2">{staffData.puntualesMes}</p>
                  <p className="text-xs text-slate-500 mt-1">Días puntuales registrados</p>
                </div>

                <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs">
                  <span className="text-xs font-bold uppercase text-slate-400">Tardanzas del Mes</span>
                  <p className="text-2xl font-extrabold text-amber-600 mt-2">{staffData.tardanzasMes}</p>
                  <p className="text-xs text-slate-500 mt-1">De {staffData.totalDiasMes} días registrados</p>
                </div>

                <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs flex flex-col justify-between">
                  <div>
                    <span className="text-xs font-bold uppercase text-slate-400">Última Boleta</span>
                    <p className="text-lg font-extrabold text-slate-900 mt-2">
                      {staffData.ultimaBoleta
                        ? `${MESES_ES[staffData.ultimaBoleta.mes - 1]} ${staffData.ultimaBoleta.anio}`
                        : 'Sin boletas recientes'}
                    </p>
                  </div>
                  <Link
                    to="/mis-boletas"
                    className="text-xs font-bold text-blue-600 hover:underline mt-2 inline-flex items-center gap-1"
                  >
                    Ver mis boletas <ChevronRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>

              <div className={`grid grid-cols-1 ${isProfesor ? 'lg:grid-cols-2' : ''} gap-6`}>
                {isProfesor && (
                  <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs">
                    <div className="flex items-center justify-between mb-4">
                      <h2 className="text-sm font-bold text-slate-800">Mis Clases de Hoy</h2>
                      <Link to="/mi-horario" className="text-xs font-bold text-blue-600 hover:underline">
                        Horario completo
                      </Link>
                    </div>

                    {staffData.clasesHoy.length === 0 ? (
                      <p className="text-xs text-slate-500 py-8 text-center">
                        No tienes bloques de clase programados para hoy.
                      </p>
                    ) : (
                      <div className="space-y-2.5">
                        {staffData.clasesHoy.map((c) => (
                          <div
                            key={c.id}
                            className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between"
                          >
                            <div>
                              <p className="text-xs font-bold text-slate-900">
                                {c.profesor_materia_seccion?.materias?.nombre || 'Curso'}
                              </p>
                              <p className="text-[11px] text-slate-500">
                                {c.profesor_materia_seccion?.grados?.nombre} - Sección{' '}
                                {c.profesor_materia_seccion?.secciones?.letra}
                              </p>
                            </div>
                            <span className="px-2.5 py-1 rounded-lg bg-blue-100 text-blue-800 font-mono text-xs font-bold">
                              {c.hora_inicio?.slice(0, 5)} - {c.hora_fin?.slice(0, 5)}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="text-sm font-bold text-slate-800">Últimas Marcaciones</h2>
                    <Link to="/asistencia" className="text-xs font-bold text-blue-600 hover:underline">
                      Ver historial
                    </Link>
                  </div>

                  {staffData.ultimasMarcaciones.length === 0 ? (
                    <p className="text-xs text-slate-500 py-8 text-center">Sin marcaciones en este mes.</p>
                  ) : (
                    <div className="divide-y divide-slate-100">
                      {staffData.ultimasMarcaciones.map((m) => (
                        <div key={m.id} className="py-2.5 flex items-center justify-between text-xs">
                          <div>
                            <p className="font-bold text-slate-800">{m.fecha}</p>
                            <p className="text-[11px] text-slate-500">
                              Entrada: {m.horaEntrada?.slice(0, 5)} • Salida:{' '}
                              {m.horaSalida ? m.horaSalida.slice(0, 5) : 'Pendiente'}
                            </p>
                          </div>
                          <span
                            className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                              m.estado === 'TARDANZA'
                                ? 'bg-amber-100 text-amber-700'
                                : 'bg-emerald-100 text-emerald-700'
                            }`}
                          >
                            {m.estado}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ================= DASHBOARD PADRE DE FAMILIA ================= */}
          {isPadre && padreData && (
            <div className="space-y-6">
              {padreData.cuotaActual && (
                <div
                  className={`rounded-2xl p-5 border shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                    padreData.cuotaActual.estado === 'CANCELADO'
                      ? 'bg-emerald-50/70 border-emerald-200'
                      : 'bg-amber-50/80 border-amber-200'
                  }`}
                >
                  <div className="flex items-start gap-3.5">
                    <div
                      className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${
                        padreData.cuotaActual.estado === 'CANCELADO'
                          ? 'bg-emerald-600 text-white'
                          : 'bg-amber-500 text-white'
                      }`}
                    >
                      <CreditCard className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-sm font-extrabold text-slate-900">
                          Pensión {MESES_ES[MES_ACTUAL_DEFECTO - 1]} 2026
                        </h2>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                            padreData.cuotaActual.estado === 'CANCELADO'
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-amber-200/80 text-amber-900'
                          }`}
                        >
                          {padreData.cuotaActual.estado === 'CANCELADO'
                            ? 'Cancelado'
                            : 'Pendiente de Pago'}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 mt-1">
                        Cuenta familiar ({padreData.cuotaActual.detalle_hijos}) • Monto:{' '}
                        <strong className="font-mono text-slate-900">
                          S/ {Number(padreData.cuotaActual.monto).toFixed(2)}
                        </strong>
                      </p>
                    </div>
                  </div>

                  <Link
                    to="/mis-pensiones"
                    className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-colors shrink-0 text-center ${
                      padreData.cuotaActual.estado === 'CANCELADO'
                        ? 'bg-white border border-emerald-300 text-emerald-800 hover:bg-emerald-50'
                        : 'bg-blue-600 hover:bg-blue-700 text-white shadow-xs'
                    }`}
                  >
                    {padreData.cuotaActual.estado === 'CANCELADO'
                      ? 'Ver Cronograma de Pagos'
                      : 'Ir a Pagar Pensión'}
                  </Link>
                </div>
              )}

              {padreData.hijosResumen.length === 0 ? (
                <div className="bg-white rounded-2xl p-8 border border-slate-200 text-center text-sm text-slate-500">
                  No se encontraron estudiantes vinculados a tu cuenta de apoderado.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {padreData.hijosResumen.map((h) => (
                    <div
                      key={h.id}
                      className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs space-y-4"
                    >
                      <div className="flex items-start justify-between">
                        <div>
                          <span className="text-[11px] font-bold uppercase text-blue-600">{h.grado}</span>
                          <h2 className="text-lg font-extrabold text-slate-900">{h.nombreCompleto}</h2>
                        </div>
                        <span
                          className={`px-2.5 py-1 rounded-lg text-xs font-bold ${
                            h.hoyReg
                              ? 'bg-emerald-100 text-emerald-700'
                              : diaSemanaActual >= 6
                              ? 'bg-slate-100 text-slate-600'
                              : 'bg-sky-100 text-sky-700'
                          }`}
                        >
                          {h.hoyReg
                            ? `Ingresó ${h.hoyReg.horaEntrada?.slice(0, 5)}`
                            : diaSemanaActual >= 6
                            ? 'Fin de semana'
                            : 'Sin ingreso hoy'}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-100 text-xs">
                        <div className="p-3 rounded-xl bg-emerald-50/70">
                          <p className="text-slate-500 font-medium">Puntuales ({MESES_ES[mesActualNum - 1]})</p>
                          <p className="text-lg font-extrabold text-emerald-700 mt-0.5">{h.puntuales}</p>
                        </div>
                        <div className="p-3 rounded-xl bg-amber-50/70">
                          <p className="text-slate-500 font-medium">Tardanzas ({MESES_ES[mesActualNum - 1]})</p>
                          <p className="text-lg font-extrabold text-amber-700 mt-0.5">{h.tardanzas}</p>
                        </div>
                      </div>

                      <div>
                        <p className="text-xs font-bold text-slate-700 mb-2">Clases de Hoy</p>
                        {h.clasesHoy.length === 0 ? (
                          <p className="text-xs text-slate-400">Sin clases programadas hoy.</p>
                        ) : (
                          <div className="space-y-1.5">
                            {h.clasesHoy.map((c) => (
                              <div
                                key={c.id}
                                className="flex items-center justify-between text-xs bg-slate-50 px-3 py-2 rounded-lg"
                              >
                                <span className="font-semibold text-slate-800">
                                  {c.profesor_materia_seccion?.materias?.nombre}
                                </span>
                                <span className="font-mono text-slate-500">
                                  {c.hora_inicio?.slice(0, 5)} - {c.hora_fin?.slice(0, 5)}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  )
}