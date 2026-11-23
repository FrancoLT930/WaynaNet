import { useState, useEffect, useMemo } from 'react'
import {
  CreditCard,
  Smartphone,
  Building2,
  CheckCircle2,
  Clock,
  Users,
  Calendar,
  Loader2,
  X,
  Receipt
} from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { pensionesService } from '../../services/pensionesService'

const MESES = {
  3: 'Marzo',
  4: 'Abril',
  5: 'Mayo',
  6: 'Junio',
  7: 'Julio',
  8: 'Agosto',
  9: 'Septiembre',
  10: 'Octubre',
  11: 'Noviembre',
  12: 'Diciembre'
}

const METODOS_PAGO = [
  {
    id: 'Yape / Plin',
    titulo: 'Yape / Plin',
    descripcion: 'Pago instantáneo con billetera digital',
    icon: Smartphone,
    cardActivo: 'border-purple-600 bg-gradient-to-r from-purple-50/90 via-fuchsia-50/60 to-cyan-50/90 ring-1 ring-purple-600',
    iconActivo: 'bg-gradient-to-br from-purple-600 to-cyan-500 text-white shadow-xs',
    iconInactivo: 'bg-gradient-to-br from-purple-100 to-cyan-100 text-purple-700',
    botonConfirmar: 'bg-gradient-to-r from-purple-600 to-cyan-600 hover:from-purple-700 hover:to-cyan-700'
  },
  {
    id: 'Tarjeta de Débito / Crédito',
    titulo: 'Tarjeta de Débito / Crédito',
    descripcion: 'Visa, Mastercard o American Express',
    icon: CreditCard,
    cardActivo: 'border-emerald-600 bg-emerald-50/70 ring-1 ring-emerald-600',
    iconActivo: 'bg-emerald-600 text-white shadow-xs',
    iconInactivo: 'bg-emerald-50 text-emerald-600',
    botonConfirmar: 'bg-emerald-600 hover:bg-emerald-700'
  },
  {
    id: 'Transferencia Bancaria',
    titulo: 'Transferencia Bancaria',
    descripcion: 'BCP, Interbank, BBVA o Scotiabank',
    icon: Building2,
    cardActivo: 'border-amber-600 bg-amber-50/70 ring-1 ring-amber-600',
    iconActivo: 'bg-amber-600 text-white shadow-xs',
    iconInactivo: 'bg-amber-50 text-amber-600',
    botonConfirmar: 'bg-amber-600 hover:bg-amber-700'
  }
]

const MES_ACTUAL_DEMO = 11 // Noviembre 2026

export default function MisPensiones() {
  const { profile } = useAuth()
  const [pensiones, setPensiones] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // Estados del modal de pago
  const [cuotaSeleccionada, setCuotaSeleccionada] = useState(null)
  const [metodoSeleccionado, setMetodoSeleccionado] = useState('Yape / Plin')
  const [estadoModal, setEstadoModal] = useState('seleccion') // 'seleccion' | 'pagando' | 'exito'
  const [comprobanteGenerado, setComprobanteGenerado] = useState(null)

  useEffect(() => {
    if (!profile?.id) return
    cargarPensiones()
  }, [profile?.id])

  const cargarPensiones = async () => {
    try {
      setLoading(true)
      setError('')
      const data = await pensionesService.getMisPensiones(profile.id, 2026)
      setPensiones(data)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  // Ordenar: Pendientes arriba (Nov -> Dic), Cancelados abajo del más reciente al más antiguo (Oct -> Mar)
  const pensionesOrdenadas = useMemo(() => {
    return [...pensiones].sort((a, b) => {
      if (a.estado !== b.estado) {
        return a.estado === 'PENDIENTE' ? -1 : 1
      }
      if (a.estado === 'PENDIENTE') {
        return Number(a.mes) - Number(b.mes)
      }
      return Number(b.mes) - Number(a.mes)
    })
  }, [pensiones])

  const abrirModalPago = (pension) => {
    setCuotaSeleccionada(pension)
    setMetodoSeleccionado('Yape / Plin')
    setEstadoModal('seleccion')
    setComprobanteGenerado(null)
  }

  const cerrarModalPago = () => {
    if (estadoModal === 'pagando') return
    setCuotaSeleccionada(null)
  }

  const confirmarPagoSimulado = async () => {
    if (!cuotaSeleccionada) return

    try {
      setEstadoModal('pagando')

      const [actualizada] = await Promise.all([
        pensionesService.registrarPago(cuotaSeleccionada.id, metodoSeleccionado),
        new Promise((resolve) => setTimeout(resolve, 1600))
      ])

      setPensiones((prev) =>
        prev.map((p) => (p.id === actualizada.id ? actualizada : p))
      )
      setComprobanteGenerado(actualizada)
      setEstadoModal('exito')
    } catch (err) {
      setError(err.message)
      setCuotaSeleccionada(null)
    }
  }

  const infoFamiliar = pensiones[0] || null
  const pendientes = pensiones.filter((p) => p.estado === 'PENDIENTE')
  const cuotaMesActual = pensiones.find((p) => p.mes === MES_ACTUAL_DEMO)
  const metodoActualObj = METODOS_PAGO.find((m) => m.id === metodoSeleccionado) || METODOS_PAGO[0]

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Encabezado */}
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Mis Pensiones Escolares</h1>
        <p className="text-sm text-slate-500">
          Consulta tus mensualidades consolidadas y realiza pagos en línea • Año Académico 2026
        </p>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-700 font-medium">
          {error}
        </div>
      )}

      {loading ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-sm text-slate-500">
          Cargando estado de cuenta familiar...
        </div>
      ) : pensiones.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-500">
          No se encontraron pensiones registradas para tu cuenta de apoderado.
        </div>
      ) : (
        <>
          {/* Tarjeta Resumen Familiar + Cuota del Mes Actual */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="lg:col-span-2 bg-white rounded-2xl p-6 border border-slate-200 shadow-2xs flex flex-col justify-between gap-4">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 text-xs font-bold">
                    <Users className="w-3.5 h-3.5" />
                    Cuenta Familiar Consolidada ({infoFamiliar.cantidad_hijos}{' '}
                    {infoFamiliar.cantidad_hijos === 1 ? 'hijo' : 'hijos'})
                  </span>
                  <h2 className="text-lg font-extrabold text-slate-900 mt-2">
                    {infoFamiliar.detalle_hijos}
                  </h2>
                  <p className="text-xs text-slate-500 mt-1">
                    Tarifa estándar: <span className="font-mono font-semibold">S/ 250.00</span> por estudiante activo
                  </p>
                </div>

                <div className="text-right shrink-0">
                  <p className="text-xs font-semibold text-slate-400 uppercase">Mensualidad Total</p>
                  <p className="text-2xl font-extrabold font-mono text-slate-900 mt-0.5">
                    S/ {Number(infoFamiliar.monto).toFixed(2)}
                  </p>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="text-slate-500">
                  Cuotas canceladas:{' '}
                  <strong className="text-slate-800">
                    {pensiones.length - pendientes.length} de {pensiones.length}
                  </strong>
                </span>
                {pendientes.length === 0 ? (
                  <span className="inline-flex items-center gap-1 font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg">
                    <CheckCircle2 className="w-3.5 h-3.5" /> ¡Estás 100% al día en todo el año!
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 font-bold text-amber-700 bg-amber-50 px-2.5 py-1 rounded-lg">
                    <Clock className="w-3.5 h-3.5" /> {pendientes.length} cuota(s) por cancelar
                  </span>
                )}
              </div>
            </div>

            {/* Tarjeta de Acción Rápida (Mes Actual) */}
            <div className="bg-gradient-to-br from-slate-900 to-blue-950 text-white rounded-2xl p-6 shadow-sm flex flex-col justify-between">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-blue-200">
                  Pensión de {MESES[MES_ACTUAL_DEMO]} 2026
                </p>
                <p className="text-3xl font-extrabold font-mono mt-2">
                  S/ {Number(cuotaMesActual?.monto || infoFamiliar.monto).toFixed(2)}
                </p>
                <p className="text-xs text-blue-100/80 mt-1">
                  {cuotaMesActual?.estado === 'CANCELADO'
                    ? `Cancelado vía ${cuotaMesActual.metodo_pago}`
                    : 'Vencimiento: 30 de Noviembre de 2026'}
                </p>
              </div>

              <div className="mt-5">
                {cuotaMesActual?.estado === 'CANCELADO' ? (
                  <div className="w-full py-2.5 px-4 rounded-xl bg-emerald-500/20 border border-emerald-400/30 text-emerald-200 text-xs font-bold flex items-center justify-center gap-2">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Pensión de Noviembre Cancelada</span>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => abrirModalPago(cuotaMesActual)}
                    className="w-full py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-bold transition-colors shadow-sm cursor-pointer"
                  >
                    Pagar Noviembre Ahora
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Cronograma Completo 2026 */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                <Calendar className="w-4 h-4 text-blue-600" />
                Cronograma de Pensiones 2026
              </h3>
              <span className="text-xs text-slate-400">Pendientes primero</span>
            </div>

            <div className="divide-y divide-slate-100">
              {pensionesOrdenadas.map((p) => {
                const isCancelado = p.estado === 'CANCELADO'
                const isAdelanto = !isCancelado && p.mes > MES_ACTUAL_DEMO

                return (
                  <div
                    key={p.id}
                    className={`px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors ${
                      !isCancelado ? 'bg-amber-50/25 hover:bg-amber-50/50' : 'hover:bg-slate-50/70'
                    }`}
                  >
                    <div className="flex items-center gap-3.5">
                      <div
                        className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold text-xs shrink-0 ${
                          isCancelado
                            ? 'bg-emerald-50 text-emerald-700'
                            : isAdelanto
                            ? 'bg-sky-50 text-sky-700'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {MESES[p.mes]?.slice(0, 3).toUpperCase()}
                      </div>

                      <div>
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-bold text-slate-900">
                            Pensión {MESES[p.mes]} 2026
                          </p>
                          {p.mes === MES_ACTUAL_DEMO && !isCancelado && (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800">
                              Mes Actual
                            </span>
                          )}
                          {isAdelanto && (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-sky-100 text-sky-800">
                              Adelantable
                            </span>
                          )}
                        </div>

                        <p className="text-xs text-slate-500 mt-0.5">
                          {isCancelado
                            ? `Pagado el ${new Date(p.fecha_pago).toLocaleDateString('es-PE')} • ${p.metodo_pago} (${p.codigo_operacion})`
                            : `Incluye: ${p.detalle_hijos}`}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-4">
                      <span className="text-sm font-extrabold font-mono text-slate-900">
                        S/ {Number(p.monto).toFixed(2)}
                      </span>

                      {isCancelado ? (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-100 text-emerald-800 text-xs font-bold min-w-[125px] justify-center">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Cancelado
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => abrirModalPago(p)}
                          className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer min-w-[145px] ${
                            isAdelanto
                              ? 'bg-sky-600 hover:bg-sky-700 text-white'
                              : 'bg-blue-600 hover:bg-blue-700 text-white shadow-2xs'
                          }`}
                        >
                          {isAdelanto ? 'Pagar por adelantado' : 'Pagar'}
                        </button>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </>
      )}

      {/* MODAL DE PAGO SIMULADO */}
      {cuotaSeleccionada && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-xl border border-slate-200 relative">
            {estadoModal !== 'pagando' && (
              <button
                type="button"
                onClick={cerrarModalPago}
                className="absolute top-5 right-5 p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            )}

            {/* Estado 1: Selección de método de pago */}
            {estadoModal === 'seleccion' && (
              <div className="space-y-5">
                <div>
                  <span className="text-xs font-bold uppercase text-blue-600">Pasarela de Pagos WaynaNet</span>
                  <h3 className="text-xl font-extrabold text-slate-900 mt-1">
                    Pensión {MESES[cuotaSeleccionada.mes]} 2026
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">{cuotaSeleccionada.detalle_hijos}</p>
                </div>

                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-600">Total a pagar</span>
                  <span className="text-2xl font-extrabold font-mono text-slate-900">
                    S/ {Number(cuotaSeleccionada.monto).toFixed(2)}
                  </span>
                </div>

                <div className="space-y-2">
                  <p className="text-xs font-bold text-slate-700">Selecciona tu método de pago</p>
                  {METODOS_PAGO.map((m) => {
                    const Icon = m.icon
                    const activo = metodoSeleccionado === m.id
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setMetodoSeleccionado(m.id)}
                        className={`w-full p-3.5 rounded-2xl border text-left flex items-center gap-3.5 transition-all cursor-pointer ${
                          activo ? m.cardActivo : 'border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        <div
                          className={`w-10 h-10 rounded-xl flex items-center justify-center transition-colors ${
                            activo ? m.iconActivo : m.iconInactivo
                          }`}
                        >
                          <Icon className="w-5 h-5" />
                        </div>
                        <div>
                          <p className="text-sm font-bold text-slate-900">{m.titulo}</p>
                          <p className="text-[11px] text-slate-500">{m.descripcion}</p>
                        </div>
                      </button>
                    )
                  })}
                </div>

                <button
                  type="button"
                  onClick={confirmarPagoSimulado}
                  className={`w-full py-3 rounded-2xl text-white text-sm font-bold shadow-sm transition-all cursor-pointer ${metodoActualObj.botonConfirmar}`}
                >
                  Confirmar y Pagar S/ {Number(cuotaSeleccionada.monto).toFixed(2)}
                </button>
              </div>
            )}

            {/* Estado 2: Pantalla de carga "Pagando..." */}
            {estadoModal === 'pagando' && (
              <div className="py-12 text-center space-y-4">
                <div className="w-16 h-16 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center mx-auto">
                  <Loader2 className="w-8 h-8 animate-spin" />
                </div>
                <div>
                  <h3 className="text-lg font-extrabold text-slate-900">Pagando...</h3>
                  <p className="text-xs text-slate-500 mt-1">
                    Procesando transacción con {metodoSeleccionado}. Por favor espera un momento.
                  </p>
                </div>
              </div>
            )}

            {/* Estado 3: Confirmación de éxito */}
            {estadoModal === 'exito' && comprobanteGenerado && (
              <div className="py-4 text-center space-y-5">
                <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-9 h-9" />
                </div>

                <div>
                  <span className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-bold">
                    Estado: CANCELADO
                  </span>
                  <h3 className="text-xl font-extrabold text-slate-900 mt-2">
                    ¡Pago realizado con éxito!
                  </h3>
                  <p className="text-xs text-slate-500 mt-1">
                    La pensión de {MESES[comprobanteGenerado.mes]} 2026 ya figura cancelada en el sistema.
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-left space-y-2 text-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-500">N° Operación:</span>
                    <span className="font-mono font-bold text-slate-900">
                      {comprobanteGenerado.codigo_operacion}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Método:</span>
                    <span className="font-bold text-slate-800">{comprobanteGenerado.metodo_pago}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Monto pagado:</span>
                    <span className="font-mono font-bold text-emerald-700">
                      S/ {Number(comprobanteGenerado.monto).toFixed(2)}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={cerrarModalPago}
                  className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-bold cursor-pointer inline-flex items-center justify-center gap-2"
                >
                  <Receipt className="w-4 h-4" />
                  <span>Listo, volver a mis pensiones</span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}