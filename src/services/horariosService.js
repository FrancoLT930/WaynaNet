import { supabase } from '../lib/supabaseClient'

const normalizarHora = (h) => (h || '').slice(0, 5)

export const horariosService = {
  /**
   * 1. Trae los cursos asignados a un salón específico desde Carga Académica
   */
  async getCursosPorSalon(gradoId, seccionId) {
    if (!gradoId || !seccionId) return []

    const { data, error } = await supabase
      .from('profesor_materia_seccion')
      .select(`
        id,
        trabajador_id,
        materia_id,
        materias ( id, nombre, codigo ),
        trabajadores (
          id,
          usuarios ( nombre, apellido )
        )
      `)
      .eq('grado_id', gradoId)
      .eq('seccion_id', seccionId)

    if (error) {
      console.error('Error al obtener cursos del salón:', error)
      throw new Error(`Error al consultar cursos: ${error.message}`)
    }

    return data || []
  },

  /**
   * 2. Trae la cuadrícula de clases programadas para un salón
   */
  async getHorarioPorSalon(gradoId, seccionId) {
    if (!gradoId || !seccionId) return []

    const { data, error } = await supabase
      .from('horarios_clase')
      .select(`
        id,
        dia_semana,
        hora_inicio,
        hora_fin,
        asignacion_id,
        profesor_materia_seccion!inner (
          grado_id,
          seccion_id,
          trabajador_id,
          materia_id,
          materias ( id, nombre ),
          trabajadores ( usuarios ( nombre, apellido ) )
        )
      `)
      .eq('profesor_materia_seccion.grado_id', gradoId)
      .eq('profesor_materia_seccion.seccion_id', seccionId)

    if (error) {
      console.error('Error al obtener horario:', error)
      throw new Error(`Error al cargar horario: ${error.message}`)
    }

    return data || []
  },

  /**
   * 3. Registra una nueva clase verificando previamente que no existan choques
   */
  async agregarClase({ asignacion_id, dia_semana, hora_inicio, hora_fin, grado_id, seccion_id, trabajador_id }) {
    const inicioNorm = normalizarHora(hora_inicio)
    const finNorm = normalizarHora(hora_fin)

    const { data: choquesSalon } = await supabase
      .from('horarios_clase')
      .select('hora_inicio, hora_fin, profesor_materia_seccion!inner(grado_id, seccion_id, materias(nombre))')
      .eq('dia_semana', dia_semana)
      .eq('profesor_materia_seccion.grado_id', grado_id)
      .eq('profesor_materia_seccion.seccion_id', seccion_id)

    if (choquesSalon) {
      for (const clase of choquesSalon) {
        const cIni = normalizarHora(clase.hora_inicio)
        const cFin = normalizarHora(clase.hora_fin)
        if (inicioNorm < cFin && finNorm > cIni) {
          throw new Error(`Cruce de horario en el salón: Ya existe una clase de ${clase.profesor_materia_seccion.materias.nombre} de ${cIni} a ${cFin}.`)
        }
      }
    }

    const { data: choquesProfesor } = await supabase
      .from('horarios_clase')
      .select('hora_inicio, hora_fin, profesor_materia_seccion!inner(trabajador_id, grados(nombre), secciones(letra))')
      .eq('dia_semana', dia_semana)
      .eq('profesor_materia_seccion.trabajador_id', trabajador_id)

    if (choquesProfesor) {
      for (const clase of choquesProfesor) {
        const cIni = normalizarHora(clase.hora_inicio)
        const cFin = normalizarHora(clase.hora_fin)
        if (inicioNorm < cFin && finNorm > cIni) {
          throw new Error(`Cruce de profesor: El docente ya dicta clases en ${clase.profesor_materia_seccion.grados.nombre} - ${clase.profesor_materia_seccion.secciones.letra} de ${cIni} a ${cFin}.`)
        }
      }
    }

    const payload = {
      asignacion_id: Number(asignacion_id),
      dia_semana: Number(dia_semana),
      hora_inicio: inicioNorm,
      hora_fin: finNorm,
      aula_id: null
    }

    const { data, error } = await supabase
      .from('horarios_clase')
      .insert([payload])
      .select()

    if (error) {
      throw new Error(`Error al guardar bloque: ${error.message}`)
    }

    return data
  },

  /**
   * 4. Elimina un bloque del horario
   */
  async eliminarClase(horarioId) {
    const { error } = await supabase
      .from('horarios_clase')
      .delete()
      .eq('id', horarioId)

    if (error) {
      throw new Error(`Error al eliminar bloque: ${error.message}`)
    }
    return true
  },

  /**
   * 5. Trae el horario semanal de un DOCENTE a partir de su usuario_id
   */
  async getHorarioPorUsuarioDocente(usuarioId) {
    if (!usuarioId) return []

    const { data: trabajador, error: errTrab } = await supabase
      .from('trabajadores')
      .select('id')
      .eq('usuario_id', usuarioId)
      .maybeSingle()

    if (errTrab) throw new Error(`Error al identificar docente: ${errTrab.message}`)
    if (!trabajador) return []

    const { data, error } = await supabase
      .from('horarios_clase')
      .select(`
        id,
        dia_semana,
        hora_inicio,
        hora_fin,
        asignacion_id,
        profesor_materia_seccion!inner (
          grado_id,
          seccion_id,
          trabajador_id,
          materia_id,
          materias ( id, nombre ),
          grados ( nombre ),
          secciones ( letra )
        )
      `)
      .eq('profesor_materia_seccion.trabajador_id', trabajador.id)

    if (error) throw new Error(`Error al cargar horario del docente: ${error.message}`)
    return data || []
  },

  /**
   * 6. Trae los hijos vinculados a un PADRE (usuario_id) junto con su salón y horario
   */
  async getHijosYHorariosPorApoderado(usuarioId) {
    if (!usuarioId) return []

    const { data: apoderado, error: errApo } = await supabase
      .from('apoderados')
      .select('id')
      .eq('usuario_id', usuarioId)
      .maybeSingle()

    if (errApo) throw new Error(`Error al identificar apoderado: ${errApo.message}`)
    if (!apoderado) return []

    const { data: vinculos, error: errVinc } = await supabase
      .from('estudiante_apoderado')
      .select(`
        estudiante_id,
        estudiantes (
          id,
          nombre,
          apellido,
          codigo_estudiante,
          matriculas (
            id,
            grado_id,
            seccion_id,
            estado,
            grados ( nombre ),
            secciones ( letra )
          )
        )
      `)
      .eq('apoderado_id', apoderado.id)

    if (errVinc) throw new Error(`Error al consultar hijos vinculados: ${errVinc.message}`)
    if (!vinculos || vinculos.length === 0) return []

    const resultado = []
    for (const v of vinculos) {
      const est = v.estudiantes
      if (!est) continue

      const matriculas = est.matriculas || []
      const matActiva = matriculas.find((m) => (m.estado || '').toUpperCase() === 'ACTIVO') || matriculas[0]

      let horario = []
      if (matActiva?.grado_id && matActiva?.seccion_id) {
        horario = await this.getHorarioPorSalon(matActiva.grado_id, matActiva.seccion_id)
      }

      resultado.push({
        estudiante_id: est.id,
        nombreCompleto: `${est.nombre} ${est.apellido}`,
        gradoNombre: matActiva?.grados?.nombre || 'Sin grado asignado',
        seccionLetra: matActiva?.secciones?.letra || '',
        horario
      })
    }

    return resultado
  }
}