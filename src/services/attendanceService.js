import { supabase } from '../lib/supabaseClient'
import { configuracionService } from './configuracionService'

const getFechaActual = () => {
  const hoy = new Date()
  const year = hoy.getFullYear()
  const month = String(hoy.getMonth() + 1).padStart(2, '0')
  const day = String(hoy.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

const getHoraActual = () => {
  const hoy = new Date()
  const hours = String(hoy.getHours()).padStart(2, '0')
  const minutes = String(hoy.getMinutes()).padStart(2, '0')
  const seconds = String(hoy.getSeconds()).padStart(2, '0')
  return `${hours}:${minutes}:${seconds}`
}

const getRangoMes = (mesStr) => {
  const [year, month] = mesStr.split('-').map(Number)
  const fechaInicio = `${year}-${String(month).padStart(2, '0')}-01`
  const ultimoDia = new Date(year, month, 0).getDate()
  const fechaFin = `${year}-${String(month).padStart(2, '0')}-${String(ultimoDia).padStart(2, '0')}`
  return { fechaInicio, fechaFin }
}

/**
 * Evalúa si la hora actual es menor o igual a la hora límite configurada
 */
const calcularEstadoEntrada = (horaLimiteStr = '08:00:00') => {
  const horaActualStr = getHoraActual()
  const limiteFormatted = horaLimiteStr.length === 5 ? `${horaLimiteStr}:00` : horaLimiteStr
  return horaActualStr <= limiteFormatted ? 'PRESENTE' : 'TARDANZA'
}

/**
 * Determina el estado cuando no existe marcación registrada en una fecha:
 * - Enero y Febrero -> VACACIONES
 * - Sábado y Domingo -> NO_LABORABLE
 * - Fecha posterior a hoy -> PROGRAMADO
 * - Fecha igual a hoy -> PENDIENTE
 * - Día hábil pasado (Mar-Dic) -> FALTA
 */
const evaluarEstadoSinRegistro = (fechaIso) => {
  if (!fechaIso) return 'FALTA'
  const hoyStr = getFechaActual()
  const [year, month, day] = fechaIso.split('-').map(Number)

  if (month === 1 || month === 2) {
    return 'VACACIONES'
  }

  const diaSemana = new Date(year, month - 1, day).getDay() // 0 = Dom, 6 = Sáb
  if (diaSemana === 0 || diaSemana === 6) {
    return 'NO_LABORABLE'
  }

  if (fechaIso > hoyStr) {
    return 'PROGRAMADO'
  }

  if (fechaIso === hoyStr) {
    return 'PENDIENTE'
  }

  return 'FALTA'
}

export const attendanceService = {
  // -------------------------------------------------------------
  // REGISTRO DESDE EL QUIOSCO POR DNI
  // -------------------------------------------------------------
  async markAttendanceByDni(dni, modo = 'ENTRADA') {
    if (!dni || dni.length !== 8) {
      throw new Error('El DNI debe tener 8 dígitos.')
    }

    const fechaHoy = getFechaActual()
    const horaHoy = getHoraActual()

    let horaLimite = '08:00:00'
    try {
      const config = await configuracionService.getConfiguracion()
      if (config?.hora_limite_entrada) {
        horaLimite = config.hora_limite_entrada
      }
    } catch (errConfig) {
      console.warn('No se pudo cargar la hora límite de la BD, usando 08:00:00 por defecto:', errConfig)
    }

    // 1. Estudiantes
    const { data: estudiante } = await supabase
      .from('estudiantes')
      .select('id, nombre, apellido, dni, foto_url')
      .eq('dni', dni)
      .maybeSingle()

    if (estudiante) {
      const { data: asistenciaExistente } = await supabase
        .from('asistencia_estudiantes')
        .select('*')
        .eq('estudiante_id', estudiante.id)
        .eq('fecha', fechaHoy)
        .maybeSingle()

      if (asistenciaExistente) {
        return {
          tipo: 'ESTUDIANTE',
          persona: estudiante,
          yaRegistrado: true,
          estado: asistenciaExistente.estado,
          horaEntrada: asistenciaExistente.hora_entrada,
          mensaje: `El estudiante ${estudiante.nombre} ${estudiante.apellido} ya registró su asistencia hoy a las ${asistenciaExistente.hora_entrada}.`
        }
      }

      const estadoCalculado = calcularEstadoEntrada(horaLimite)

      const { error: errInsert } = await supabase
        .from('asistencia_estudiantes')
        .insert([
          {
            estudiante_id: estudiante.id,
            fecha: fechaHoy,
            hora_entrada: horaHoy,
            estado: estadoCalculado
          }
        ])

      if (errInsert) throw new Error('Error al registrar asistencia del estudiante.')

      return {
        tipo: 'ESTUDIANTE',
        persona: estudiante,
        yaRegistrado: false,
        estado: estadoCalculado,
        horaEntrada: horaHoy,
        mensaje: `¡Bienvenido(a) ${estudiante.nombre}! Marcación registrada.`
      }
    }

    // 2. Trabajadores / Profesores
    const { data: usuario } = await supabase
      .from('usuarios')
      .select('id, nombre, apellido, dni')
      .eq('dni', dni)
      .maybeSingle()

    if (usuario) {
      const { data: trabajador } = await supabase
        .from('trabajadores')
        .select('id, cargo')
        .eq('usuario_id', usuario.id)
        .maybeSingle()

      if (!trabajador) {
        throw new Error('El DNI ingresado no está registrado como trabajador activo.')
      }

      const { data: asistenciaTrabajador } = await supabase
        .from('asistencia_trabajadores')
        .select('*')
        .eq('trabajador_id', trabajador.id)
        .eq('fecha', fechaHoy)
        .maybeSingle()

      if (modo === 'ENTRADA') {
        if (asistenciaTrabajador) {
          return {
            tipo: 'TRABAJADOR',
            persona: { ...usuario, cargo: trabajador.cargo },
            yaRegistrado: true,
            estado: asistenciaTrabajador.estado,
            horaEntrada: asistenciaTrabajador.hora_entrada,
            mensaje: `${usuario.nombre} ${usuario.apellido} ya registró su ingreso a las ${asistenciaTrabajador.hora_entrada}.`
          }
        }

        const estadoCalculado = calcularEstadoEntrada(horaLimite)

        const { error: errInsertTrabajador } = await supabase
          .from('asistencia_trabajadores')
          .insert([
            {
              trabajador_id: trabajador.id,
              fecha: fechaHoy,
              hora_entrada: horaHoy,
              estado: estadoCalculado
            }
          ])

        if (errInsertTrabajador) throw new Error('Error al registrar la entrada.')

        return {
          tipo: 'TRABAJADOR',
          persona: { ...usuario, cargo: trabajador.cargo },
          yaRegistrado: false,
          estado: estadoCalculado,
          horaEntrada: horaHoy,
          mensaje: `¡Bienvenido(a) ${usuario.nombre}! Entrada registrada.`
        }
      } else {
        if (!asistenciaTrabajador) {
          throw new Error('No puedes registrar salida sin haber marcado una entrada hoy.')
        }

        if (asistenciaTrabajador.hora_salida) {
          return {
            tipo: 'TRABAJADOR',
            persona: { ...usuario, cargo: trabajador.cargo },
            yaRegistrado: true,
            horaSalida: asistenciaTrabajador.hora_salida,
            mensaje: `${usuario.nombre} ${usuario.apellido} ya registró su salida a las ${asistenciaTrabajador.hora_salida}.`
          }
        }

        const { error: errUpdateSalida } = await supabase
          .from('asistencia_trabajadores')
          .update({ hora_salida: horaHoy })
          .eq('id', asistenciaTrabajador.id)

        if (errUpdateSalida) throw new Error('Error al registrar la salida.')

        return {
          tipo: 'TRABAJADOR',
          persona: { ...usuario, cargo: trabajador.cargo },
          yaRegistrado: false,
          horaSalida: horaHoy,
          mensaje: `¡Hasta luego ${usuario.nombre}! Salida registrada a las ${horaHoy}.`
        }
      }
    }

    throw new Error('El DNI ingresado no se encuentra registrado.')
  },

  // -------------------------------------------------------------
  // REPORTE DE ESTUDIANTES - VISTA ADMIN
  // -------------------------------------------------------------
  async getStudentAttendanceReport(fecha = getFechaActual(), gradoId = '') {
    const { data: listaEstudiantes, error: errEst } = await supabase
      .from('estudiantes')
      .select(`
        id, dni, nombre, apellido, codigo_estudiante,
        matriculas (
          grado_id,
          grados ( id, nombre )
        )
      `)

    if (errEst) throw errEst

    const estudiantesFiltrados = (listaEstudiantes || []).filter((est) => {
      if (!gradoId) return true
      const grad = est.matriculas?.[0]?.grado_id
      return Number(grad) === Number(gradoId)
    })

    const { data: marcaciones, error: errMarc } = await supabase
      .from('asistencia_estudiantes')
      .select('*')
      .eq('fecha', fecha)

    if (errMarc) throw errMarc

    const mapMarcaciones = new Map((marcaciones || []).map((m) => [m.estudiante_id, m]))
    const estadoSinMarca = evaluarEstadoSinRegistro(fecha)

    return estudiantesFiltrados.map((est) => {
      const marc = mapMarcaciones.get(est.id)
      const gradoNombre = est.matriculas?.[0]?.grados?.nombre || 'Sin Grado'

      if (marc) {
        return {
          id: marc.id,
          estudiante_id: est.id,
          dni: est.dni,
          nombreCompleto: `${est.apellido}, ${est.nombre}`,
          codigo: est.codigo_estudiante || 'S/C',
          grado: gradoNombre,
          fecha: marc.fecha,
          horaEntrada: marc.hora_entrada,
          estado: marc.estado || 'PRESENTE'
        }
      }

      return {
        id: `sin-marca-${est.id}`,
        estudiante_id: est.id,
        dni: est.dni,
        nombreCompleto: `${est.apellido}, ${est.nombre}`,
        codigo: est.codigo_estudiante || 'S/C',
        grado: gradoNombre,
        fecha,
        horaEntrada: '--:--:--',
        estado: estadoSinMarca
      }
    })
  },

  // -------------------------------------------------------------
  // REPORTE DE TRABAJADORES - VISTA ADMIN
  // -------------------------------------------------------------
  async getWorkerAttendanceReport(fecha = getFechaActual()) {
    const { data: trabajadores, error: errTrab } = await supabase
      .from('trabajadores')
      .select(`
        id, cargo, estado,
        usuarios ( id, dni, nombre, apellido, rol_id, roles ( nombre ) )
      `)
      .ilike('estado', 'activo')

    if (errTrab) throw errTrab

    const { data: marcaciones, error: errMarc } = await supabase
      .from('asistencia_trabajadores')
      .select('*')
      .eq('fecha', fecha)

    if (errMarc) throw errMarc

    const mapMarcaciones = new Map((marcaciones || []).map((m) => [m.trabajador_id, m]))
    const estadoSinMarca = evaluarEstadoSinRegistro(fecha)

    return (trabajadores || []).map((t) => {
      const u = t.usuarios || {}
      const marc = mapMarcaciones.get(t.id)

      if (marc) {
        return {
          id: marc.id,
          trabajador_id: t.id,
          dni: u.dni,
          nombreCompleto: `${u.apellido || ''}, ${u.nombre || ''}`,
          cargo: t.cargo || u.roles?.nombre || 'Personal',
          fecha: marc.fecha,
          horaEntrada: marc.hora_entrada,
          horaSalida: marc.hora_salida || null,
          estado: marc.estado || 'PRESENTE',
          editadoPorAdmin: marc.editado_por_admin || false
        }
      }

      return {
        id: `sin-marca-trab-${t.id}`,
        trabajador_id: t.id,
        dni: u.dni,
        nombreCompleto: `${u.apellido || ''}, ${u.nombre || ''}`,
        cargo: t.cargo || u.roles?.nombre || 'Personal',
        fecha,
        horaEntrada: '--:--:--',
        horaSalida: null,
        estado: estadoSinMarca,
        editadoPorAdmin: false
      }
    })
  },

  // -------------------------------------------------------------
  // HISTORIAL MENSUAL PROPIO (DOCENTE / TRABAJADOR)
  // -------------------------------------------------------------
  async getMyWorkerAttendance(usuarioId, mesStr) {
    if (!usuarioId || !mesStr) return []

    const { data: trabajador, error: errTrab } = await supabase
      .from('trabajadores')
      .select('id, cargo, usuarios ( dni, nombre, apellido )')
      .eq('usuario_id', usuarioId)
      .maybeSingle()

    if (errTrab) throw errTrab
    if (!trabajador) return []

    const { fechaInicio, fechaFin } = getRangoMes(mesStr)

    const { data: marcaciones, error: errMarc } = await supabase
      .from('asistencia_trabajadores')
      .select('*')
      .eq('trabajador_id', trabajador.id)
      .gte('fecha', fechaInicio)
      .lte('fecha', fechaFin)
      .order('fecha', { ascending: false })

    if (errMarc) throw errMarc

    const u = trabajador.usuarios || {}
    return (marcaciones || []).map((m) => ({
      id: m.id,
      trabajador_id: trabajador.id,
      dni: u.dni || '',
      nombreCompleto: `${u.apellido || ''}, ${u.nombre || ''}`,
      cargo: trabajador.cargo || 'Personal',
      fecha: m.fecha,
      horaEntrada: m.hora_entrada,
      horaSalida: m.hora_salida || null,
      estado: m.estado || 'PRESENTE',
      editadoPorAdmin: m.editado_por_admin || false
    }))
  },

  // -------------------------------------------------------------
  // HISTORIAL MENSUAL DE HIJOS (PADRE DE FAMILIA)
  // -------------------------------------------------------------
  async getChildrenAttendance(usuarioId, mesStr) {
    if (!usuarioId || !mesStr) return { hijos: [], registros: [] }

    const { data: apoderado, error: errApo } = await supabase
      .from('apoderados')
      .select('id')
      .eq('usuario_id', usuarioId)
      .maybeSingle()

    if (errApo) throw errApo
    if (!apoderado) return { hijos: [], registros: [] }

    const { data: vinculos, error: errVinc } = await supabase
      .from('estudiante_apoderado')
      .select(`
        estudiante_id,
        estudiantes (
          id, dni, nombre, apellido, codigo_estudiante,
          matriculas (
            grado_id,
            estado,
            grados ( nombre )
          )
        )
      `)
      .eq('apoderado_id', apoderado.id)

    if (errVinc) throw errVinc
    if (!vinculos || vinculos.length === 0) return { hijos: [], registros: [] }

    const hijos = vinculos
      .map((v) => v.estudiantes)
      .filter(Boolean)
      .map((est) => {
        const mats = est.matriculas || []
        const matActiva = mats.find((m) => (m.estado || '').toUpperCase() === 'ACTIVO') || mats[0]
        return {
          id: est.id,
          dni: est.dni,
          nombreCompleto: `${est.nombre} ${est.apellido}`,
          codigo: est.codigo_estudiante || 'S/C',
          grado: matActiva?.grados?.nombre || 'Sin Grado'
        }
      })

    const hijosIds = hijos.map((h) => h.id)
    if (hijosIds.length === 0) return { hijos: [], registros: [] }

    const { fechaInicio, fechaFin } = getRangoMes(mesStr)

    const { data: marcaciones, error: errMarc } = await supabase
      .from('asistencia_estudiantes')
      .select('*')
      .in('estudiante_id', hijosIds)
      .gte('fecha', fechaInicio)
      .lte('fecha', fechaFin)
      .order('fecha', { ascending: false })

    if (errMarc) throw errMarc

    const mapHijos = new Map(hijos.map((h) => [h.id, h]))

    const registros = (marcaciones || []).map((m) => {
      const hijo = mapHijos.get(m.estudiante_id) || {}
      return {
        id: m.id,
        estudiante_id: m.estudiante_id,
        dni: hijo.dni || '',
        nombreCompleto: hijo.nombreCompleto || 'Estudiante',
        codigo: hijo.codigo || 'S/C',
        grado: hijo.grado || 'Sin Grado',
        fecha: m.fecha,
        horaEntrada: m.hora_entrada,
        estado: m.estado || 'PRESENTE'
      }
    })

    return { hijos, registros }
  },

  // -------------------------------------------------------------
  // REGULARIZACIÓN MANUAL DE SALIDA O HORA POR ADMINISTRADOR
  // -------------------------------------------------------------
  async updateWorkerDepartureTime(asistenciaId, horaSalida) {
    const { data, error } = await supabase
      .from('asistencia_trabajadores')
      .update({
        hora_salida: horaSalida,
        editado_por_admin: true
      })
      .eq('id', asistenciaId)
      .select()

    if (error) throw error
    return data
  },

  // Obtener catálogo de grados para el filtro
  async getGrados() {
    const { data } = await supabase.from('grados').select('id, nombre').order('id', { ascending: true })
    return data || []
  }
}