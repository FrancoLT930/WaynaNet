    import { supabase } from '../lib/supabaseClient'

    export const configuracionService = {
    // Obtener la configuración activa del colegio
    async getConfiguracion() {
        const { data, error } = await supabase
        .from('configuracion_colegio')
        .select('*')
        .eq('id', 1)
        .maybeSingle()

        if (error) {
        console.error('Error al obtener la configuración:', error)
        throw error
        }

        return (
        data || {
            id: 1,
            nombre_colegio: "I.E.P. Rijch'ariy Wayna",
            telefono: '',
            email: '',
            hora_limite_entrada: '08:00:00',
            hora_salida_sugerida_trabajador: '16:00:00'
        }
        )
    },

    // Guardar cambios en la configuración
    async updateConfiguracion(configData) {
        const { data, error } = await supabase
        .from('configuracion_colegio')
        .update({
            nombre_colegio: configData.nombre_colegio,
            telefono: configData.telefono,
            email: configData.email,
            hora_limite_entrada: configData.hora_limite_entrada,
            hora_salida_sugerida_trabajador: configData.hora_salida_sugerida_trabajador,
            updated_at: new Date().toISOString()
        })
        .eq('id', 1)
        .select()
        .single()

        if (error) {
        console.error('Error al actualizar la configuración:', error)
        throw error
        }

        return data
    },

    // Obtener catálogo de grados agrupados por nivel educativo (Modo Consulta)
    async getGradosAgrupados() {
        const { data, error } = await supabase
        .from('grados')
        .select(`
            id,
            nombre,
            nivel_id,
            niveles_educativos (
            id,
            nombre
            )
        `)
        .order('nivel_id', { ascending: true })
        .order('id', { ascending: true })

        if (error) {
        console.error('Error al obtener grados agrupados:', error)
        throw error
        }

        // Agrupar array por nombre de nivel
        return (data || []).reduce((acc, grado) => {
        const nivelNombre = grado.niveles_educativos?.nombre || 'General'
        if (!acc[nivelNombre]) {
            acc[nivelNombre] = []
        }
        acc[nivelNombre].push(grado)
        return acc
        }, {})
    }
    }