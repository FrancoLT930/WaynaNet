import { useState, useEffect } from 'react'
import { Building, Clock, GraduationCap, Save, CheckCircle, AlertCircle } from 'lucide-react'
import { configuracionService } from '../../services/configuracionService'

export default function ConfiguracionPage() {
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState(null)

  const [form, setForm] = useState({
    nombre_colegio: '',
    telefono: '',
    email: '',
    hora_limite_entrada: '08:00',
    hora_salida_sugerida_trabajador: '16:00'
  })

  const [gradosAgrupados, setGradosAgrupados] = useState({})

  useEffect(() => {
    cargarDatos()
  }, [])

  const cargarDatos = async () => {
    try {
      setLoading(true)
      const [configData, gradosData] = await Promise.all([
        configuracionService.getConfiguracion(),
        configuracionService.getGradosAgrupados()
      ])

      setForm({
        nombre_colegio: configData?.nombre_colegio || "I.E.P. Rijch'ariy Wayna",
        telefono: configData?.telefono || '',
        email: configData?.email || '',
        hora_limite_entrada: configData?.hora_limite_entrada ? configData.hora_limite_entrada.substring(0, 5) : '08:00',
        hora_salida_sugerida_trabajador: configData?.hora_salida_sugerida_trabajador
          ? configData.hora_salida_sugerida_trabajador.substring(0, 5)
          : '16:00'
      })

      setGradosAgrupados(gradosData || {})
    } catch (err) {
      console.error('Error al cargar la página de configuración:', err)
      setMessage({ type: 'error', text: 'Error al cargar los datos de configuración.' })
    } finally {
      setLoading(false)
    }
  }

  const handleChange = (e) => {
    const { name, value } = e.target
    setForm((prev) => ({ ...prev, [name]: value }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    try {
      setSaving(true)
      setMessage(null)

      const payload = {
        ...form,
        hora_limite_entrada: form.hora_limite_entrada.length === 5 ? `${form.hora_limite_entrada}:00` : form.hora_limite_entrada,
        hora_salida_sugerida_trabajador: form.hora_salida_sugerida_trabajador.length === 5 ? `${form.hora_salida_sugerida_trabajador}:00` : form.hora_salida_sugerida_trabajador
      }

      await configuracionService.updateConfiguracion(payload)
      setMessage({ type: 'success', text: 'Configuración actualizada correctamente.' })
    } catch (err) {
      console.error('Error al guardar configuración:', err)
      setMessage({ type: 'error', text: 'No se pudo guardar la configuración: ' + err.message })
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return <div className="p-12 text-center text-slate-500 font-medium text-sm">Cargando configuración...</div>
  }

  return (
    <div className="space-y-6 p-6 max-w-5xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Configuración del Sistema</h1>
        <p className="text-sm text-slate-500">Parámetros institucionales, reglas de asistencia y catálogo de grados</p>
      </div>

      {message && (
        <div
          className={`p-4 rounded-xl flex items-center gap-3 text-xs font-bold ${
            message.type === 'success' ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' : 'bg-red-50 text-red-800 border border-red-200'
          }`}
        >
          {message.type === 'success' ? <CheckCircle className="h-5 w-5" /> : <AlertCircle className="h-5 w-5" />}
          {message.text}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Sección 1: Datos de la Institución */}
        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <Building className="h-5 w-5 text-blue-600" />
            <h2 className="text-base font-bold text-slate-900">Datos de la Institución Educativa</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Nombre del Colegio</label>
              <input
                type="text"
                required
                name="nombre_colegio"
                value={form.nombre_colegio}
                onChange={handleChange}
                className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium text-slate-900 focus:outline-none focus:border-blue-600 focus:bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Teléfono de Contacto</label>
              <input
                type="text"
                name="telefono"
                value={form.telefono}
                onChange={handleChange}
                placeholder="Ej. (01) 456-7890"
                className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium text-slate-900 focus:outline-none focus:border-blue-600 focus:bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Correo Electrónico</label>
              <input
                type="email"
                name="email"
                value={form.email}
                onChange={handleChange}
                placeholder="contacto@colegio.edu.pe"
                className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium text-slate-900 focus:outline-none focus:border-blue-600 focus:bg-white"
              />
            </div>
          </div>
        </div>

        {/* Sección 2: Reglas de Asistencia */}
        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <Clock className="h-5 w-5 text-blue-600" />
            <h2 className="text-base font-bold text-slate-900">Parámetros Globales de Asistencia</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                Hora Límite de Entrada (Estudiantes y Personal)
              </label>
              <input
                type="time"
                required
                name="hora_limite_entrada"
                value={form.hora_limite_entrada}
                onChange={handleChange}
                className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:border-blue-600 focus:bg-white"
              />
              <p className="text-[11px] text-slate-500 mt-1">
                Ingresos registrados después de esta hora se catalogan automáticamente como <strong>TARDANZA</strong>.
              </p>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                Hora Sugerida de Salida (Trabajadores)
              </label>
              <input
                type="time"
                required
                name="hora_salida_sugerida_trabajador"
                value={form.hora_salida_sugerida_trabajador}
                onChange={handleChange}
                className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:border-blue-600 focus:bg-white"
              />
              <p className="text-[11px] text-slate-500 mt-1">
                Hora predeterminada que aparecerá al regularizar salidas pendientes en el módulo de asistencias.
              </p>
            </div>
          </div>
        </div>

        {/* Botón de Guardado */}
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="flex items-center gap-2 px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-md shadow-blue-600/20 disabled:opacity-50 transition-all cursor-pointer"
          >
            <Save className="h-4 w-4" /> {saving ? 'Guardando...' : 'Guardar Cambios'}
          </button>
        </div>
      </form>

      {/* Sección 3: Consulta de Grados por Nivel (Solo Lectura) */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs space-y-4">
        <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
          <GraduationCap className="h-5 w-5 text-blue-600" />
          <h2 className="text-base font-bold text-slate-900">Catálogo de Grados Educativos (Solo Consulta)</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {Object.keys(gradosAgrupados).length === 0 ? (
            <p className="text-xs text-slate-500 col-span-2">No hay grados registrados para mostrar.</p>
          ) : (
            Object.keys(gradosAgrupados).map((nivel) => (
              <div key={nivel} className="bg-slate-50 rounded-xl p-4 border border-slate-200">
                <h3 className="text-xs font-bold uppercase text-blue-700 mb-2 tracking-wide">{nivel}</h3>
                <ul className="space-y-1">
                  {gradosAgrupados[nivel].map((g) => (
                    <li key={g.id} className="text-xs font-semibold text-slate-700 bg-white px-3 py-1.5 rounded-lg border border-slate-200">
                      {g.nombre}
                    </li>
                  ))}
                </ul>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  )
}