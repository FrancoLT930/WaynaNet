import { supabase } from '../lib/supabaseClient'
import { createClient } from '@supabase/supabase-js'

// Cliente aislado para signUp: evita que el nuevo usuario inicie sesión y sobrescriba el localStorage del Admin
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

const supabaseAdminSignUp = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: false
  }
})

export const userService = {
  // Obtener todos los usuarios con rol y ficha de trabajador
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
          estado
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

  // Crear usuario en Auth + public.usuarios + (apoderados / trabajadores)
  async createUser(userData) {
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
    let nombreRol = nuevoUsuario?.roles?.nombre?.toUpperCase() || ''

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

    try {
      const fechaHoy = new Date().toISOString().split('T')[0]

      if (esApoderado) {
        const { data: apodExistente, error: errorCheckApod } = await supabase
          .from('apoderados')
          .select('id')
          .eq('usuario_id', nuevoUsuario.id)
          .maybeSingle()

        if (errorCheckApod) {
          console.error('Error al verificar apoderado existente:', errorCheckApod)
          throw errorCheckApod
        }

        if (!apodExistente) {
          const { error: errorApoderado } = await supabase
            .from('apoderados')
            .insert([{ usuario_id: nuevoUsuario.id }])

          if (errorApoderado) {
            console.error('Error al insertar en apoderados:', errorApoderado)
            throw errorApoderado
          }
        }
      } else if (!['KIOSKO', 'ESTUDIANTE'].includes(nombreRol)) {
        const esTrabajador = nombreRol === 'TRABAJADOR'
        const esProfesor = nombreRol === 'PROFESOR' || nombreRol === 'DOCENTE'

        const { error: errorTrabajador } = await supabase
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

        if (errorTrabajador) throw errorTrabajador
      }
    } catch (vincularError) {
      console.error('Error en la vinculación secundaria. Ejecutando Rollback...', vincularError)
      await supabase.from('usuarios').delete().eq('id', nuevoUsuario.id)
      throw vincularError
    }

    return nuevoUsuario
  },

  // Actualizar un usuario existente y su registro laboral/apoderado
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
        await supabase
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