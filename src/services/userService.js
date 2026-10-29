import { supabase } from '../lib/supabaseClient'
import { createClient } from '@supabase/supabase-js'

// Cliente aislado para signUp: evita que el nuevo usuario inicie sesión y sobrescriba el localStorage del Admin
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

const supabaseAdminSignUp = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: false // Mantiene intacta la sesión actual del navegador
  }
})

export const userService = {
  // Obtener todos los usuarios con rol, ficha de trabajador y asignaciones de materias/grados
  async getUsers() {
    const { data, error } = await supabase
      .from('usuarios')
      .select(`
        id,
        dni,
        nombre,
        apellido,
        email,
        telefono,
        preferencia_vista,
        creado_en,
        rol_id,
        roles ( id, nombre ),
        trabajadores (
          id,
          departamento_id,
          cargo,
          estado,
          profesor_materia_seccion (
            materia_id,
            grado_id
          )
        )
      `)
      .order('creado_en', { ascending: false })

    if (error) {
      console.error('Error al obtener usuarios:', error)
      throw error
    }

    return data
  },

  // Obtener roles disponibles para el formulario (oculta KIOSKO y ESTUDIANTE)
  async getRoles() {
    const { data, error } = await supabase
      .from('roles')
      .select('id, nombre')
      .not('nombre', 'ilike', '%kiosko%')
      .not('nombre', 'ilike', '%estudiante%')
      .order('id', { ascending: true })

    if (error) {
      console.error('Error al obtener roles:', error)
      throw error
    }

    return data
  },

  // Obtener áreas / departamentos para el personal
  async getDepartamentos() {
    const { data, error } = await supabase
      .from('departamentos_areas')
      .select('id, nombre')
      .order('nombre', { ascending: true })

    if (error) {
      console.error('Error al obtener departamentos:', error)
      throw error
    }

    return data
  },

  // Obtener materias para asignación docente
  async getMaterias() {
    const { data, error } = await supabase
      .from('materias')
      .select('id, nombre, codigo')
      .order('nombre', { ascending: true })

    if (error) {
      console.error('Error al obtener materias:', error)
      throw error
    }

    return data
  },

  // Obtener grados (Inicial y Primaria)
  async getGrados() {
    const { data, error } = await supabase
      .from('grados')
      .select('id, nombre, nivel_id, niveles_educativos(nombre)')
      .order('id', { ascending: true })

    if (error) {
      console.error('Error al obtener grados:', error)
      throw error
    }

    return data
  },

  // Crear usuario en Auth + public.usuarios + (apoderados / trabajadores / profesor_materia_seccion)
  async createUser(userData) {
    // 1. Crear la cuenta usando el cliente aislado (no afecta la sesión del Admin)
    const { data: authData, error: authError } = await supabaseAdminSignUp.auth.signUp({
      email: userData.email,
      password: userData.password,
      options: {
        data: {
          nombre: userData.nombre,
          apellido: userData.apellido,
          dni: userData.dni
        }
      }
    })

    if (authError) {
      console.error('Error en Supabase Auth:', authError)
      throw new Error(authError.message || 'Error al registrar las credenciales de acceso.')
    }

    const newUserId = authData.user?.id

    if (!newUserId) {
      throw new Error('No se pudo generar el UUID del usuario en Supabase Auth.')
    }

    // 2. Crear el registro público en la tabla 'usuarios'
    const { data: usuarioData, error: usuarioError } = await supabase
      .from('usuarios')
      .insert([
        {
          id: newUserId,
          dni: userData.dni,
          nombre: userData.nombre,
          apellido: userData.apellido,
          email: userData.email,
          telefono: userData.telefono || null,
          rol_id: userData.rol_id ? Number(userData.rol_id) : null,
          preferencia_vista: userData.preferencia_vista || 'DASHBOARD'
        }
      ])
      .select(`
        *,
        roles ( id, nombre )
      `)

    if (usuarioError) {
      console.error('Error al crear perfil público en usuarios:', usuarioError)
      throw usuarioError
    }

    const nuevoUsuario = usuarioData[0]

    // Obtener el nombre del rol seleccionado
    let nombreRol = nuevoUsuario?.roles?.nombre?.toUpperCase() || ''

    // Si por alguna razón el JOIN de roles vino vacío, consultamos directamente la tabla roles por el rol_id
    if (!nombreRol && userData.rol_id) {
      const { data: rolData } = await supabase
        .from('roles')
        .select('nombre')
        .eq('id', userData.rol_id)
        .maybeSingle()
      
      nombreRol = rolData?.nombre?.toUpperCase() || ''
    }

    const esApoderado =
      nombreRol.includes('PADRE') ||
      nombreRol.includes('APODERADO') ||
      nombreRol.includes('FAMILIA')

    // 3. Vincular con 'apoderados', 'trabajadores' o asignación académica
    try {
      const fechaHoy = new Date().toISOString().split('T')[0]

      if (esApoderado) {
        // Ficha de apoderado vinculada a usuarios(id)
        const { error: errorApoderado } = await supabase
          .from('apoderados')
          .insert([{ usuario_id: nuevoUsuario.id }])

        if (errorApoderado) {
          console.error('Error al insertar en apoderados:', errorApoderado)
          throw errorApoderado
        }

        console.log('✅ Registro de Apoderado creado exitosamente para usuario:', nuevoUsuario.id)

      } else if (!['KIOSKO', 'ESTUDIANTE'].includes(nombreRol)) {
        const esTrabajador = nombreRol === 'TRABAJADOR'
        const esProfesor = nombreRol === 'PROFESOR' || nombreRol === 'DOCENTE'

        // Crear la ficha de trabajador
        const { data: trabData, error: errorTrabajador } = await supabase
          .from('trabajadores')
          .insert([
            {
              usuario_id: nuevoUsuario.id,
              departamento_id: esTrabajador && userData.departamento_id ? Number(userData.departamento_id) : null,
              cargo: userData.cargo || (esProfesor ? 'Docente' : 'Personal'),
              fecha_ingreso: fechaHoy,
              estado: 'activo'
            }
          ])
          .select('id')

        if (errorTrabajador) throw errorTrabajador

        const trabajadorId = trabData?.[0]?.id

        // Si es PROFESOR y eligió materia o grado, asignamos en profesor_materia_seccion
        if (esProfesor && trabajadorId && (userData.materia_id || userData.grado_id)) {
          const { data: anioActivo } = await supabase
            .from('anios_lectivos')
            .select('id')
            .eq('estado', 'ACTIVO')
            .maybeSingle()

          const { error: errorProfAsig } = await supabase
            .from('profesor_materia_seccion')
            .insert([
              {
                trabajador_id: trabajadorId,
                materia_id: userData.materia_id ? Number(userData.materia_id) : null,
                grado_id: userData.grado_id ? Number(userData.grado_id) : null,
                anio_id: anioActivo?.id || null
              }
            ])

          if (errorProfAsig) {
            console.error('Error al asignar materia/grado al profesor:', errorProfAsig)
          }
        }
      }
    } catch (vincularError) {
      console.error('Error en la vinculación secundaria. Ejecutando Rollback...', vincularError)
      await supabase.from('usuarios').delete().eq('id', nuevoUsuario.id)
      throw vincularError
    }

    return nuevoUsuario
  },

  // Actualizar un usuario existente y su registro laboral/académico/apoderado
  async updateUser(id, userData) {
    const { data: usuarioData, error: errorUsuario } = await supabase
      .from('usuarios')
      .update({
        dni: userData.dni,
        nombre: userData.nombre,
        apellido: userData.apellido,
        email: userData.email,
        telefono: userData.telefono || null,
        rol_id: userData.rol_id ? Number(userData.rol_id) : null,
        preferencia_vista: userData.preferencia_vista
      })
      .eq('id', id)
      .select(`
        *,
        roles ( id, nombre )
      `)

    if (errorUsuario) {
      console.error('Error al actualizar usuario:', errorUsuario)
      throw errorUsuario
    }

    const usuarioActualizado = usuarioData[0]
    let nombreRol = usuarioActualizado?.roles?.nombre?.toUpperCase() || ''

    if (!nombreRol && userData.rol_id) {
      const { data: rolData } = await supabase
        .from('roles')
        .select('nombre')
        .eq('id', userData.rol_id)
        .maybeSingle()
      
      nombreRol = rolData?.nombre?.toUpperCase() || ''
    }

    const esApoderado =
      nombreRol.includes('PADRE') ||
      nombreRol.includes('APODERADO') ||
      nombreRol.includes('FAMILIA')

    const esTrabajador = nombreRol === 'TRABAJADOR'
    const esProfesor = nombreRol === 'PROFESOR' || nombreRol === 'DOCENTE'

    if (esApoderado) {
      const { data: apodExistente } = await supabase
        .from('apoderados')
        .select('id')
        .eq('usuario_id', id)
        .maybeSingle()

      if (!apodExistente) {
        await supabase
          .from('apoderados')
          .insert([{ usuario_id: id }])
      }
    } else if (!['KIOSKO', 'ESTUDIANTE'].includes(nombreRol)) {
      const { data: trabajadorExistente } = await supabase
        .from('trabajadores')
        .select('id')
        .eq('usuario_id', id)
        .maybeSingle()

      let trabajadorId = trabajadorExistente?.id

      if (trabajadorExistente) {
        await supabase
          .from('trabajadores')
          .update({
            departamento_id: esTrabajador && userData.departamento_id ? Number(userData.departamento_id) : null,
            cargo: userData.cargo || (esProfesor ? 'Docente' : 'Personal')
          })
          .eq('usuario_id', id)
      } else {
        const fechaHoy = new Date().toISOString().split('T')[0]
        const { data: nuevoTrab } = await supabase
          .from('trabajadores')
          .insert([
            {
              usuario_id: id,
              departamento_id: esTrabajador && userData.departamento_id ? Number(userData.departamento_id) : null,
              cargo: userData.cargo || (esProfesor ? 'Docente' : 'Personal'),
              fecha_ingreso: fechaHoy,
              estado: 'activo'
            }
          ])
          .select('id')

        trabajadorId = nuevoTrab?.[0]?.id
      }

      // Actualización de asignación para Profesor
      if (esProfesor && trabajadorId && (userData.materia_id || userData.grado_id)) {
        const { data: asigExistente } = await supabase
          .from('profesor_materia_seccion')
          .select('id')
          .eq('trabajador_id', trabajadorId)
          .maybeSingle()

        if (asigExistente) {
          await supabase
            .from('profesor_materia_seccion')
            .update({
              materia_id: userData.materia_id ? Number(userData.materia_id) : null,
              grado_id: userData.grado_id ? Number(userData.grado_id) : null
            })
            .eq('id', asigExistente.id)
        } else {
          const { data: anioActivo } = await supabase
            .from('anios_lectivos')
            .select('id')
            .eq('estado', 'ACTIVO')
            .maybeSingle()

          await supabase
            .from('profesor_materia_seccion')
            .insert([
              {
                trabajador_id: trabajadorId,
                materia_id: userData.materia_id ? Number(userData.materia_id) : null,
                grado_id: userData.grado_id ? Number(userData.grado_id) : null,
                anio_id: anioActivo?.id || null
              }
            ])
        }
      }
    }

    return usuarioActualizado
  },

  // Eliminar un usuario
  async deleteUser(id) {
    const { data, error } = await supabase
      .from('usuarios')
      .delete()
      .eq('id', id)

    if (error) {
      console.error('Error al eliminar usuario:', error)
      throw error
    }

    return data
  }
}