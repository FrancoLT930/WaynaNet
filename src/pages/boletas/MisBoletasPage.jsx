import { useState, useEffect, useMemo } from 'react'
import { FileText, Eye, Download, AlertCircle, Info, CheckCircle, Clock } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { boletasService } from '../../services/boletasService'

const NOMBRES_MESES = [
  '',
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre'
]

function obtenerVentanaUltimos3Meses() {
  const hoy = new Date()
  const resultado = []
  for (let offset = 0; offset < 3; offset++) {
    const fecha = new Date(hoy.getFullYear(), hoy.getMonth() - offset, 1)
    resultado.push({
      anio: fecha.getFullYear(),
      mes: fecha.getMonth() + 1,
      esMesActual: offset === 0
    })
  }
  return resultado
}

export default function MisBoletasPage() {
  const { profile } = useAuth()

  const [boletas, setBoletas] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [procesandoKey, setProcesandoKey] = useState(null)

  const periodosVentana = useMemo(() => obtenerVentanaUltimos3Meses(), [])

  useEffect(() => {
    if (!profile?.id) return
    cargarMisBoletas()
  }, [profile?.id])

  const cargarMisBoletas = async () => {
    try {
      setLoading(true)
      setError(null)
      const data = await boletasService.getMisBoletasUltimos3Meses(profile.id)
      setBoletas(data)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const handleVerPDF = async (boleta) => {
    try {
      setProcesandoKey(`ver-${boleta.id}`)
      const url = await boletasService.getUrlTemporalPDF(boleta.url_pdf, { descargar: false })
      window.open(url, '_blank', 'noopener,noreferrer')
    } catch (err) {
      setError(err.message)
    } finally {
      setProcesandoKey(null)
    }
  }

  const handleDescargarPDF = async (boleta) => {
    try {
      setProcesandoKey(`desc-${boleta.id}`)
      const nombreArchivo = `Mi_Boleta_${NOMBRES_MESES[boleta.mes]}_${boleta.anio}.pdf`
      const url = await boletasService.getUrlTemporalPDF(boleta.url_pdf, {
        descargar: true,
        nombreDescarga: nombreArchivo
      })
      const link = document.createElement('a')
      link.href = url
      link.download = nombreArchivo
      document.body.appendChild(link)
      link.click()
      link.remove()
    } catch (err) {
      setError(err.message)
    } finally {
      setProcesandoKey(null)
    }
  }

  if (loading) {
    return (
      <div className="p-12 text-center text-slate-500 font-medium text-sm">
        Cargando tus boletas de pago...
      </div>
    )
  }

  return (
    <div className="space-y-6 p-6 max-w-350 mx-auto">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Mis Boletas de Pago</h1>
        <p className="text-sm text-slate-500">
          Consulta y descarga tus boletas de remuneraciones disponibles en formato PDF
        </p>
      </div>

      {/* Aviso de política de 3 meses */}
      <div className="p-4 rounded-2xl bg-blue-50/80 border border-blue-200/80 flex items-start gap-3">
        <Info className="h-5 w-5 text-blue-600 shrink-0 mt-0.5" />
        <div className="text-xs text-blue-950 leading-relaxed">
          <span className="font-bold">Disponibilidad de documentos:</span> En esta sección se muestran
          únicamente tus boletas correspondientes a los{' '}
          <span className="font-bold">últimos tres meses calendario</span> (mes actual y los dos
          anteriores). Si requieres una boleta de un periodo anterior, comunícate directamente con
          el área administrativa de la institución.
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-50 text-red-800 border border-red-200 flex items-center gap-3 text-xs font-bold">
          <AlertCircle className="h-5 w-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Tarjetas de los 3 últimos meses calendario */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {periodosVentana.map((periodo) => {
          const boleta = boletas.find(
            (b) => Number(b.anio) === periodo.anio && Number(b.mes) === periodo.mes
          )
          const busy =
            procesandoKey === `ver-${boleta?.id}` || procesandoKey === `desc-${boleta?.id}`

          return (
            <div
              key={`${periodo.anio}-${periodo.mes}`}
              className={`rounded-2xl border p-5 flex flex-col justify-between gap-5 transition-all ${
                boleta
                  ? 'bg-white border-slate-200 shadow-xs hover:shadow-md'
                  : 'bg-slate-50/70 border-dashed border-slate-300'
              }`}
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                      boleta ? 'bg-blue-50 text-blue-600' : 'bg-slate-200/70 text-slate-400'
                    }`}
                  >
                    <FileText className="h-5 w-5" />
                  </div>

                  {periodo.esMesActual && (
                    <span className="px-2.5 py-0.5 rounded-full bg-indigo-100 text-indigo-700 text-[10px] font-extrabold uppercase">
                      Mes actual
                    </span>
                  )}
                </div>

                <div>
                  <h2 className="text-base font-extrabold text-slate-900">
                    {NOMBRES_MESES[periodo.mes]} {periodo.anio}
                  </h2>
                  {boleta ? (
                    <div className="mt-1.5 space-y-1">
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700">
                        <CheckCircle className="h-3.5 w-3.5" />
                        Boleta disponible (PDF)
                      </span>
                      {boleta.fecha_emision && (
                        <p className="text-[11px] text-slate-500">
                          Fecha de emisión: {boleta.fecha_emision}
                        </p>
                      )}
                    </div>
                  ) : (
                    <div className="mt-1.5">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400">
                        <Clock className="h-3.5 w-3.5" />
                        Aún no publicada para este periodo
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {boleta ? (
                <div className="pt-3 border-t border-slate-100 flex items-center gap-2">
                  <button
                    disabled={busy}
                    onClick={() => handleVerPDF(boleta)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-800 text-xs font-bold disabled:opacity-50 transition-all cursor-pointer"
                  >
                    <Eye className="h-4 w-4 text-blue-600" />
                    Ver PDF
                  </button>
                  <button
                    disabled={busy}
                    onClick={() => handleDescargarPDF(boleta)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-xs disabled:opacity-50 transition-all cursor-pointer"
                  >
                    <Download className="h-4 w-4" />
                    Descargar
                  </button>
                </div>
              ) : (
                <div className="pt-3 border-t border-slate-200/60 text-[11px] text-slate-400 font-medium">
                  Sin documento adjunto
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}