import { useState, useEffect } from 'react'
import { Link, useOutletContext } from 'react-router-dom'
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
  ArrowUpRight,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  ChevronRight
} from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { attendanceService } from '../../services/attendanceService'
import { boletasService } from '../../services/boletasService'
import { horariosService } from '../../services/horariosService'

const MESES_ES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
]

const DIAS_ES = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado']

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

  const hoy = new Date()
  const fechaHoy = getFechaLocalISO()
  const mesActualStr = getMesLocalISO()
  const anioActual = hoy.getFullYear()
  const mesActualNum = hoy.getMonth() + 1
  const diaSemanaActual = hoy.getDay() === 0 ? 7 : hoy.getDay()

  useEffect(() => {
    if (!profile?.id) return
    cargarDatosDashboard()
  }, [profile?.id, rol])

  const cargarDatosDashboard = async () => {
    try {
      setLoading(true)

      if (isAdmin) {
        const [estudiantesHoy, trabajadoresHoy, boletasMes] = await Promise.all([
          attendanceService.getStudentAttendanceReport(fechaHoy),
          attendanceService.getWorkerAttendanceReport(fechaHoy),
          boletasService.getEstadoMensualPersonal(anioActual, mesActualNum)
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

        const boletasPublicadas = boletasMes.filter((b) => Boolean(b.boleta)).length
        const boletasPendientes = boletasMes.filter((b) => !b.boleta)

        const mapaGrados = new Map()
        for (const est of estudiantesHoy) {
          const g = est.grado || 'Sin Grado'
          if (!mapaGrados.has(g)) {
            mapaGrados.set(g, { grado: g, total: 0, presentes: 0, tardanzas: 0, faltas: 0 })
          }
          const item = mapaGrados.get(g)
          item.total += 1
          if (est.estado === 'PRESENTE' || est.estado === 'PUNTUAL') item.presentes += 1
          else if (est.estado === 'TARDANZA') {
            item.presentes += 1
            item.tardanzas += 1
          } else if (est.estado === 'FALTA') item.faltas += 1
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
          boletasPublicadas,
          totalPersonalBoletas: boletasMes.length,
          boletasPendientes,
          resumenGrados: Array.from(mapaGrados.values())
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
        const [{ hijos, registros }, hijosHorarios] = await Promise.all([
          attendanceService.getChildrenAttendance(profile.id, mesActualStr),
          horariosService.getHijosYHorariosPorApoderado(profile.id)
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

        setPadreData({
          hijosResumen,
          ultimosRegistros: (registros || []).slice(0, 6)
        })
      }
    } catch (err) {
      console.error('Error al cargar dashboard:', err)
    } finally {
      setLoading(false)
    }
  }

  // Definición de botones con paleta Modern SaaS Pastel por rol para la VISTA SIMPLIFICADA
  const getAccionesSimplificadas = () => {
    if (isAdmin) {
      return [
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
          color: 'emerald'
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
        {/* Banner Hero Institucional */}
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

            {/* Píldora de estado rápido del día según rol */}
            {!loading && (
              <div className="bg-white/10 border border-white/15 backdrop-blur-xs rounded-2xl p-4 min-w-[230px]">
                {isAdmin && adminData && (
                  <div className="space-y-1">
                    <p className="text-[11px] uppercase tracking-wider text-blue-200 font-bold">Resumen de Hoy</p>
                    <p className="text-lg font-extrabold text-white">
                      {adminData.estadoEspecialEst === 'NO_LABORABLE'
                        ? 'Fin de Semana'
                        : adminData.estadoEspecialEst === 'VACACIONES'
                        ? 'Periodo Vacacional'
                        : `${adminData.estPresentes} / ${adminData.totalEstudiantes} Alumnos`}
                    </p>
                    <p className="text-xs text-blue-100">
                      Boletas {MESES_ES[mesActualNum - 1]}: {adminData.boletasPublicadas}/{adminData.totalPersonalBoletas}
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
                  <div className="space-y-1">
                    <p className="text-[11px] uppercase tracking-wider text-blue-200 font-bold">Estado Escolar Hoy</p>
                    {padreData.hijosResumen.length === 0 ? (
                      <p className="text-sm font-bold text-white">Sin estudiantes vinculados</p>
                    ) : (
                      padreData.hijosResumen.map((h) => (
                        <p key={h.id} className="text-xs text-white font-semibold">
                          • {h.nombreCompleto.split(' ')[0]}:{' '}
                          <span className="text-amber-300">
                            {h.hoyReg
                              ? `Ingresó ${h.hoyReg.horaEntrada?.slice(0, 5)}`
                              : diaSemanaActual >= 6
                              ? 'Fin de semana'
                              : 'Aún sin ingreso'}
                          </span>
                        </p>
                      ))
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Grilla de Botones Grandes Codificados por Color Pastel */}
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
  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Cabecera */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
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

        <div className="flex items-center gap-2">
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
              to="/boletas"
              className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-xs font-bold text-white shadow-xs transition-colors"
            >
              Gestionar Boletas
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
                    <div className="p-2 rounded-xl bg-emerald-50 text-emerald-600">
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

                <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase text-slate-400">
                      Boletas ({MESES_ES[mesActualNum - 1]})
                    </span>
                    <div className="p-2 rounded-xl bg-amber-50 text-amber-600">
                      <FileText className="w-5 h-5" />
                    </div>
                  </div>
                  <p className="text-2xl font-extrabold text-slate-900 mt-3">
                    {adminData.boletasPublicadas} / {adminData.totalPersonalBoletas}
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    {adminData.boletasPendientes.length} pendientes de subir
                  </p>
                </div>

                <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase text-slate-400">Cobertura Boletas</span>
                    <div className="p-2 rounded-xl bg-purple-50 text-purple-600">
                      <CheckCircle2 className="w-5 h-5" />
                    </div>
                  </div>
                  <p className="text-2xl font-extrabold text-slate-900 mt-3">
                    {adminData.totalPersonalBoletas > 0
                      ? Math.round((adminData.boletasPublicadas / adminData.totalPersonalBoletas) * 100)
                      : 0}
                    %
                  </p>
                  <div className="w-full bg-slate-100 h-2 rounded-full mt-2 overflow-hidden">
                    <div
                      className="bg-purple-600 h-full rounded-full transition-all"
                      style={{
                        width: `${
                          adminData.totalPersonalBoletas > 0
                            ? (adminData.boletasPublicadas / adminData.totalPersonalBoletas) * 100
                            : 0
                        }%`
                      }}
                    />
                  </div>
                </div>
              </div>

              {/* Fila 2: Panel de Control Rápido de Módulos (Estilo Bento) */}
              <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs">
                <h2 className="text-sm font-bold text-slate-800 mb-3">Panel de Control de Módulos</h2>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                  {[
                    { label: 'Asistencia', sub: 'Control diario', path: '/asistencia', icon: Clock, color: 'bg-blue-50 text-blue-600' },
                    { label: 'Estudiantes', sub: 'Matrículas', path: '/estudiantes', icon: GraduationCap, color: 'bg-amber-50 text-amber-600' },
                    { label: 'Usuarios', sub: 'Roles y cuentas', path: '/usuarios', icon: Users, color: 'bg-purple-50 text-purple-600' },
                    { label: 'Carga Acad.', sub: 'Asignaciones', path: '/carga-academica', icon: UserCheck, color: 'bg-emerald-50 text-emerald-600' },
                    { label: 'Horarios', sub: 'Aulas y bloques', path: '/horarios', icon: Calendar, color: 'bg-sky-50 text-sky-600' },
                    { label: 'Boletas', sub: 'Planilla PDF', path: '/boletas', icon: FileText, color: 'bg-rose-50 text-rose-600' }
                  ].map((mod) => {
                    const Icon = mod.icon
                    return (
                      <Link
                        key={mod.path}
                        to={mod.path}
                        className="p-3.5 rounded-xl border border-slate-200 hover:border-blue-300 hover:bg-slate-50 transition-all flex flex-col justify-between gap-2"
                      >
                        <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${mod.color}`}>
                          <Icon className="w-4 h-4" />
                        </div>
                        <div>
                          <p className="text-xs font-bold text-slate-900">{mod.label}</p>
                          <p className="text-[11px] text-slate-500">{mod.sub}</p>
                        </div>
                      </Link>
                    )
                  })}
                </div>
              </div>

              {/* Fila 3: Asistencia por Grado + Alertas Operativas */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs">
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <h2 className="text-sm font-bold text-slate-800">Asistencia por Grado (Hoy)</h2>
                      <p className="text-xs text-slate-500">Distribución de ingresos por salón matriculado</p>
                    </div>
                    <Link to="/asistencia" className="text-xs font-bold text-blue-600 hover:underline">
                      Ver detalle
                    </Link>
                  </div>

                  {adminData.resumenGrados.length === 0 ? (
                    <p className="text-xs text-slate-500 py-8 text-center">No hay grados con alumnos registrados.</p>
                  ) : (
                    <div className="space-y-3">
                      {adminData.resumenGrados.map((g) => {
                        const pct = g.total > 0 ? Math.round((g.presentes / g.total) * 100) : 0
                        return (
                          <div key={g.grado} className="space-y-1">
                            <div className="flex items-center justify-between text-xs">
                              <span className="font-bold text-slate-700">{g.grado}</span>
                              <span className="text-slate-500 font-medium">
                                {adminData.estadoEspecialEst
                                  ? `${g.total} matriculados`
                                  : `${g.presentes}/${g.total} (${pct}%)`}
                              </span>
                            </div>
                            <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                              <div
                                className="h-full bg-blue-600 rounded-full transition-all"
                                style={{ width: `${adminData.estadoEspecialEst ? 100 : pct}%` }}
                              />
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  )}
                </div>

                {/* Alertas Operativas */}
                <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs space-y-4">
                  <h2 className="text-sm font-bold text-slate-800">Alertas y Pendientes</h2>

                  <div className="space-y-3">
                    <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-amber-900 flex items-center gap-1.5">
                          <AlertTriangle className="w-4 h-4 text-amber-600" />
                          Boletas pendientes ({MESES_ES[mesActualNum - 1]})
                        </span>
                        <span className="text-xs font-extrabold text-amber-800">
                          {adminData.boletasPendientes.length}
                        </span>
                      </div>
                      <p className="text-[11px] text-amber-800/80">
                        {adminData.boletasPendientes.length === 0
                          ? 'Todo el personal activo ya tiene su boleta publicada.'
                          : `Faltan subir boletas de ${adminData.boletasPendientes.length} trabajadores.`}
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
                {/* Agenda de clases hoy (solo Profesor) */}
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

                {/* Últimas 5 marcaciones */}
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