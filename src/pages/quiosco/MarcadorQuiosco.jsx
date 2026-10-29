import { useState, useEffect } from 'react'
import { attendanceService } from '../../services/attendanceService'
import {
  Clock,
  Sun,
  Moon,
  Delete,
  CheckCircle2,
  User,
  ShieldAlert,
  ArrowRight,
  Calendar
} from 'lucide-react'

export default function MarcadorQuiosco() {
  const [dni, setDni] = useState('')
  const [modo, setModo] = useState('ENTRADA')
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')
  const [time, setTime] = useState(new Date())

  // Reloj en tiempo real
  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000)
    return () => clearInterval(timer)
  }, [])

  // Auto-limpiar resultado o error después de 4 segundos
  useEffect(() => {
    if (result || error) {
      const resetTimer = setTimeout(() => {
        setResult(null)
        setError('')
        setDni('')
      }, 4000)
      return () => clearTimeout(resetTimer)
    }
  }, [result, error])

  // Escuchar teclado físico o lector de código de barras/DNI
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (loading) return

      if (e.key >= '0' && e.key <= '9') {
        if (dni.length < 8) {
          setDni((prev) => prev + e.key)
        }
      } else if (e.key === 'Backspace') {
        setDni((prev) => prev.slice(0, -1))
      } else if (e.key === 'Enter') {
        if (dni.length === 8) {
          procesarMarcacion(dni)
        }
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [dni, loading, modo])

  const procesarMarcacion = async (dniAProcesar) => {
    const targetDni = dniAProcesar || dni
    if (targetDni.length !== 8) {
      setError('El DNI debe tener exactamente 8 dígitos.')
      return
    }

    try {
      setLoading(true)
      setError('')
      setResult(null)
      const res = await attendanceService.markAttendanceByDni(targetDni, modo)
      setResult(res)
      setDni('')
    } catch (err) {
      console.error(err)
      setError(err.message || 'Ocurrió un error al procesar la marcación.')
      setDni('')
    } finally {
      setLoading(false)
    }
  }

  const handleKeyPress = (num) => {
    if (dni.length < 8) {
      setDni((prev) => prev + num)
    }
  }

  const handleDelete = () => {
    setDni((prev) => prev.slice(0, -1))
  }

  const handleClear = () => {
    setDni('')
  }

  // Formateo de fecha y hora
  const horaFormateada = time.toLocaleTimeString('es-PE', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true
  })

  const fechaFormateada = time.toLocaleDateString('es-PE', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  })

  return (
    <div className="flex min-h-screen flex-col bg-linear-to-br from-slate-950 via-indigo-950/80 to-slate-900 text-white select-none font-sans">
      
      {/* Encabezado con Identificación del Colegio y Reloj Prominente */}
      <header className="border-b border-indigo-500/20 bg-slate-900/60 px-6 py-4 backdrop-blur-md">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          
          {/* Identidad / Logo */}
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-linear-to-tr from-blue-600 to-indigo-500 font-black text-xl text-white shadow-lg shadow-blue-500/30 border border-blue-400/30">
              A
            </div>
            <div>
              <h1 className="text-xl font-black tracking-tight text-white">Control de Asistencia</h1>
              <p className="text-xs font-medium text-indigo-300/80">Terminal de Marcación Automática</p>
            </div>
          </div>

          {/* Reloj y Fecha Prominente */}
          <div className="flex items-center gap-4 rounded-2xl border border-indigo-500/30 bg-slate-900/80 px-6 py-2.5 shadow-xl shadow-indigo-950/50 backdrop-blur-lg">
            <Clock className="h-7 w-7 text-sky-400 animate-pulse hidden sm:block" />
            <div className="text-center md:text-right">
              <p className="font-mono text-3xl sm:text-4xl font-extrabold tracking-wider text-transparent bg-clip-text bg-linear-to-r from-sky-300 via-indigo-200 to-blue-300">
                {horaFormateada}
              </p>
              <div className="flex items-center justify-center md:justify-end gap-1.5 text-xs font-semibold capitalize text-indigo-200/90 mt-0.5">
                <Calendar className="h-3.5 w-3.5 text-indigo-400 sm:hidden" />
                <span>{fechaFormateada}</span>
              </div>
            </div>
          </div>

        </div>
      </header>

      {/* Contenido Principal */}
      <main className="flex flex-1 items-center justify-center p-4 sm:p-6">
        <div className="grid w-full max-w-6xl grid-cols-1 gap-8 lg:grid-cols-12">
          
          {/* Panel Izquierdo: Marcador y Teclado Táctil */}
          <div className="lg:col-span-7 flex flex-col justify-center space-y-6 bg-slate-900/50 p-6 sm:p-8 rounded-3xl border border-slate-800/80 shadow-2xl backdrop-blur-xl">
            
            {/* Selector de Modo: ENTRADA / SALIDA */}
            <div className="flex rounded-2xl bg-slate-950/80 p-1.5 border border-slate-800/80">
              <button
                type="button"
                onClick={() => setModo('ENTRADA')}
                className={`flex flex-1 items-center justify-center gap-2 rounded-xl py-3.5 text-sm font-black tracking-wide transition-all ${
                  modo === 'ENTRADA'
                    ? 'bg-linear-to-r from-emerald-600 to-teal-500 text-white shadow-lg shadow-emerald-600/30'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800/50'
                }`}
              >
                <Sun className="h-5 w-5" />
                <span>ENTRADA (Mañana)</span>
              </button>
              <button
                type="button"
                onClick={() => setModo('SALIDA')}
                className={`flex flex-1 items-center justify-center gap-2 rounded-xl py-3.5 text-sm font-black tracking-wide transition-all ${
                  modo === 'SALIDA'
                    ? 'bg-linear-to-r from-indigo-600 to-blue-600 text-white shadow-lg shadow-indigo-600/30'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800/50'
                }`}
              >
                <Moon className="h-5 w-5" />
                <span>SALIDA (Tarde)</span>
              </button>
            </div>

            {/* Display del DNI */}
            <div className="rounded-2xl border border-indigo-500/20 bg-slate-950/90 p-5 text-center shadow-inner">
              <p className="text-xs font-bold uppercase tracking-widest text-indigo-300/80 mb-2">
                Ingresa tu número de DNI (8 dígitos)
              </p>
              <div className="flex items-center justify-center h-16 rounded-xl bg-slate-900/90 border border-indigo-500/30 tracking-[0.35em] font-mono text-3xl sm:text-4xl font-black text-sky-400 shadow-inner">
                {dni.padEnd(8, '•')}
              </div>
            </div>

            {/* Teclado Numérico Táctil */}
            <div className="grid grid-cols-3 gap-3">
              {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((num) => (
                <button
                  key={num}
                  type="button"
                  onClick={() => handleKeyPress(num.toString())}
                  disabled={loading || dni.length >= 8}
                  className="flex items-center justify-center rounded-2xl border border-slate-700/60 bg-slate-800/80 py-4 font-mono text-2xl font-black text-slate-100 hover:bg-indigo-600 hover:border-indigo-400 hover:text-white active:scale-95 transition-all disabled:opacity-40 shadow-md"
                >
                  {num}
                </button>
              ))}

              <button
                type="button"
                onClick={handleClear}
                disabled={loading || !dni}
                className="flex items-center justify-center rounded-2xl border border-amber-500/30 bg-amber-500/10 py-4 text-xs font-black uppercase tracking-wider text-amber-300 hover:bg-amber-500/20 active:scale-95 transition-all disabled:opacity-30"
              >
                Borrar
              </button>

              <button
                type="button"
                onClick={() => handleKeyPress('0')}
                disabled={loading || dni.length >= 8}
                className="flex items-center justify-center rounded-2xl border border-slate-700/60 bg-slate-800/80 py-4 font-mono text-2xl font-black text-slate-100 hover:bg-indigo-600 hover:border-indigo-400 hover:text-white active:scale-95 transition-all disabled:opacity-40 shadow-md"
              >
                0
              </button>

              <button
                type="button"
                onClick={handleDelete}
                disabled={loading || !dni}
                className="flex items-center justify-center rounded-2xl border border-red-500/30 bg-red-500/10 py-4 text-slate-300 hover:bg-red-500/20 hover:text-red-300 active:scale-95 transition-all disabled:opacity-30"
              >
                <Delete className="h-6 w-6" />
              </button>
            </div>

            {/* Botón Registrar */}
            <button
              type="button"
              onClick={() => procesarMarcacion()}
              disabled={loading || dni.length !== 8}
              className="flex w-full items-center justify-center gap-3 rounded-2xl bg-linear-to-r from-blue-600 via-indigo-600 to-blue-500 py-4 text-base font-black text-white shadow-xl shadow-blue-600/30 hover:brightness-110 active:scale-98 transition-all disabled:opacity-40 disabled:cursor-not-allowed border border-blue-400/30"
            >
              {loading ? (
                <span>Procesando marcación...</span>
              ) : (
                <>
                  <span>MARCAR ASISTENCIA</span>
                  <ArrowRight className="h-5 w-5" />
                </>
              )}
            </button>
          </div>

          {/* Panel Derecho: Respuesta Visual (Feedback) */}
          <div className="lg:col-span-5 flex items-center">
            <div className="w-full h-full min-h-105 rounded-3xl border border-indigo-500/20 bg-slate-900/60 p-8 flex flex-col items-center justify-center text-center backdrop-blur-xl relative overflow-hidden shadow-2xl">
              
              {loading && (
                <div className="flex flex-col items-center space-y-4 animate-pulse">
                  <div className="h-16 w-16 rounded-full border-4 border-sky-400 border-t-transparent animate-spin" />
                  <p className="text-lg font-bold text-slate-200">Validando DNI...</p>
                </div>
              )}

              {!loading && !result && !error && (
                <div className="flex flex-col items-center space-y-4 text-slate-400">
                  <div className="rounded-full bg-slate-800/80 p-6 border border-slate-700/60 shadow-lg">
                    <User className="h-14 w-14 text-indigo-300" />
                  </div>
                  <h3 className="text-2xl font-black text-white">Esperando Marcación</h3>
                  <p className="text-xs text-indigo-200/80 max-w-xs leading-relaxed">
                    Digita tu DNI en el teclado o pasa tu carnet por el lector para registrar tu ingreso o salida.
                  </p>
                </div>
              )}

              {/* Mensaje de Error */}
              {!loading && error && (
                <div className="flex flex-col items-center space-y-4 text-red-400 animate-in fade-in zoom-in duration-300">
                  <div className="rounded-full bg-red-500/10 p-6 border border-red-500/30 shadow-lg">
                    <ShieldAlert className="h-14 w-14 text-red-400" />
                  </div>
                  <h3 className="text-2xl font-black text-white">No se pudo registrar</h3>
                  <p className="text-sm font-medium text-red-200 max-w-xs leading-relaxed bg-red-950/60 p-4 rounded-2xl border border-red-800/50 shadow-inner">
                    {error}
                  </p>
                  <p className="text-[11px] text-slate-400">
                    La pantalla se reiniciará en unos segundos...
                  </p>
                </div>
              )}

              {/* Resultado Exitoso */}
              {!loading && result && (
                <div className="flex flex-col items-center space-y-4 w-full animate-in fade-in zoom-in duration-300">
                  <div className="relative">
                    {result.persona?.foto_url ? (
                      <img
                        src={result.persona.foto_url}
                        alt="Foto de perfil"
                        className="h-28 w-28 rounded-full object-cover border-4 border-sky-400 shadow-2xl"
                      />
                    ) : (
                      <div className="flex h-28 w-28 items-center justify-center rounded-full bg-linear-to-tr from-blue-600 to-indigo-500 text-3xl font-black text-white shadow-2xl border-4 border-sky-300">
                        {result.persona?.nombre?.[0]}
                        {result.persona?.apellido?.[0]}
                      </div>
                    )}
                    <div className="absolute -bottom-1 -right-1 rounded-full bg-emerald-500 p-2 text-white shadow-lg">
                      <CheckCircle2 className="h-6 w-6" />
                    </div>
                  </div>

                  <div>
                    <span className="inline-block px-3.5 py-1 rounded-full text-[11px] font-black uppercase tracking-widest bg-sky-500/20 text-sky-300 border border-sky-500/30 mb-2">
                      {result.tipo} {result.persona?.cargo ? `• ${result.persona.cargo}` : ''}
                    </span>
                    <h3 className="text-2xl font-black text-white tracking-tight">
                      {result.persona?.nombre} {result.persona?.apellido}
                    </h3>
                    <p className="text-xs font-mono text-indigo-200/80 mt-1">DNI: {result.persona?.dni}</p>
                  </div>

                  {/* Badges de Estado y Hora */}
                  <div className="flex items-center justify-center gap-3 w-full pt-2">
                    {result.estado && (
                      <div
                        className={`px-4 py-2 rounded-xl text-xs font-black tracking-wider border ${
                          result.estado === 'PRESENTE'
                            ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                            : 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                        }`}
                      >
                        {result.estado}
                      </div>
                    )}

                    <div className="px-4 py-2 rounded-xl bg-slate-800 text-slate-100 border border-slate-700 font-mono text-xs font-bold">
                      {result.horaEntrada || result.horaSalida}
                    </div>
                  </div>

                  <p className="text-xs font-medium text-indigo-100 max-w-xs mt-2 bg-slate-950/80 p-3.5 rounded-2xl border border-slate-800/80 shadow-inner">
                    {result.mensaje}
                  </p>

                  <p className="text-[10px] text-slate-400 pt-1">
                    La pantalla se reiniciará automáticamente.
                  </p>
                </div>
              )}

            </div>
          </div>

        </div>
      </main>
    </div>
  )
}