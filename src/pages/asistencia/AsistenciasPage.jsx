import { useState, useEffect } from 'react'
import {
  Users,
  Briefcase,
  Calendar,
  Clock,
  Download,
  Search,
  CheckCircle,
  AlertTriangle,
  XCircle,
  Edit3,
  ShieldCheck,
  Filter,
  GraduationCap,
  Info,
  ChevronLeft,
  ChevronRight
} from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { attendanceService } from '../../services/attendanceService'
import { configuracionService } from '../../services/configuracionService'

const DIAS_CORTOS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb']

const ESTADOS_META = {
  PRESENTE: { label: 'PRESENTE', badge: 'bg-emerald-100 text-emerald-700' },
  PUNTUAL: { label: 'PUNTUAL', badge: 'bg-emerald-100 text-emerald-700' },
  TARDANZA: { label: 'TARDANZA', badge: 'bg-amber-100 text-amber-700' },
  FALTA: { label: 'FALTA', badge: 'bg-red-100 text-red-700' },
  PENDIENTE: { label: 'PENDIENTE', badge: 'bg-sky-100 text-sky-700' },
  NO_LABORABLE: { label: 'FIN DE SEMANA', badge: 'bg-slate-100 text-slate-600' },
  VACACIONES: { label: 'VACACIONES', badge: 'bg-purple-100 text-purple-700' },
  PROGRAMADO: { label: 'PROGRAMADO', badge: 'bg-slate-100 text-slate-500' }
}

const getBadgeEstado = (estado) => {
  return ESTADOS_META[estado] || { label: estado || 'SIN ESTADO', badge: 'bg-slate-100 text-slate-600' }
}

const esMarcacionAsistida = (estado) =>
  estado === 'PRESENTE' || estado === 'PUNTUAL' || estado === 'TARDANZA'

function formatearFechaConDia(fechaIso) {
  if (!fechaIso) return ''
  const [y, m, d] = fechaIso.split('-').map(Number)
  const dateObj = new Date(y, m - 1, d)
  const diaNombre = DIAS_CORTOS[dateObj.getDay()]
  return `${diaNombre} ${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}/${y}`
}

function moverDiaHabil(fechaIso, direccion) {
  if (!fechaIso) return fechaIso
  const [y, m, d] = fechaIso.split('-').map(Number)
  const dateObj = new Date(y, m - 1, d)
  do {
    dateObj.setDate(dateObj.getDate() + direccion)
  } while (dateObj.getDay() === 0 || dateObj.getDay() === 6)

  const year = dateObj.getFullYear()
  const month = String(dateObj.getMonth() + 1).padStart(2, '0')
  const day = String(dateObj.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export default function AsistenciasPage() {
  const { profile } = useAuth()
  const rol = (profile?.roles?.nombre || '').toUpperCase()
  const isAdmin = rol === 'ADMIN'
  const isPadre = rol === 'PADRE'
  const isTrabajador = rol === 'PROFESOR' || rol === 'TRABAJADOR'

  const hoy = new Date()
  const fechaHoyLocal = `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, '0')}-${String(hoy.getDate()).padStart(2, '0')}`
  const mesActualDefault = `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, '0')}`

  // Estados ADMIN
  const [activeTab, setActiveTab] = useState('ESTUDIANTES')
  const [fecha, setFecha] = useState(fechaHoyLocal)
  const [gradoId, setGradoId] = useState('')
  const [grados, setGrados] = useState([])
  const [search, setSearch] = useState('')

  // Estados MENSUALES (PROFESOR / TRABAJADOR / PADRE)
  const [mes, setMes] = useState(mesActualDefault)
  const [hijos, setHijos] = useState([])
  const [hijoFiltroId, setHijoFiltroId] = useState('TODOS')

  const [records, setRecords] = useState([])
  const [loading, setLoading] = useState(false)

  // Modal para regularizar salida (solo ADMIN)
  const [selectedRecord, setSelectedRecord] = useState(null)
  const [manualDepartureTime, setManualDepartureTime] = useState('16:00')
  const [savingDeparture, setSavingDeparture] = useState(false)

  useEffect(() => {
    if (isAdmin) {
      cargarGrados()
    }
  }, [isAdmin])

  useEffect(() => {
    if (!profile?.id) return
    cargarAsistencias()
  }, [profile?.id, rol, activeTab, fecha, gradoId, mes])

  const cargarGrados = async () => {
    try {
      const gData = await attendanceService.getGrados()
      setGrados(gData)
    } catch (err) {
      console.error('Error al cargar grados:', err)
    }
  }

  const cargarAsistencias = async () => {
    try {
      setLoading(true)
      if (isAdmin) {
        if (activeTab === 'ESTUDIANTES') {
          const data = await attendanceService.getStudentAttendanceReport(fecha, gradoId)
          setRecords(data)
        } else {
          const data = await attendanceService.getWorkerAttendanceReport(fecha)
          setRecords(data)
        }
      } else if (isTrabajador) {
        const data = await attendanceService.getMyWorkerAttendance(profile.id, mes)
        setRecords(data)
      } else if (isPadre) {
        const { hijos: listaHijos, registros } = await attendanceService.getChildrenAttendance(profile.id, mes)
        setHijos(listaHijos)
        setRecords(registros)
      }
    } catch (err) {
      console.error('Error al cargar asistencias:', err)
    } finally {
      setLoading(false)
    }
  }

  // Abrir modal de salida (ADMIN)
  const handleOpenDepartureModal = async (record) => {
    setSelectedRecord(record)
    if (record.horaSalida) {
      setManualDepartureTime(record.horaSalida.substring(0, 5))
    } else {
      try {
        const config = await configuracionService.getConfiguracion()
        const sugerida = config?.hora_salida_sugerida_trabajador || '16:00:00'
        setManualDepartureTime(sugerida.substring(0, 5))
      } catch (err) {
        console.error('Error al obtener hora sugerida:', err)
        setManualDepartureTime('16:00')
      }
    }
  }

  // Filtrado de registros según rol
  const filteredRecords = records.filter((r) => {
    if (isAdmin) {
      const q = search.toLowerCase().trim()
      if (!q) return true
      return r.nombreCompleto.toLowerCase().includes(q) || (r.dni && r.dni.includes(q))
    }
    if (isPadre && hijoFiltroId !== 'TODOS') {
      return Number(r.estudiante_id) === Number(hijoFiltroId)
    }
    return true
  })

  // KPIs
  const totalRegistros = filteredRecords.length
  const totalPresentes = filteredRecords.filter((r) => r.estado === 'PRESENTE' || r.estado === 'PUNTUAL').length
  const totalTardanzas = filteredRecords.filter((r) => r.estado === 'TARDANZA').length
  const totalFaltas = filteredRecords.filter((r) => r.estado === 'FALTA').length
  const totalSalidasPendientes = filteredRecords.filter(
    (r) => esMarcacionAsistida(r.estado) && !r.horaSalida
  ).length

  // Detectar si la fecha seleccionada en Admin es un día especial sin marcaciones
  const estadoEspecialDia = isAdmin
    ? filteredRecords.find((r) =>
        ['VACACIONES', 'NO_LABORABLE', 'PROGRAMADO', 'PENDIENTE'].includes(r.estado)
      )?.estado
    : null

  const calcularHorasTrabajadas = (hEntrada, hSalida) => {
    if (!hEntrada || !hSalida || hEntrada === '--:--:--') return '--'
    const [h1, m1] = hEntrada.split(':').map(Number)
    const [h2, m2] = hSalida.split(':').map(Number)
    const minStart = h1 * 60 + m1
    const minEnd = h2 * 60 + m2
    const diff = minEnd - minStart
    if (diff <= 0) return '0h 0m'
    const hrs = Math.floor(diff / 60)
    const mins = diff % 60
    return `${hrs}h ${mins}m`
  }

  const handleSaveManualDeparture = async (e) => {
    e.preventDefault()
    if (!selectedRecord) return

    try {
      setSavingDeparture(true)
      const formattedTime = `${manualDepartureTime}:00`
      await attendanceService.updateWorkerDepartureTime(selectedRecord.id, formattedTime)
      setSelectedRecord(null)
      cargarAsistencias()
    } catch (err) {
      alert('Error al guardar la hora de salida: ' + err.message)
    } finally {
      setSavingDeparture(false)
    }
  }

  // Exportar reporte a CSV según rol
  const exportToCSV = () => {
    if (filteredRecords.length === 0) return alert('No hay datos para exportar.')

    let headers = []
    let rows = []
    let filename = ''

    if (isAdmin) {
      if (activeTab === 'ESTUDIANTES') {
        headers = ['DNI', 'Estudiante', 'Código', 'Grado', 'Fecha', 'Hora Entrada', 'Estado']
        rows = filteredRecords.map((r) => [
          `"${r.dni || ''}"`,
          `"${r.nombreCompleto}"`,
          `"${r.codigo}"`,
          `"${r.grado}"`,
          `"${r.fecha}"`,
          `"${r.horaEntrada}"`,
          `"${getBadgeEstado(r.estado).label}"`
        ])
      } else {
        headers = [
          'DNI',
          'Trabajador',
          'Cargo',
          'Fecha',
          'Hora Entrada',
          'Hora Salida',
          'Horas Trab.',
          'Estado',
          'Regularizado Admin'
        ]
        rows = filteredRecords.map((r) => [
          `"${r.dni || ''}"`,
          `"${r.nombreCompleto}"`,
          `"${r.cargo}"`,
          `"${r.fecha}"`,
          `"${r.horaEntrada}"`,
          `"${esMarcacionAsistida(r.estado) ? r.horaSalida || 'Pendiente' : '--'}"`,
          `"${calcularHorasTrabajadas(r.horaEntrada, r.horaSalida)}"`,
          `"${getBadgeEstado(r.estado).label}"`,
          `"${r.editadoPorAdmin ? 'SÍ' : 'NO'}"`
        ])
      }
      filename = `Reporte_Asistencia_${activeTab}_${fecha}.csv`
    } else if (isTrabajador) {
      headers = ['Fecha', 'Trabajador', 'Cargo', 'Hora Entrada', 'Hora Salida', 'Horas Trab.', 'Estado', 'Regularizado Admin']
      rows = filteredRecords.map((r) => [
        `"${formatearFechaConDia(r.fecha)}"`,
        `"${r.nombreCompleto}"`,
        `"${r.cargo}"`,
        `"${r.horaEntrada}"`,
        `"${r.horaSalida || 'Pendiente'}"`,
        `"${calcularHorasTrabajadas(r.horaEntrada, r.horaSalida)}"`,
        `"${getBadgeEstado(r.estado).label}"`,
        `"${r.editadoPorAdmin ? 'SÍ' : 'NO'}"`
      ])
      filename = `Mi_Asistencia_${mes}.csv`
    } else {
      headers = ['Fecha', 'Estudiante', 'Grado', 'Hora Entrada', 'Estado']
      rows = filteredRecords.map((r) => [
        `"${formatearFechaConDia(r.fecha)}"`,
        `"${r.nombreCompleto}"`,
        `"${r.grado}"`,
        `"${r.horaEntrada}"`,
        `"${getBadgeEstado(r.estado).label}"`
      ])
      filename = `Asistencia_Hijos_${mes}.csv`
    }

    const csvContent =
      'data:text/csv;charset=utf-8,\uFEFF' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n')
    const encodedUri = encodeURI(csvContent)
    const link = document.createElement('a')
    link.setAttribute('href', encodedUri)
    link.setAttribute('download', filename)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  return (
    <div className="space-y-6 p-6 max-w-7xl mx-auto">
      {/* Cabecera Principal */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            {isAdmin ? 'Control y Registro de Asistencias' : isTrabajador ? 'Mi Asistencia' : 'Asistencia de mis Hijos'}
          </h1>
          <p className="text-sm text-slate-500">
            {isAdmin
              ? 'Monitoreo en tiempo real de ingresos, salidas y tardanzas'
              : isTrabajador
              ? 'Historial mensual de tus marcaciones de ingreso y salida'
              : 'Registro mensual de ingresos al colegio'}
          </p>
        </div>

        {/* Selector de Vista solo para ADMIN */}
        {isAdmin && (
          <div className="flex items-center gap-2 bg-slate-100 p-1.5 rounded-2xl border border-slate-200">
            <button
              onClick={() => {
                setActiveTab('ESTUDIANTES')
                setSearch('')
              }}
              className={`flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-xl transition-all ${
                activeTab === 'ESTUDIANTES'
                  ? 'bg-blue-600 text-white shadow-md shadow-blue-600/30'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Users className="h-4 w-4" /> Estudiantes
            </button>
            <button
              onClick={() => {
                setActiveTab('TRABAJADORES')
                setSearch('')
              }}
              className={`flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-xl transition-all ${
                activeTab === 'TRABAJADORES'
                  ? 'bg-blue-600 text-white shadow-md shadow-blue-600/30'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Briefcase className="h-4 w-4" /> Personal / Docentes
            </button>
          </div>
        )}
      </div>

      {/* Tarjetas KPI Resumen */}
      <div className={`grid grid-cols-2 ${isPadre ? 'lg:grid-cols-3' : 'lg:grid-cols-4'} gap-4`}>
        <div className="rounded-2xl bg-white p-4 border border-slate-200 shadow-xs flex items-center gap-3">
          <div className="p-3 bg-emerald-100 text-emerald-600 rounded-xl">
            <CheckCircle className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-bold text-slate-500 uppercase">Puntuales / Presentes</p>
            <p className="text-xl font-bold text-slate-900">{totalPresentes}</p>
          </div>
        </div>

        <div className="rounded-2xl bg-white p-4 border border-slate-200 shadow-xs flex items-center gap-3">
          <div className="p-3 bg-amber-100 text-amber-600 rounded-xl">
            <Clock className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-bold text-slate-500 uppercase">Tardanzas</p>
            <p className="text-xl font-bold text-slate-900">{totalTardanzas}</p>
          </div>
        </div>

        {isAdmin && (
          <div className="rounded-2xl bg-white p-4 border border-slate-200 shadow-xs flex items-center gap-3">
            <div className="p-3 bg-red-100 text-red-600 rounded-xl">
              <XCircle className="h-6 w-6" />
            </div>
            <div>
              <p className="text-xs font-bold text-slate-500 uppercase">Faltas</p>
              <p className="text-xl font-bold text-slate-900">{totalFaltas}</p>
            </div>
          </div>
        )}

        {(isAdmin && activeTab === 'TRABAJADORES') || isTrabajador ? (
          <div className="rounded-2xl bg-white p-4 border border-slate-200 shadow-xs flex items-center gap-3">
            <div className="p-3 bg-amber-50 text-amber-700 border border-amber-200 rounded-xl">
              <AlertTriangle className="h-6 w-6" />
            </div>
            <div>
              <p className="text-xs font-bold text-slate-500 uppercase">Salidas Pendientes</p>
              <p className="text-xl font-bold text-amber-700">{totalSalidasPendientes}</p>
            </div>
          </div>
        ) : null}

        {(!isAdmin || activeTab === 'ESTUDIANTES') && (
          <div className="rounded-2xl bg-white p-4 border border-slate-200 shadow-xs flex items-center gap-3">
            <div className="p-3 bg-blue-100 text-blue-600 rounded-xl">
              <Users className="h-6 w-6" />
            </div>
            <div>
              <p className="text-xs font-bold text-slate-500 uppercase">
                {isAdmin ? 'Total Registros' : 'Días Registrados'}
              </p>
              <p className="text-xl font-bold text-slate-900">{totalRegistros}</p>
            </div>
          </div>
        )}
      </div>

      {/* Aviso informativo cuando la fecha elegida es vacaciones, fin de semana o día futuro */}
      {isAdmin && estadoEspecialDia && estadoEspecialDia !== 'PENDIENTE' && (
        <div className="p-3.5 rounded-2xl bg-slate-100 border border-slate-200 flex items-center gap-3 text-xs text-slate-700">
          <Info className="h-4 w-4 text-slate-500 shrink-0" />
          <span>
            {estadoEspecialDia === 'VACACIONES' &&
              'Periodo vacacional (Enero – Febrero): no se contabilizan faltas en estas fechas.'}
            {estadoEspecialDia === 'NO_LABORABLE' &&
              'Día no laborable (Sábado / Domingo): no se contabilizan faltas en fines de semana.'}
            {estadoEspecialDia === 'PROGRAMADO' &&
              'Fecha futura: aún no corresponde registrar asistencias ni faltas para este día.'}
          </span>
        </div>
      )}

      {/* Barra de Filtros y Exportación */}
      <div className="rounded-2xl bg-white p-4 border border-slate-200 shadow-xs flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
          {isAdmin ? (
            <>
              {/* Navegador rápido de fecha con salto por día hábil */}
              <div className="flex items-center gap-1.5">
                <div className="flex items-center bg-slate-50 border border-slate-300 rounded-xl overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setFecha((prev) => moverDiaHabil(prev, -1))}
                    title="Día hábil anterior"
                    className="p-2 text-slate-600 hover:bg-slate-200/70 hover:text-slate-900 transition-colors cursor-pointer"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>

                  <div className="flex items-center gap-1.5 px-2.5 py-1.5 border-x border-slate-200 text-xs font-medium">
                    <Calendar className="h-3.5 w-3.5 text-slate-400" />
                    <input
                      type="date"
                      value={fecha}
                      onChange={(e) => {
                        if (e.target.value) setFecha(e.target.value)
                      }}
                      className="bg-transparent focus:outline-none text-slate-900 font-bold"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={() => setFecha((prev) => moverDiaHabil(prev, 1))}
                    title="Siguiente día hábil"
                    className="p-2 text-slate-600 hover:bg-slate-200/70 hover:text-slate-900 transition-colors cursor-pointer"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>

                {fecha !== fechaHoyLocal && (
                  <button
                    type="button"
                    onClick={() => setFecha(fechaHoyLocal)}
                    title="Volver a la fecha actual"
                    className="px-2.5 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 border border-blue-200 text-blue-700 text-xs font-bold transition-colors cursor-pointer"
                  >
                    Hoy
                  </button>
                )}
              </div>

              {activeTab === 'ESTUDIANTES' && (
                <div className="flex items-center gap-2 bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-medium">
                  <Filter className="h-4 w-4 text-slate-400" />
                  <select
                    value={gradoId}
                    onChange={(e) => setGradoId(e.target.value)}
                    className="bg-transparent focus:outline-none text-slate-900 font-bold"
                  >
                    <option value="">Todos los Grados</option>
                    {grados.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.nombre}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="relative flex-1 md:w-64">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  placeholder="Buscar por DNI o Nombre..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 font-medium focus:outline-none focus:border-blue-600 focus:bg-white transition-all"
                />
              </div>
            </>
          ) : (
            <>
              {/* Selector de Mes para Trabajador y Padre */}
              <div className="flex items-center gap-2 bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-medium">
                <Calendar className="h-4 w-4 text-slate-400" />
                <input
                  type="month"
                  value={mes}
                  onChange={(e) => setMes(e.target.value)}
                  className="bg-transparent focus:outline-none text-slate-900 font-bold"
                />
              </div>

              {/* Filtro de hijo si el Padre tiene más de uno */}
              {isPadre && hijos.length > 1 && (
                <div className="flex items-center gap-2 bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-medium">
                  <GraduationCap className="h-4 w-4 text-slate-400" />
                  <select
                    value={hijoFiltroId}
                    onChange={(e) => setHijoFiltroId(e.target.value)}
                    className="bg-transparent focus:outline-none text-slate-900 font-bold"
                  >
                    <option value="TODOS">Todos mis hijos</option>
                    {hijos.map((h) => (
                      <option key={h.id} value={h.id}>
                        {h.nombreCompleto}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </>
          )}
        </div>

        <button
          onClick={exportToCSV}
          className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2.5 rounded-xl text-xs font-bold shadow-md shadow-emerald-600/20 transition-all w-full md:w-auto justify-center"
        >
          <Download className="h-4 w-4" /> Exportar Excel / CSV
        </button>
      </div>

      {/* Tabla Principal */}
      <div className="rounded-2xl bg-white border border-slate-200 shadow-xs overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-slate-500 font-medium text-sm">Cargando registros de asistencia...</div>
        ) : filteredRecords.length === 0 ? (
          <div className="p-12 text-center text-slate-500 font-medium text-sm">
            No se encontraron registros de asistencia para el periodo seleccionado.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 text-slate-500 font-bold uppercase tracking-wider border-b border-slate-200">
                  {isAdmin ? (
                    <>
                      <th className="p-3.5">Persona / Usuario</th>
                      <th className="p-3.5">DNI</th>
                      <th className="p-3.5">{activeTab === 'ESTUDIANTES' ? 'Grado / Código' : 'Cargo'}</th>
                      <th className="p-3.5">Hora Entrada</th>
                      {activeTab === 'TRABAJADORES' && <th className="p-3.5">Hora Salida</th>}
                      {activeTab === 'TRABAJADORES' && <th className="p-3.5">Horas Trab.</th>}
                      <th className="p-3.5 text-center">Estado</th>
                      {activeTab === 'TRABAJADORES' && <th className="p-3.5 text-right">Acción</th>}
                    </>
                  ) : isTrabajador ? (
                    <>
                      <th className="p-3.5">Fecha</th>
                      <th className="p-3.5">Cargo</th>
                      <th className="p-3.5">Hora Entrada</th>
                      <th className="p-3.5">Hora Salida</th>
                      <th className="p-3.5">Horas Trab.</th>
                      <th className="p-3.5 text-center">Estado</th>
                    </>
                  ) : (
                    <>
                      <th className="p-3.5">Fecha</th>
                      <th className="p-3.5">Estudiante</th>
                      <th className="p-3.5">Grado</th>
                      <th className="p-3.5">Hora Entrada</th>
                      <th className="p-3.5 text-center">Estado</th>
                    </>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredRecords.map((r) => {
                  const badgeInfo = getBadgeEstado(r.estado)
                  const asistio = esMarcacionAsistida(r.estado)

                  return (
                    <tr key={r.id} className="hover:bg-slate-50/80 transition-colors">
                      {isAdmin ? (
                        <>
                          <td className="p-3.5 font-bold text-slate-900">{r.nombreCompleto}</td>
                          <td className="p-3.5 text-slate-600">{r.dni || 'Sin DNI'}</td>
                          <td className="p-3.5 text-slate-600">
                            {activeTab === 'ESTUDIANTES' ? `${r.grado} (${r.codigo})` : r.cargo}
                          </td>
                          <td className="p-3.5 font-mono font-bold text-slate-700">{r.horaEntrada}</td>

                          {activeTab === 'TRABAJADORES' && (
                            <td className="p-3.5 font-mono">
                              {r.horaSalida ? (
                                <div className="flex items-center gap-1.5">
                                  <span className="font-bold text-slate-700">{r.horaSalida}</span>
                                  {r.editadoPorAdmin && (
                                    <span
                                      title="Hora ajustada manualmente por Administrador"
                                      className="flex items-center gap-0.5 text-[10px] bg-blue-100 text-blue-700 font-bold px-1.5 py-0.5 rounded-md"
                                    >
                                      <ShieldCheck className="h-3 w-3" /> Admin
                                    </span>
                                  )}
                                </div>
                              ) : !asistio ? (
                                <span className="text-slate-400">--:--:--</span>
                              ) : (
                                <span className="inline-flex items-center gap-1 font-bold text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-md text-[11px]">
                                  <AlertTriangle className="h-3 w-3" /> Salida Pendiente
                                </span>
                              )}
                            </td>
                          )}

                          {activeTab === 'TRABAJADORES' && (
                            <td className="p-3.5 font-mono font-bold text-slate-600">
                              {calcularHorasTrabajadas(r.horaEntrada, r.horaSalida)}
                            </td>
                          )}

                          <td className="p-3.5 text-center">
                            <span
                              className={`inline-block px-2.5 py-1 rounded-lg font-bold text-[10px] uppercase ${badgeInfo.badge}`}
                            >
                              {badgeInfo.label}
                            </span>
                          </td>

                          {activeTab === 'TRABAJADORES' && (
                            <td className="p-3.5 text-right">
                              {asistio && (
                                <button
                                  onClick={() => handleOpenDepartureModal(r)}
                                  className="p-1.5 hover:bg-slate-200 text-slate-600 rounded-lg transition-colors inline-flex items-center gap-1 text-xs font-semibold"
                                  title="Ajustar / Regularizar hora de salida"
                                >
                                  <Edit3 className="h-3.5 w-3.5" /> Salida
                                </button>
                              )}
                            </td>
                          )}
                        </>
                      ) : isTrabajador ? (
                        <>
                          <td className="p-3.5 font-bold text-slate-900">{formatearFechaConDia(r.fecha)}</td>
                          <td className="p-3.5 text-slate-600">{r.cargo}</td>
                          <td className="p-3.5 font-mono font-bold text-slate-700">{r.horaEntrada}</td>
                          <td className="p-3.5 font-mono">
                            {r.horaSalida ? (
                              <div className="flex items-center gap-1.5">
                                <span className="font-bold text-slate-700">{r.horaSalida}</span>
                                {r.editadoPorAdmin && (
                                  <span
                                    title="Hora ajustada manualmente por Administrador"
                                    className="flex items-center gap-0.5 text-[10px] bg-blue-100 text-blue-700 font-bold px-1.5 py-0.5 rounded-md"
                                  >
                                    <ShieldCheck className="h-3 w-3" /> Admin
                                  </span>
                                )}
                              </div>
                            ) : (
                              <span className="inline-flex items-center gap-1 font-bold text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-md text-[11px]">
                                <AlertTriangle className="h-3 w-3" /> Salida Pendiente
                              </span>
                            )}
                          </td>
                          <td className="p-3.5 font-mono font-bold text-slate-600">
                            {calcularHorasTrabajadas(r.horaEntrada, r.horaSalida)}
                          </td>
                          <td className="p-3.5 text-center">
                            <span
                              className={`inline-block px-2.5 py-1 rounded-lg font-bold text-[10px] uppercase ${badgeInfo.badge}`}
                            >
                              {badgeInfo.label}
                            </span>
                          </td>
                        </>
                      ) : (
                        <>
                          <td className="p-3.5 font-bold text-slate-900">{formatearFechaConDia(r.fecha)}</td>
                          <td className="p-3.5 font-semibold text-slate-800">{r.nombreCompleto}</td>
                          <td className="p-3.5 text-slate-600">{r.grado}</td>
                          <td className="p-3.5 font-mono font-bold text-slate-700">{r.horaEntrada}</td>
                          <td className="p-3.5 text-center">
                            <span
                              className={`inline-block px-2.5 py-1 rounded-lg font-bold text-[10px] uppercase ${badgeInfo.badge}`}
                            >
                              {badgeInfo.label}
                            </span>
                          </td>
                        </>
                      )}
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal Regularizar Salida Manual por Admin */}
      {isAdmin && selectedRecord && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl p-6 w-full max-w-md shadow-2xl border border-slate-200 space-y-4">
            <h3 className="text-lg font-bold text-slate-900">Regularizar Hora de Salida</h3>
            <p className="text-xs text-slate-500">
              Registrar salida manual para <strong>{selectedRecord.nombreCompleto}</strong>. Esta acción dejará constancia
              de edición por Administrador.
            </p>

            <form onSubmit={handleSaveManualDeparture} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Hora de Salida</label>
                <input
                  type="time"
                  required
                  value={manualDepartureTime}
                  onChange={(e) => setManualDepartureTime(e.target.value)}
                  className="w-full p-3 bg-slate-50 border border-slate-300 rounded-xl text-sm font-bold text-slate-900 focus:outline-none focus:border-blue-600 focus:bg-white"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setSelectedRecord(null)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={savingDeparture}
                  className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-md shadow-blue-600/20 disabled:opacity-50"
                >
                  {savingDeparture ? 'Guardando...' : 'Guardar y Marcar Admin'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}