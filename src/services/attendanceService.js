import { supabase } from '../lib/supabaseClient'

/**
 * Obtiene la fecha actual en formato YYYY-MM-DD
 */
const getFechaActual = () => {
  const hoy = new Date()
  const year = hoy.getFullYear()
  const month = String(hoy.getMonth() + 1).padStart(2, '0')
  const day = String(hoy.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

/**
 * Obtiene la hora actual en formato HH:MM:SS (24 horas)
 */
const getHoraActual = () => {
  const hoy = new Date()
  const hours = String(hoy.getHours()).padStart(2, '0')
  const minutes = String(hoy.getMinutes()).padStart(2, '0')
  const seconds = String(hoy.getSeconds()).padStart(2, '0')
  return `${hours}:${minutes}:${seconds}`
}

/**
 * Determina si la marcación es PRESENTE o TARDANZA (Hora límite predeterminada: 08:00 AM)
 */
const calcularEstadoEntrada = (horaLimiteStr = '08:00:00') => {
  const horaActualStr = getHoraActual()
  return horaActualStr <= horaLimiteStr ? 'PRESENTE' : 'TARDANZA'
}

export const attendanceService = {
  /**
   * Procesa la marcación por DNI en el Quiosco
   * @param {string} dni - DNI ingresado (8 dígitos)
   * @param {string} modo - 'ENTRADA' o 'SALIDA'
   */
  async markAttendanceByDni(dni, modo = 'ENTRADA') {
    if (!dni || dni.length !== 8) {
      throw new Error('El DNI debe tener 8 dígitos.')
    }

    const fechaHoy = getFechaActual()
    const horaHoy = getHoraActual()

    // -------------------------------------------------------------
    // 1. BUSCAR EN LA TABLA DE ESTUDIANTES
    // -------------------------------------------------------------
    const { data: estudiante, error: errEstudiante } = await supabase
      .from('estudiantes')
      .select('id, nombre, apellido, dni, foto_url')
      .eq('dni', dni)
      .maybeSingle()

    if (errEstudiante) {
      console.error('Error al buscar estudiante:', errEstudiante)
    }

    if (estudiante) {
      // Verificar si ya registró asistencia el día de hoy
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

      // Si no existe marcación, registrarla
      const estadoCalculado = calcularEstadoEntrada('08:00:00')

      const { data: nuevaAsistencia, error: errInsert } = await supabase
        .from('asistencia_estudiantes')
        .insert([
          {
            estudiante_id: estudiante.id,
            fecha: fechaHoy,
            hora_entrada: horaHoy,
            estado: estadoCalculado
          }
        ])
        .select()
        .single()

      if (errInsert) {
        throw new Error('Error al registrar la asistencia del estudiante.')
      }

      return {
        tipo: 'ESTUDIANTE',
        persona: estudiante,
        yaRegistrado: false,
        estado: estadoCalculado,
        horaEntrada: horaHoy,
        mensaje: `¡Bienvenido(a) ${estudiante.nombre}! Marcación registrada correctamente.`
      }
    }

    // -------------------------------------------------------------
    // 2. BUSCAR EN LA TABLA DE TRABAJADORES 
    // -------------------------------------------------------------
    const { data: usuario, error: errUsuario } = await supabase
      .from('usuarios')
      .select('id, nombre, apellido, dni')
      .eq('dni', dni)
      .maybeSingle()

    if (errUsuario) {
      console.error('Error al buscar usuario:', errUsuario)
    }

    if (usuario) {
      // Buscar el perfil de trabajador asociado
      const { data: trabajador, error: errTrabajador } = await supabase
        .from('trabajadores')
        .select('id, cargo')
        .eq('usuario_id', usuario.id)
        .maybeSingle()

      if (errTrabajador || !trabajador) {
        throw new Error('El DNI ingresado pertenece a un usuario pero no está registrado como trabajador activo.')
      }

      // Verificar registro existente de hoy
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

        const estadoCalculado = calcularEstadoEntrada('08:00:00')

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

        if (errInsertTrabajador) {
          throw new Error('Error al registrar la entrada del trabajador.')
        }

        return {
          tipo: 'TRABAJADOR',
          persona: { ...usuario, cargo: trabajador.cargo },
          yaRegistrado: false,
          estado: estadoCalculado,
          horaEntrada: horaHoy,
          mensaje: `¡Bienvenido(a) ${usuario.nombre}! Entrada registrada correctamente.`
        }
      } else {
        // Modo SALIDA
        if (!asistenciaTrabajador) {
          throw new Error('No puedes registrar salida sin haber marcado una entrada el día de hoy.')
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

        if (errUpdateSalida) {
          throw new Error('Error al registrar la salida del trabajador.')
        }

        return {
          tipo: 'TRABAJADOR',
          persona: { ...usuario, cargo: trabajador.cargo },
          yaRegistrado: false,
          horaSalida: horaHoy,
          mensaje: `¡Hasta luego ${usuario.nombre}! Salida registrada a las ${horaHoy}.`
        }
      }
    }

    // -------------------------------------------------------------
    // 3. SI NO SE ENCONTRÓ EN NINGUNA TABLA
    // -------------------------------------------------------------
    throw new Error('El DNI ingresado no se encuentra registrado en el colegio.')
  },

  /**
   * Obtiene la lista de asistencias de estudiantes del día de hoy
   */
  async getTodayStudentAttendance() {
    const fechaHoy = getFechaActual()
    const { data, error } = await supabase
      .from('asistencia_estudiantes')
      .select(`
        id,
        fecha,
        hora_entrada,
        estado,
        estudiantes (
          id,
          nombre,
          apellido,
          dni,
          codigo_estudiante
        )
      `)
      .eq('fecha', fechaHoy)
      .order('hora_entrada', { ascending: false })

    if (error) throw error
    return data
  },

  /**
   * Obtiene la lista de asistencias de trabajadores del día de hoy
   */
  async getTodayWorkerAttendance() {
    const fechaHoy = getFechaActual()
    const { data, error } = await supabase
      .from('asistencia_trabajadores')
      .select(`
        id,
        fecha,
        hora_entrada,
        hora_salida,
        estado,
        trabajadores (
          id,
          cargo,
          usuarios (
            id,
            nombre,
            apellido,
            dni
          )
        )
      `)
      .eq('fecha', fechaHoy)
      .order('hora_entrada', { ascending: false })

    if (error) throw error
    return data
  }
}