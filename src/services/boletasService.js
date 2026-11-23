import { supabase } from '../lib/supabaseClient'

const BUCKET_BOLETAS = 'boletas-pago'

function validarArchivoPDF(file) {
  if (!file) throw new Error('Debe seleccionar un archivo PDF.')
  const esPdfMime = file.type === 'application/pdf'
  const esPdfExt = (file.name || '').toLowerCase().endsWith('.pdf')
  if (!esPdfMime && !esPdfExt) {
    throw new Error('Formato inválido: únicamente se permiten archivos PDF (.pdf).')
  }
  const maxBytes = 10 * 1024 * 1024 // 10 MB
  if (file.size > maxBytes) {
    throw new Error('El archivo excede el tamaño máximo permitido (10 MB).')
  }
}

export const boletasService = {
  /**
   * 1. Lista el personal activo (docentes y trabajadores) cruzado con sus boletas de un periodo (mes/año)
   */
  async getEstadoMensualPersonal(anio, mes) {
    const { data: trabajadores, error: errTrab } = await supabase
      .from('trabajadores')
      .select(`
        id,
        cargo,
        estado,
        usuario_id,
        usuarios!inner (
          id,
          nombre,
          apellido,
          dni,
          rol_id,
          roles ( nombre )
        )
      `)
      .ilike('estado', 'activo')

    if (errTrab) throw new Error(`Error al consultar personal activo: ${errTrab.message}`)

    const { data: boletas, error: errBol } = await supabase
      .from('boletas_pago')
      .select('id, trabajador_id, mes, anio, url_pdf, fecha_emision')
      .eq('anio', Number(anio))
      .eq('mes', Number(mes))

    if (errBol) throw new Error(`Error al consultar boletas del periodo: ${errBol.message}`)

    const mapaBoletas = new Map((boletas || []).map((b) => [Number(b.trabajador_id), b]))

    return (trabajadores || [])
      .map((t) => {
        const boleta = mapaBoletas.get(Number(t.id)) || null
        return {
          trabajador_id: t.id,
          nombreCompleto: `${t.usuarios?.apellido || ''}, ${t.usuarios?.nombre || ''}`.trim(),
          nombreCorto: `${t.usuarios?.nombre || ''} ${t.usuarios?.apellido || ''}`.trim(),
          dni: t.usuarios?.dni || '—',
          cargo: t.cargo || 'Sin cargo',
          rolNombre: (t.usuarios?.roles?.nombre || '').toUpperCase(),
          boleta
        }
      })
      .sort((a, b) => a.nombreCompleto.localeCompare(b.nombreCompleto))
  },

  /**
   * 2. Publica o reemplaza la boleta PDF de un trabajador para un mes y año
   */
  async publicarOReemplazarBoleta({ trabajadorId, anio, mes, file }) {
    validarArchivoPDF(file)

    const anioNum = Number(anio)
    const mesNum = Number(mes)
    const trabNum = Number(trabajadorId)
    const mesPadded = String(mesNum).padStart(2, '0')
    const storagePath = `${anioNum}/${mesPadded}/trabajador_${trabNum}.pdf`

    // Subir o sobrescribir en el bucket privado
    const { error: uploadError } = await supabase.storage
      .from(BUCKET_BOLETAS)
      .upload(storagePath, file, {
        contentType: 'application/pdf',
        upsert: true
      })

    if (uploadError) {
      throw new Error(`Error al subir el PDF: ${uploadError.message}`)
    }

    const hoyISO = new Date().toISOString().split('T')[0]

    // Insertar o actualizar el registro en boletas_pago (1 por trabajador/mes/año)
    const { data, error: dbError } = await supabase
      .from('boletas_pago')
      .upsert(
        {
          trabajador_id: trabNum,
          mes: mesNum,
          anio: anioNum,
          url_pdf: storagePath,
          fecha_emision: hoyISO
        },
        { onConflict: 'trabajador_id,mes,anio' }
      )
      .select()
      .single()

    if (dbError) {
      throw new Error(`Error al registrar la boleta: ${dbError.message}`)
    }

    return data
  },

  /**
   * 3. Elimina la boleta de la BD y su archivo del bucket privado
   */
  async eliminarBoleta(boleta) {
    if (!boleta?.id) throw new Error('Boleta no válida.')

    if (boleta.url_pdf) {
      const { error: storageError } = await supabase.storage
        .from(BUCKET_BOLETAS)
        .remove([boleta.url_pdf])

      if (storageError) {
        throw new Error(`Error al eliminar archivo PDF: ${storageError.message}`)
      }
    }

    const { error: dbError } = await supabase
      .from('boletas_pago')
      .delete()
      .eq('id', boleta.id)

    if (dbError) {
      throw new Error(`Error al eliminar registro de boleta: ${dbError.message}`)
    }

    return true
  },

  /**
   * 4. Historial completo de boletas para el Administrador (sin límite de antigüedad)
   */
  async getHistorialCompletoAdmin() {
    const { data, error } = await supabase
      .from('boletas_pago')
      .select(`
        id,
        trabajador_id,
        mes,
        anio,
        url_pdf,
        fecha_emision,
        trabajadores (
          id,
          cargo,
          usuarios (
            nombre,
            apellido,
            dni,
            roles ( nombre )
          )
        )
      `)
      .order('anio', { ascending: false })
      .order('mes', { ascending: false })
      .order('fecha_emision', { ascending: false })

    if (error) throw new Error(`Error al cargar historial de boletas: ${error.message}`)

    return (data || []).map((b) => ({
      ...b,
      trabajadorNombre: `${b.trabajadores?.usuarios?.apellido || ''}, ${b.trabajadores?.usuarios?.nombre || ''}`.trim(),
      dni: b.trabajadores?.usuarios?.dni || '—',
      cargo: b.trabajadores?.cargo || 'Sin cargo',
      rolNombre: (b.trabajadores?.usuarios?.roles?.nombre || '').toUpperCase()
    }))
  },

  /**
   * 5. Consulta las boletas del trabajador autenticado (únicamente últimos 3 meses calendario)
   */
  async getMisBoletasUltimos3Meses(usuarioId) {
    if (!usuarioId) return []

    const { data: trabajador, error: errTrab } = await supabase
      .from('trabajadores')
      .select('id')
      .eq('usuario_id', usuarioId)
      .maybeSingle()

    if (errTrab) throw new Error(`Error al identificar trabajador: ${errTrab.message}`)
    if (!trabajador) return []

    const { data, error } = await supabase
      .from('boletas_pago')
      .select('id, trabajador_id, mes, anio, url_pdf, fecha_emision')
      .eq('trabajador_id', trabajador.id)
      .order('anio', { ascending: false })
      .order('mes', { ascending: false })

    if (error) throw new Error(`Error al consultar tus boletas: ${error.message}`)

    const hoy = new Date()
    const indiceActual = hoy.getFullYear() * 12 + (hoy.getMonth() + 1)
    const indiceMinimo = indiceActual - 2 // Mes actual y los 2 anteriores

    return (data || []).filter((b) => {
      const indiceBoleta = Number(b.anio) * 12 + Number(b.mes)
      return indiceBoleta >= indiceMinimo && indiceBoleta <= indiceActual
    })
  },

  /**
   * 6. Genera una URL firmada temporal para ver o descargar el PDF privado
   */
  async getUrlTemporalPDF(storagePath, { descargar = false, nombreDescarga = 'boleta.pdf' } = {}) {
    if (!storagePath) throw new Error('La boleta no tiene un archivo PDF asociado.')

    const options = descargar ? { download: nombreDescarga } : undefined
    const { data, error } = await supabase.storage
      .from(BUCKET_BOLETAS)
      .createSignedUrl(storagePath, 60, options)

    if (error || !data?.signedUrl) {
      throw new Error(`No se pudo obtener acceso temporal al PDF: ${error?.message || 'URL no generada'}`)
    }

    return data.signedUrl
  }
}