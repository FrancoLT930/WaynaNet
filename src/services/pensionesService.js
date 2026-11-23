import { supabase } from '../lib/supabaseClient'

export const pensionesService = {
  /**
   * Obtiene el cronograma anual de pensiones consolidadas del apoderado logueado
   */
  async getMisPensiones(usuarioId, anio = 2026) {
    if (!usuarioId) return []

    const { data: apoderado, error: errApo } = await supabase
      .from('apoderados')
      .select('id')
      .eq('usuario_id', usuarioId)
      .maybeSingle()

    if (errApo) throw new Error(`Error al identificar apoderado: ${errApo.message}`)
    if (!apoderado) return []

    const { data, error } = await supabase
      .from('pensiones')
      .select('*')
      .eq('apoderado_id', apoderado.id)
      .eq('anio', anio)
      .order('mes', { ascending: true })

    if (error) throw new Error(`Error al cargar pensiones: ${error.message}`)
    return data || []
  },

  /**
   * Registra el pago simulado en vivo y persiste en Supabase
   */
  async registrarPago(pensionId, metodoPago) {
    const codigoOperacion = `OP-${new Date().getFullYear()}${Math.floor(1000 + Math.random() * 9000)}`
    const fechaPago = new Date().toISOString()

    const { data, error } = await supabase
      .from('pensiones')
      .update({
        estado: 'CANCELADO',
        metodo_pago: metodoPago,
        codigo_operacion: codigoOperacion,
        fecha_pago: fechaPago
      })
      .eq('id', pensionId)
      .select()
      .single()

    if (error) throw new Error(`No se pudo procesar el pago: ${error.message}`)
    return data
  },

  /**
   * Lista todas las pensiones del año con datos del apoderado (para ADMIN)
   */
  async getTodasLasPensiones(anio = 2026) {
    const { data, error } = await supabase
      .from('pensiones')
      .select(`
        *,
        apoderados (
          id,
          usuarios (
            dni,
            nombre,
            apellido,
            email
          )
        )
      `)
      .eq('anio', anio)
      .order('mes', { ascending: true })
      .range(0, 4999)

    if (error) throw new Error(`Error al listar pensiones: ${error.message}`)
    return data || []
  }
}