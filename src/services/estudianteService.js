import { supabase } from '../lib/supabaseClient'

export const estudianteService = {
  // Obtener todos los estudiantes con su grado y apoderado desde las tablas intermedias
  async getEstudiantes() {
    const { data, error } = await supabase
      .from('estudiantes')
      .select(`
        id,
        codigo_estudiante,
        dni,
        nombre,
        apellido,
        fecha_nacimiento,
        foto_url,
        estudiante_apoderado (
          es_principal,
          apoderados (
            id,
            usuario_id,
            usuarios ( id, dni, nombre, apellido, telefono, email )
          )
        ),
        matriculas (
          id,
          estado,
          grado_id,
          grados (
            id,
            nombre,
            nivel_id,
            niveles_educativos ( nombre )
          )
        )
      `)
      .order('apellido', { ascending: true })

    if (error) {
      console.error('Error al obtener estudiantes:', error)
      throw error
    }

    // Mapeo para adaptar los datos de las relaciones N:M al formato que consumen los componentes
    return (data || []).map((est) => {
      const apodRel =
        est.estudiante_apoderado?.find((a) => a.es_principal) ||
        est.estudiante_apoderado?.[0]
      const apoderadoObj = apodRel?.apoderados || null

      const matRel = est.matriculas?.[0] || null
      const gradoObj = matRel?.grados || null

      return {
        ...est,
        grado_id: matRel?.grado_id || null,
        grados: gradoObj,
        apoderado_id: apoderadoObj?.id || null,
        apoderados: apoderadoObj
      }
    })
  },

  // Obtener el catálogo de apoderados registrados con sus datos de usuario
  async getApoderados() {
    const { data, error } = await supabase
      .from('apoderados')
      .select(`
        id,
        usuario_id,
        usuarios (
          id,
          dni,
          nombre,
          apellido,
          telefono,
          email
        )
      `)

    if (error) {
      console.error('Error al obtener apoderados:', error)
      throw error
    }
    return data || []
  },

  // Obtener catálogo de grados (Inicial y Primaria)
  async getGrados() {
    const { data, error } = await supabase
      .from('grados')
      .select('id, nombre, nivel_id, niveles_educativos(nombre)')
      .order('id', { ascending: true })

    if (error) {
      console.error('Error al obtener grados:', error)
      throw error
    }
    return data || []
  },

  // Registrar un nuevo estudiante y sus registros en estudiante_apoderado y matriculas
  async createEstudiante(studentData) {
    if (!studentData.apoderado_id) {
      throw new Error('Es obligatorio vincular un apoderado para registrar al estudiante.')
    }

    // Generar código único para la columna obligatoria codigo_estudiante
    const codigoEstudiante =
      studentData.codigo_estudiante ||
      `EST-${studentData.dni || Date.now().toString().slice(-6)}`

    // 1. Insertar en tabla estudiantes
    const { data: estudiante, error: errorEst } = await supabase
      .from('estudiantes')
      .insert([
        {
          codigo_estudiante: codigoEstudiante,
          dni: studentData.dni,
          nombre: studentData.nombre,
          apellido: studentData.apellido,
          fecha_nacimiento: studentData.fecha_nacimiento || null
        }
      ])
      .select()
      .single()

    if (errorEst) {
      console.error('Error al crear estudiante:', errorEst)
      throw errorEst
    }

    const estudianteId = estudiante.id

    // 2. Vincular en tabla intermedia estudiante_apoderado
    const { error: errorApod } = await supabase
      .from('estudiante_apoderado')
      .insert([
        {
          estudiante_id: estudianteId,
          apoderado_id: Number(studentData.apoderado_id),
          es_principal: true
        }
      ])

    if (errorApod) {
      console.error('Error al vincular apoderado:', errorApod)
    }

    // 3. Registrar en tabla matriculas si se asignó un grado
    if (studentData.grado_id) {
      const { error: errorMat } = await supabase
        .from('matriculas')
        .insert([
          {
            estudiante_id: estudianteId,
            grado_id: Number(studentData.grado_id),
            fecha_matricula: new Date().toISOString().split('T')[0],
            estado: 'MATRICULADO'
          }
        ])

      if (errorMat) {
        console.error('Error al registrar matrícula:', errorMat)
      }
    }

    return estudiante
  },

  // Actualizar datos del estudiante y sus tablas intermedias
  async updateEstudiante(id, studentData) {
    if (!studentData.apoderado_id) {
      throw new Error('Es obligatorio vincular un apoderado para registrar al estudiante.')
    }

    // 1. Actualizar datos personales
    const { error: errorEst } = await supabase
      .from('estudiantes')
      .update({
        dni: studentData.dni,
        nombre: studentData.nombre,
        apellido: studentData.apellido,
        fecha_nacimiento: studentData.fecha_nacimiento || null
      })
      .eq('id', id)

    if (errorEst) {
      console.error('Error al actualizar estudiante:', errorEst)
      throw errorEst
    }

    // 2. Actualizar o crear vínculo en estudiante_apoderado
    const { data: apodExistente } = await supabase
      .from('estudiante_apoderado')
      .select('id')
      .eq('estudiante_id', id)
      .maybeSingle()

    if (apodExistente) {
      await supabase
        .from('estudiante_apoderado')
        .update({ apoderado_id: Number(studentData.apoderado_id) })
        .eq('estudiante_id', id)
    } else {
      await supabase.from('estudiante_apoderado').insert([
        {
          estudiante_id: id,
          apoderado_id: Number(studentData.apoderado_id),
          es_principal: true
        }
      ])
    }

    // 3. Actualizar o crear registro en matriculas
    if (studentData.grado_id) {
      const { data: matExistente } = await supabase
        .from('matriculas')
        .select('id')
        .eq('estudiante_id', id)
        .maybeSingle()

      if (matExistente) {
        await supabase
          .from('matriculas')
          .update({ grado_id: Number(studentData.grado_id) })
          .eq('estudiante_id', id)
      } else {
        await supabase.from('matriculas').insert([
          {
            estudiante_id: id,
            grado_id: Number(studentData.grado_id),
            fecha_matricula: new Date().toISOString().split('T')[0],
            estado: 'MATRICULADO'
          }
        ])
      }
    }

    return true
  },

  // Eliminar matrícula y sus registros en tablas intermedias
  async deleteEstudiante(id) {
    // Eliminar vínculos en tablas intermedias primero por integridad
    await supabase.from('estudiante_apoderado').delete().eq('estudiante_id', id)
    await supabase.from('matriculas').delete().eq('estudiante_id', id)

    const { data, error } = await supabase
      .from('estudiantes')
      .delete()
      .eq('id', id)

    if (error) {
      console.error('Error al eliminar estudiante:', error)
      throw error
    }
    return data
  }
}