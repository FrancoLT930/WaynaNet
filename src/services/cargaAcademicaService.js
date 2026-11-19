import { supabase } from '../lib/supabaseClient'

export const cargaAcademicaService = {
  /**
   * Obtiene la lista exclusiva de docentes (filtrando por rol de PROFESOR o cargo docente)
   */
  async getDocentes() {
    const { data, error } = await supabase
      .from('trabajadores')
      .select(`
        id,
        cargo,
        usuario_id,
        usuarios (
          id,
          nombre,
          apellido,
          dni,
          rol_id,
          roles ( id, nombre )
        )
      `)
      .order('id', { ascending: true })

    if (error) {
      console.error('Error al obtener lista de docentes:', error)
      throw new Error(`Error en tabla trabajadores/usuarios: ${error.message}`)
    }

    const docentes = (data || []).filter((t) => {
      const rolNombre = t.usuarios?.roles?.nombre?.toUpperCase()
      const cargo = t.cargo?.toUpperCase() || ''
      return rolNombre === 'PROFESOR' || cargo.includes('PROFESOR') || cargo.includes('DOCENTE')
    })

    return docentes
  },

  /**
   * Obtiene la carga académica asignada a un docente específico o a todos
   */
  async getCargaDocente(trabajadorId = null) {
    let query = supabase
      .from('profesor_materia_seccion')
      .select(`
        id,
        trabajador_id,
        materia_id,
        grado_id,
        seccion_id,
        anio_id,
        trabajadores (
          id,
          cargo,
          usuarios ( id, nombre, apellido, dni )
        ),
        materias ( id, nombre, codigo ),
        grados ( id, nombre ),
        secciones ( id, letra )
      `)
      .order('id', { ascending: false })

    if (trabajadorId) {
      query = query.eq('trabajador_id', trabajadorId)
    }

    const { data, error } = await query

    if (error) {
      console.error('Error al consultar carga académica:', error)
      throw new Error(`Error al consultar asignaciones: ${error.message}`)
    }

    return data || []
  },

  /**
   * Obtiene los catálogos para llenar los formularios de asignación
   */
  async getOpcionesAsignacion() {
    const { data: grados, error: errGrados } = await supabase
      .from('grados')
      .select('id, nombre, nivel_id')
      .order('id', { ascending: true })

    if (errGrados) {
      console.error('Error al consultar grados:', errGrados)
      throw new Error(`Error en tabla grados: ${errGrados.message}`)
    }

    const { data: secciones, error: errSecciones } = await supabase
      .from('secciones')
      .select('id, letra')
      .order('id', { ascending: true })

    if (errSecciones) {
      console.error('Error al consultar secciones:', errSecciones)
      throw new Error(`Error en tabla secciones: ${errSecciones.message}`)
    }

    const { data: materias, error: errMaterias } = await supabase
      .from('materias')
      .select('id, nombre, codigo')
      .order('nombre', { ascending: true })

    if (errMaterias) {
      console.error('Error al consultar materias:', errMaterias)
      throw new Error(`Error en tabla materias: ${errMaterias.message}`)
    }

    return {
      grados: grados || [],
      secciones: secciones || [],
      materias: materias || []
    }
  },

  /**
   * Obtiene los salones que ya tienen asignada una materia específica
   */
  async getSalonesOcupadosPorMateria(materiaId) {
    if (!materiaId) return []

    const { data, error } = await supabase
      .from('profesor_materia_seccion')
      .select(`
        grado_id, 
        seccion_id, 
        trabajador_id,
        trabajadores ( usuarios ( nombre, apellido ) )
      `)
      .eq('materia_id', materiaId)

    if (error) {
      console.error('Error al consultar salones ocupados:', error)
      return []
    }

    return data || []
  },

  /**
   * Asigna en lote una materia a múltiples salones (Grado + Sección) para un docente
   */
  async asignarCargaLote({ trabajador_id, materia_id, salonesSeleccionados, anio_id = null }) {
    if (!salonesSeleccionados || salonesSeleccionados.length === 0) {
      throw new Error('Debe seleccionar al menos un salón (Grado y Sección).')
    }

    // 1. Obtener asignaciones existentes para evitar duplicados
    const { data: existentes } = await supabase
      .from('profesor_materia_seccion')
      .select('grado_id, seccion_id, trabajador_id')
      .eq('materia_id', materia_id)

    const mapaExistentes = new Set(
      (existentes || []).map((e) => `${e.grado_id}_${e.seccion_id}`)
    )

    const aInsertar = []
    const omitidos = []

    for (const salon of salonesSeleccionados) {
      const key = `${salon.grado_id}_${salon.seccion_id}`
      if (mapaExistentes.has(key)) {
        omitidos.push(salon.nombreSalon)
      } else {
        aInsertar.push({
          trabajador_id: Number(trabajador_id),
          materia_id: Number(materia_id),
          grado_id: Number(salon.grado_id),
          seccion_id: Number(salon.seccion_id),
          anio_id: anio_id ? Number(anio_id) : null
        })
      }
    }

    if (aInsertar.length === 0) {
      throw new Error(
        `No se insertó ninguna asignación. Los salones seleccionados ya tienen asignada esta materia (${omitidos.join(', ')}).`
      )
    }

    const { data, error } = await supabase
      .from('profesor_materia_seccion')
      .insert(aInsertar)
      .select()

    if (error) {
      console.error('Error en asignación masiva:', error)
      throw error
    }

    return {
      insertados: data.length,
      omitidos
    }
  },

  /**
   * Actualiza una asignación académica existente validando que no exista duplicado
   */
  async actualizarCarga(asignacionId, { materia_id, grado_id, seccion_id }) {
    const { data: duplicado, error: errCheck } = await supabase
      .from('profesor_materia_seccion')
      .select(`
        id,
        trabajadores ( usuarios ( nombre, apellido ) )
      `)
      .eq('materia_id', Number(materia_id))
      .eq('grado_id', Number(grado_id))
      .eq('seccion_id', Number(seccion_id))
      .neq('id', asignacionId)
      .maybeSingle()

    if (errCheck) {
      console.error('Error al verificar duplicados:', errCheck)
      throw new Error(`Error al validar disponibilidad del salón: ${errCheck.message}`)
    }

    if (duplicado) {
      const prof = duplicado.trabajadores?.usuarios
      const nombreProf = prof ? `${prof.nombre} ${prof.apellido}` : 'otro docente'
      throw new Error(`Ese curso, grado y sección ya está asignado a ${nombreProf}.`)
    }

    const { data: updatedRows, error: errUpdate } = await supabase
      .from('profesor_materia_seccion')
      .update({
        materia_id: Number(materia_id),
        grado_id: Number(grado_id),
        seccion_id: Number(seccion_id)
      })
      .eq('id', asignacionId)
      .select('id')

    if (errUpdate) {
      console.error('Error al actualizar asignación:', errUpdate)
      throw new Error(`Error al actualizar la asignación: ${errUpdate.message}`)
    }

    if (!updatedRows || updatedRows.length === 0) {
      throw new Error('No se pudo guardar el cambio en la base de datos (verifica permisos RLS de UPDATE en Supabase).')
    }

    return true
  },

  /**
   * Elimina una asignación verificando previamente dependencias
   */
  async eliminarCarga(asignacionId) {
    const { data: horarios } = await supabase
      .from('horarios_clase')
      .select('id')
      .eq('asignacion_id', asignacionId)

    if (horarios && horarios.length > 0) {
      throw new Error(
        'No se puede eliminar la asignación porque tiene horarios de clase vinculados. Elimine los horarios primero.'
      )
    }

    const { data: evaluaciones } = await supabase
      .from('evaluaciones')
      .select('id')
      .eq('asignacion_id', asignacionId)

    if (evaluaciones && evaluaciones.length > 0) {
      throw new Error(
        'No se puede eliminar la asignación porque contiene evaluaciones registradas. Elimine las evaluaciones previamente.'
      )
    }

    const { error: errDelete } = await supabase
      .from('profesor_materia_seccion')
      .delete()
      .eq('id', asignacionId)

    if (errDelete) {
      console.error('Error al eliminar asignación:', errDelete)
      throw errDelete
    }

    return true
  }
}