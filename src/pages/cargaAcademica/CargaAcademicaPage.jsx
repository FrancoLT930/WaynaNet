import { useState, useEffect } from 'react'
import { BookOpen, UserCheck, Plus, Trash2, Edit2, Save, CheckCircle, AlertCircle, Search, X, AlertTriangle, Lock } from 'lucide-react'
import { cargaAcademicaService } from '../../services/cargaAcademicaService'

export default function CargaAcademicaPage() {
  const [docentes, setDocentes] = useState([])
  const [selectedDocenteId, setSelectedDocenteId] = useState('')
  const [cargaActual, setCargaActual] = useState([])

  const [opciones, setOpciones] = useState({ grados: [], secciones: [], materias: [] })
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [deletingId, setDeletingId] = useState(null)
  const [asignacionAEliminar, setAsignacionAEliminar] = useState(null)
  const [message, setMessage] = useState(null)
  const [searchDocente, setSearchDocente] = useState('')

  // Estados para edición de asignación existente
  const [asignacionAEditar, setAsignacionAEditar] = useState(null)
  const [editForm, setEditForm] = useState({ materia_id: '', grado_id: '', seccion_id: '' })
  const [updatingEdit, setUpdatingEdit] = useState(false)

  // Estados del flujo de selección
  const [materiaId, setMateriaId] = useState('')
  const [nivelSeleccionado, setNivelSeleccionado] = useState('INICIAL')
  const [gradoActivoPrimaria, setGradoActivoPrimaria] = useState(null)
  const [salonesSeleccionados, setSalonesSeleccionados] = useState([])

  // Estado para almacenar qué salones ya están asignados para la materia elegida
  const [salonesOcupados, setSalonesOcupados] = useState([])

  useEffect(() => {
    cargarInicial()
  }, [])

  useEffect(() => {
    if (selectedDocenteId) {
      cargarCargaDocente(selectedDocenteId)
    } else {
      setCargaActual([])
    }
  }, [selectedDocenteId])

  useEffect(() => {
    if (materiaId) {
      cargarOcupados(materiaId)
    } else {
      setSalonesOcupados([])
    }
    setSalonesSeleccionados([])
  }, [materiaId])

  const cargarInicial = async () => {
    try {
      setLoading(true)
      const [listaDocentes, opts] = await Promise.all([
        cargaAcademicaService.getDocentes(),
        cargaAcademicaService.getOpcionesAsignacion()
      ])

      setDocentes(listaDocentes)
      setOpciones(opts)

      if (listaDocentes.length > 0) {
        setSelectedDocenteId(listaDocentes[0].id)
      }
    } catch (err) {
      console.error('Error al cargar datos iniciales:', err)
      setMessage({ type: 'error', text: err.message || 'Error al cargar los catálogos.' })
    } finally {
      setLoading(false)
    }
  }

  const cargarCargaDocente = async (docenteId) => {
    try {
      const data = await cargaAcademicaService.getCargaDocente(docenteId)
      setCargaActual(data)
    } catch (err) {
      console.error('Error al cargar asignaciones del docente:', err)
    }
  }

  const cargarOcupados = async (idMateria) => {
    try {
      const ocupados = await cargaAcademicaService.getSalonesOcupadosPorMateria(idMateria)
      setSalonesOcupados(ocupados)
    } catch (error) {
      console.error('Error al cargar salones ocupados:', error)
    }
  }

  const tieneNombresConAnio = opciones.grados.some((g) => (g.nombre || '').toLowerCase().includes('año'))
  const esGradoInicial = (grado) => {
    const nombre = (grado.nombre || '').toLowerCase()
    if (tieneNombresConAnio) {
      return nombre.includes('año') || nombre.includes('inicial')
    }
    return Number(grado.nivel_id) === 1
  }

  const gradosFiltrados = opciones.grados.filter((g) =>
    nivelSeleccionado === 'INICIAL' ? esGradoInicial(g) : !esGradoInicial(g)
  )

  const seccionA = opciones.secciones.find((s) => s.letra?.toUpperCase() === 'A')
  const seccionB = opciones.secciones.find((s) => s.letra?.toUpperCase() === 'B')
  const seccionesPrimaria = [seccionA, seccionB].filter(Boolean)
  const seccionBaseInicial =
    opciones.secciones.find((s) => ['ÚNICA', 'UNICA'].includes(s.letra?.toUpperCase())) ||
    seccionA ||
    opciones.secciones[0]

  const verificarOcupacion = (gradoId, seccionId) => {
    const ocupacion = salonesOcupados.find(
      (o) => Number(o.grado_id) === Number(gradoId) && Number(o.seccion_id) === Number(seccionId)
    )
    if (!ocupacion) return { ocupado: false }

    const nombreProfesor = `${ocupacion.trabajadores?.usuarios?.nombre} ${ocupacion.trabajadores?.usuarios?.apellido}`
    return {
      ocupado: true,
      profesor: nombreProfesor,
      esMio: Number(ocupacion.trabajador_id) === Number(selectedDocenteId)
    }
  }

  const handleCambiarNivel = (nuevoNivel) => {
    setNivelSeleccionado(nuevoNivel)
    if (nuevoNivel === 'INICIAL') {
      setGradoActivoPrimaria(null)
    }
  }

  const handleToggleGradoInicial = (grado) => {
    if (!seccionBaseInicial) {
      return setMessage({ type: 'error', text: 'No hay secciones configuradas en el sistema.' })
    }

    const infoOcupado = verificarOcupacion(grado.id, seccionBaseInicial.id)
    if (infoOcupado.ocupado) return

    const idKey = `${grado.id}_${seccionBaseInicial.id}`
    setSalonesSeleccionados((prev) => {
      const existe = prev.some((item) => item.idKey === idKey)
      if (existe) {
        return prev.filter((item) => item.idKey !== idKey)
      }
      return [
        ...prev,
        {
          idKey,
          grado_id: grado.id,
          seccion_id: seccionBaseInicial.id,
          nombreSalon: grado.nombre
        }
      ]
    })
  }

  const handleToggleSeccionPrimaria = (grado, seccion) => {
    const infoOcupado = verificarOcupacion(grado.id, seccion.id)
    if (infoOcupado.ocupado) return

    const idKey = `${grado.id}_${seccion.id}`
    setSalonesSeleccionados((prev) => {
      const existe = prev.some((item) => item.idKey === idKey)
      if (existe) {
        return prev.filter((item) => item.idKey !== idKey)
      }
      return [
        ...prev,
        {
          idKey,
          grado_id: grado.id,
          seccion_id: seccion.id,
          nombreSalon: `${grado.nombre} - Sección ${seccion.letra}`
        }
      ]
    })
  }

  const handleQuitarSalonResumen = (idKey) => {
    setSalonesSeleccionados((prev) => prev.filter((item) => item.idKey !== idKey))
  }

  const handleAddAsignacionesMasivas = async (e) => {
    e.preventDefault()
    if (!selectedDocenteId) {
      return setMessage({ type: 'error', text: 'Seleccione un docente antes de asignar.' })
    }

    if (!materiaId) {
      return setMessage({ type: 'error', text: 'Seleccione la materia o curso a asignar.' })
    }

    if (salonesSeleccionados.length === 0) {
      return setMessage({ type: 'error', text: 'Seleccione al menos un salón antes de asignar.' })
    }

    try {
      setSaving(true)
      setMessage(null)

      const result = await cargaAcademicaService.asignarCargaLote({
        trabajador_id: selectedDocenteId,
        materia_id: materiaId,
        salonesSeleccionados
      })

      let textoExito = `Se asignó la materia correctamente en ${result.insertados} salón(es).`
      if (result.omitidos.length > 0) {
        textoExito += ` Omitidos por asignación previa: ${result.omitidos.join(', ')}.`
      }

      setMessage({ type: 'success', text: textoExito })
      setSalonesSeleccionados([])
      setGradoActivoPrimaria(null)
      cargarCargaDocente(selectedDocenteId)
      cargarOcupados(materiaId)
    } catch (err) {
      console.error('Error al agregar asignaciones:', err)
      setMessage({ type: 'error', text: err.message })
    } finally {
      setSaving(false)
    }
  }

  // Abrir modal de edición
  const handleAbrirEditar = (asignacion) => {
    setAsignacionAEditar(asignacion)
    setEditForm({
      materia_id: asignacion.materia_id || '',
      grado_id: asignacion.grado_id || '',
      seccion_id: asignacion.seccion_id || seccionBaseInicial?.id || ''
    })
  }

  // Cambiar grado dentro del modal de edición
  const handleEditGradoChange = (nuevoGradoId) => {
    const gradoObj = opciones.grados.find((g) => Number(g.id) === Number(nuevoGradoId))
    if (gradoObj && esGradoInicial(gradoObj) && seccionBaseInicial) {
      setEditForm((prev) => ({
        ...prev,
        grado_id: nuevoGradoId,
        seccion_id: seccionBaseInicial.id
      }))
    } else {
      const esSeccionPrimariaValida = seccionesPrimaria.some(
        (s) => Number(s.id) === Number(editForm.seccion_id)
      )
      setEditForm((prev) => ({
        ...prev,
        grado_id: nuevoGradoId,
        seccion_id: esSeccionPrimariaValida ? prev.seccion_id : (seccionesPrimaria[0]?.id || '')
      }))
    }
  }

  const handleGuardarEdicion = async (e) => {
    e.preventDefault()
    if (!asignacionAEditar) return

    if (!editForm.materia_id || !editForm.grado_id || !editForm.seccion_id) {
      return setMessage({ type: 'error', text: 'Completa materia, grado y sección para actualizar.' })
    }

    try {
      setUpdatingEdit(true)
      setMessage(null)
      await cargaAcademicaService.actualizarCarga(asignacionAEditar.id, editForm)
      setMessage({ type: 'success', text: 'Asignación académica actualizada correctamente.' })
      setAsignacionAEditar(null)
      cargarCargaDocente(selectedDocenteId)
      if (materiaId) cargarOcupados(materiaId)
    } catch (err) {
      console.error('Error al actualizar asignación:', err)
      setMessage({ type: 'error', text: err.message || 'No se pudo actualizar la asignación.' })
    } finally {
      setUpdatingEdit(false)
    }
  }

  const confirmarEliminacion = async () => {
    if (!asignacionAEliminar) return
    const id = asignacionAEliminar.id

    try {
      setDeletingId(id)
      setMessage(null)
      await cargaAcademicaService.eliminarCarga(id)
      setMessage({ type: 'success', text: 'Curso retirado de la carga del docente.' })
      setAsignacionAEliminar(null)
      cargarCargaDocente(selectedDocenteId)
      if (materiaId) cargarOcupados(materiaId)
    } catch (err) {
      console.error('Error al eliminar asignación:', err)
      setAsignacionAEliminar(null)
      setMessage({ type: 'error', text: err.message })
    } finally {
      setDeletingId(null)
    }
  }

  const docentesFiltrados = docentes.filter((d) => {
    const q = searchDocente.toLowerCase().trim()
    if (!q) return true
    const nombre = `${d.usuarios?.nombre || ''} ${d.usuarios?.apellido || ''}`.toLowerCase()
    const dni = d.usuarios?.dni || ''
    return nombre.includes(q) || dni.includes(q)
  })

  const docenteSeleccionadoObj = docentes.find((d) => Number(d.id) === Number(selectedDocenteId))
  const gradoPrimariaObj = gradosFiltrados.find((g) => Number(g.id) === Number(gradoActivoPrimaria))

  const gradoEditObj = opciones.grados.find((g) => Number(g.id) === Number(editForm.grado_id))
  const esEditInicial = gradoEditObj ? esGradoInicial(gradoEditObj) : false

  if (loading) {
    return <div className="p-12 text-center text-slate-500 font-medium text-sm">Cargando carga académica...</div>
  }

  return (
    <div className="space-y-6 p-6 max-w-7xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Carga Académica Docente</h1>
        <p className="text-sm text-slate-500">Asignación masiva de materias, grados y secciones al personal docente</p>
      </div>

      {message && (
        <div
          className={`p-4 rounded-xl flex items-center gap-3 text-xs font-bold ${
            message.type === 'success'
              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
              : 'bg-red-50 text-red-800 border border-red-200'
          }`}
        >
          {message.type === 'success' ? <CheckCircle className="h-5 w-5" /> : <AlertCircle className="h-5 w-5" />}
          {message.text}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Columna Izquierda: Lista de Docentes */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <UserCheck className="h-5 w-5 text-blue-600" />
            <h2 className="text-base font-bold text-slate-900">Seleccionar Docente</h2>
          </div>

          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              placeholder="Buscar docente por nombre o DNI..."
              value={searchDocente}
              onChange={(e) => setSearchDocente(e.target.value)}
              className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 font-medium focus:outline-none focus:border-blue-600 focus:bg-white"
            />
          </div>

          <div className="space-y-1.5 max-h-[500px] overflow-y-auto pr-1">
            {docentesFiltrados.length === 0 ? (
              <p className="text-xs text-slate-400 p-3 text-center">No se encontraron docentes.</p>
            ) : (
              docentesFiltrados.map((d) => {
                const isSelected = Number(d.id) === Number(selectedDocenteId)
                return (
                  <button
                    key={d.id}
                    onClick={() => setSelectedDocenteId(d.id)}
                    className={`w-full text-left p-3 rounded-xl border text-xs transition-all flex flex-col gap-0.5 cursor-pointer ${
                      isSelected
                        ? 'bg-blue-50 border-blue-600 text-blue-900 font-bold shadow-xs'
                        : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <span className="font-bold text-slate-900">
                      {d.usuarios?.apellido}, {d.usuarios?.nombre}
                    </span>
                    <div className="flex items-center justify-between text-[11px] text-slate-500">
                      <span>DNI: {d.usuarios?.dni || 'S/D'}</span>
                      <span className="capitalize font-semibold text-blue-600">{d.cargo || 'Profesor'}</span>
                    </div>
                  </button>
                )
              })
            )}
          </div>
        </div>

        {/* Columna Derecha: Formulario y Tabla de Asignaciones */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <Plus className="h-5 w-5 text-blue-600" />
                <h2 className="text-base font-bold text-slate-900">Asignación Masiva por Materia</h2>
              </div>
              {docenteSeleccionadoObj && (
                <span className="text-xs font-bold text-blue-700 bg-blue-50 px-3 py-1 rounded-lg border border-blue-200">
                  {docenteSeleccionadoObj.usuarios?.nombre} {docenteSeleccionadoObj.usuarios?.apellido}
                </span>
              )}
            </div>

            <form onSubmit={handleAddAsignacionesMasivas} className="space-y-4">
              {/* 1. Selección de Materia */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">1. Materia / Curso</label>
                <select
                  required
                  value={materiaId}
                  onChange={(e) => setMateriaId(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:border-blue-600 focus:bg-white"
                >
                  <option value="">Seleccionar Materia</option>
                  {opciones.materias.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.nombre} ({m.codigo || 'S/C'})
                    </option>
                  ))}
                </select>
              </div>

              {/* 2. Selector de Nivel */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1.5">2. Nivel Educativo</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => handleCambiarNivel('INICIAL')}
                    className={`py-2.5 px-4 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                      nivelSeleccionado === 'INICIAL'
                        ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    Inicial
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCambiarNivel('PRIMARIA')}
                    className={`py-2.5 px-4 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                      nivelSeleccionado === 'PRIMARIA'
                        ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    Primaria
                  </button>
                </div>
              </div>

              {/* 3. Selector de Grados (y Secciones A/B a la derecha en Primaria) */}
              {materiaId && (
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1.5">
                    3. {nivelSeleccionado === 'INICIAL' ? 'Seleccionar Grados (Inicial)' : 'Seleccionar Grados y Secciones (Primaria)'}
                  </label>

                  {nivelSeleccionado === 'INICIAL' ? (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 p-3 bg-slate-50 rounded-xl border border-slate-200">
                      {gradosFiltrados.length === 0 ? (
                        <p className="text-xs text-slate-400 col-span-3 text-center py-2">No hay grados de Inicial registrados.</p>
                      ) : (
                        gradosFiltrados.map((grado) => {
                          const infoOcupado = seccionBaseInicial ? verificarOcupacion(grado.id, seccionBaseInicial.id) : { ocupado: false }
                          const isSelected = salonesSeleccionados.some((s) => Number(s.grado_id) === Number(grado.id))

                          return (
                            <button
                              key={grado.id}
                              type="button"
                              disabled={infoOcupado.ocupado}
                              onClick={() => handleToggleGradoInicial(grado)}
                              className={`flex flex-col items-center justify-center py-2 px-3 rounded-xl border text-xs font-bold transition-all ${
                                infoOcupado.ocupado
                                  ? 'bg-slate-200 text-slate-400 border-slate-200 cursor-not-allowed opacity-70'
                                  : isSelected
                                  ? 'bg-blue-600 text-white border-blue-600 shadow-xs cursor-pointer'
                                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100 cursor-pointer'
                              }`}
                            >
                              <span>{grado.nombre}</span>
                              {infoOcupado.ocupado && (
                                <span className="text-[9px] font-semibold mt-1 bg-slate-300/50 px-1.5 py-0.5 rounded text-slate-500 flex items-center gap-1">
                                  <Lock className="h-2.5 w-2.5" /> {infoOcupado.esMio ? 'Ya lo dictas' : infoOcupado.profesor}
                                </span>
                              )}
                            </button>
                          )
                        })
                      )}
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-3.5 bg-slate-50 rounded-xl border border-slate-200">
                      {/* Lista de Grados */}
                      <div className="space-y-2">
                        <span className="block text-[11px] font-bold text-slate-500 uppercase">Grados</span>
                        <div className="grid grid-cols-2 gap-2">
                          {gradosFiltrados.length === 0 ? (
                            <p className="text-xs text-slate-400 col-span-2 py-2">No hay grados de Primaria.</p>
                          ) : (
                            gradosFiltrados.map((grado) => {
                              const seccionesDelGrado = salonesSeleccionados.filter(
                                (s) => Number(s.grado_id) === Number(grado.id)
                              )
                              const tieneSeleccion = seccionesDelGrado.length > 0
                              const esActivo = Number(gradoActivoPrimaria) === Number(grado.id)

                              return (
                                <button
                                  key={grado.id}
                                  type="button"
                                  onClick={() => setGradoActivoPrimaria(grado.id)}
                                  className={`py-2.5 px-3 rounded-xl border text-xs font-bold transition-all cursor-pointer flex items-center justify-between ${
                                    esActivo
                                      ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                                      : tieneSeleccion
                                      ? 'bg-blue-50 text-blue-800 border-blue-300'
                                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                                  }`}
                                >
                                  <span className="truncate">{grado.nombre}</span>
                                  {tieneSeleccion && (
                                    <span
                                      className={`ml-1.5 text-[10px] px-1.5 py-0.5 rounded-md font-extrabold ${
                                        esActivo ? 'bg-white/20 text-white' : 'bg-blue-600 text-white'
                                      }`}
                                    >
                                      {seccionesDelGrado
                                        .map((s) => s.nombreSalon.split('Sección ')[1])
                                        .filter(Boolean)
                                        .join(',')}
                                    </span>
                                  )}
                                </button>
                              )
                            })
                          )}
                        </div>
                      </div>

                      {/* Botones de Secciones A y B */}
                      <div className="flex flex-col justify-between border-t md:border-t-0 md:border-l border-slate-200 pt-3 md:pt-0 md:pl-4">
                        <div>
                          <span className="block text-[11px] font-bold text-slate-500 uppercase mb-2">
                            Secciones {gradoPrimariaObj ? `— ${gradoPrimariaObj.nombre}` : ''}
                          </span>

                          {!gradoPrimariaObj ? (
                            <div className="p-4 rounded-xl border border-dashed border-slate-300 bg-white text-center text-xs text-slate-400">
                              Seleccione un grado a la izquierda.
                            </div>
                          ) : (
                            <div className="grid grid-cols-2 gap-2.5">
                              {seccionesPrimaria.map((sec) => {
                                const infoOcupado = verificarOcupacion(gradoPrimariaObj.id, sec.id)
                                const isSecSelected = salonesSeleccionados.some((s) => s.idKey === `${gradoPrimariaObj.id}_${sec.id}`)

                                return (
                                  <button
                                    key={sec.id}
                                    type="button"
                                    disabled={infoOcupado.ocupado}
                                    onClick={() => handleToggleSeccionPrimaria(gradoPrimariaObj, sec)}
                                    className={`flex flex-col items-center justify-center py-2 px-2 rounded-xl border text-xs font-bold transition-all ${
                                      infoOcupado.ocupado
                                        ? 'bg-slate-200 text-slate-400 border-slate-200 cursor-not-allowed opacity-70'
                                        : isSecSelected
                                        ? 'bg-blue-600 text-white border-blue-600 shadow-xs cursor-pointer'
                                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100 cursor-pointer'
                                    }`}
                                  >
                                    <span>Sección {sec.letra}</span>
                                    {infoOcupado.ocupado && (
                                      <span className="text-[9px] text-center font-semibold mt-1 bg-slate-300/50 px-1 py-0.5 rounded text-slate-500">
                                        <Lock className="h-2 w-2 inline mb-0.5" /> {infoOcupado.esMio ? 'Ya lo dictas' : infoOcupado.profesor}
                                      </span>
                                    )}
                                  </button>
                                )
                              })}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Resumen de salones seleccionados antes de guardar */}
              {salonesSeleccionados.length > 0 && (
                <div className="p-3 bg-blue-50/70 border border-blue-200 rounded-xl space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase text-blue-800">
                      Salones seleccionados ({salonesSeleccionados.length})
                    </span>
                    <button
                      type="button"
                      onClick={() => setSalonesSeleccionados([])}
                      className="text-[11px] font-bold text-blue-700 hover:text-blue-900 cursor-pointer"
                    >
                      Limpiar
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {salonesSeleccionados.map((salon) => (
                      <span
                        key={salon.idKey}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white border border-blue-200 text-xs font-bold text-slate-800"
                      >
                        {salon.nombreSalon}
                        <button
                          type="button"
                          onClick={() => handleQuitarSalonResumen(salon.idKey)}
                          className="text-slate-400 hover:text-red-600 cursor-pointer"
                          title="Quitar salón"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex justify-end pt-2">
                <button
                  type="submit"
                  disabled={saving || !selectedDocenteId || !materiaId || salonesSeleccionados.length === 0}
                  className="flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-md shadow-blue-600/20 disabled:opacity-50 transition-all cursor-pointer"
                >
                  <Plus className="h-4 w-4" /> {saving ? 'Asignando en lote...' : 'Asignar a Salones Seleccionados'}
                </button>
              </div>
            </form>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="p-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <BookOpen className="h-5 w-5 text-blue-600" />
                <h2 className="text-base font-bold text-slate-900">
                  Asignaciones Actuales ({cargaActual.length})
                </h2>
              </div>
            </div>

            {cargaActual.length === 0 ? (
              <div className="p-8 text-center text-slate-500 font-medium text-xs">
                El docente seleccionado no tiene carga académica asignada.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-50 text-slate-500 font-bold uppercase tracking-wider border-b border-slate-200">
                      <th className="p-3.5">Materia / Curso</th>
                      <th className="p-3.5">Grado</th>
                      <th className="p-3.5">Sección</th>
                      <th className="p-3.5 text-right">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {cargaActual.map((c) => (
                      <tr key={c.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="p-3.5 font-bold text-slate-900">
                          {c.materias?.nombre} <span className="text-slate-400 font-normal">({c.materias?.codigo || 'S/C'})</span>
                        </td>
                        <td className="p-3.5 text-slate-700 font-bold">{c.grados?.nombre}</td>
                        <td className="p-3.5 text-slate-700 font-bold">
                          Sección {c.secciones?.letra || 'Sin asignar'}
                        </td>
                        <td className="p-3.5 text-right">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleAbrirEditar(c)}
                              className="p-1.5 hover:bg-blue-50 text-blue-600 rounded-lg transition-colors inline-flex items-center text-xs font-semibold cursor-pointer"
                              title="Editar curso, grado o sección"
                            >
                              <Edit2 className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setAsignacionAEliminar(c)}
                              disabled={deletingId === c.id}
                              className="p-1.5 hover:bg-red-50 text-red-600 rounded-lg transition-colors inline-flex items-center text-xs font-semibold disabled:opacity-50 cursor-pointer"
                              title="Retirar curso asignado"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Modal de Edición de Asignación */}
      {asignacionAEditar && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-[1px] p-4"
          onClick={() => !updatingEdit && setAsignacionAEditar(null)}
        >
          <div
            className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-md w-full p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">Editar Asignación Académica</h3>
              <button
                type="button"
                disabled={updatingEdit}
                onClick={() => setAsignacionAEditar(null)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleGuardarEdicion} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Materia / Curso</label>
                <select
                  required
                  value={editForm.materia_id}
                  onChange={(e) => setEditForm({ ...editForm, materia_id: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:border-blue-600 focus:bg-white"
                >
                  <option value="">Seleccionar Materia</option>
                  {opciones.materias.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.nombre} ({m.codigo || 'S/C'})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Grado</label>
                  <select
                    required
                    value={editForm.grado_id}
                    onChange={(e) => handleEditGradoChange(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:border-blue-600 focus:bg-white"
                  >
                    <option value="">Seleccionar Grado</option>
                    {opciones.grados.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.nombre}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Sección</label>
                  <select
                    required
                    disabled={esEditInicial}
                    value={editForm.seccion_id}
                    onChange={(e) => setEditForm({ ...editForm, seccion_id: e.target.value })}
                    className={`w-full p-2.5 border border-slate-300 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:border-blue-600 ${
                      esEditInicial ? 'bg-slate-100 opacity-75 cursor-not-allowed' : 'bg-slate-50 focus:bg-white'
                    }`}
                  >
                    {esEditInicial && seccionBaseInicial ? (
                      <option value={seccionBaseInicial.id}>Sección {seccionBaseInicial.letra}</option>
                    ) : (
                      <>
                        <option value="">Seleccionar Sección</option>
                        {seccionesPrimaria.map((s) => (
                          <option key={s.id} value={s.id}>
                            Sección {s.letra}
                          </option>
                        ))}
                      </>
                    )}
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  disabled={updatingEdit}
                  onClick={() => setAsignacionAEditar(null)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={updatingEdit}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-sm disabled:opacity-50 cursor-pointer"
                >
                  <Save className="h-3.5 w-3.5" />
                  {updatingEdit ? 'Guardando...' : 'Guardar Cambios'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal ligero de confirmación para retirar curso */}
      {asignacionAEliminar && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-[1px] p-4"
          onClick={() => !deletingId && setAsignacionAEliminar(null)}
        >
          <div
            className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-md w-full p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-red-50 border border-red-100 text-red-600 flex items-center justify-center shrink-0">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div className="space-y-1">
                <h3 className="text-base font-bold text-slate-900">¿Retirar curso asignado?</h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Se quitará <span className="font-bold text-slate-900">{asignacionAEliminar.materias?.nombre}</span>{' '}
                  ({asignacionAEliminar.grados?.nombre} — Sección {asignacionAEliminar.secciones?.letra}) de la carga de{' '}
                  <span className="font-bold text-slate-900">
                    {docenteSeleccionadoObj?.usuarios?.nombre} {docenteSeleccionadoObj?.usuarios?.apellido}
                  </span>.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                disabled={Boolean(deletingId)}
                onClick={() => setAsignacionAEliminar(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
              >
                Mantener curso
              </button>
              <button
                type="button"
                disabled={Boolean(deletingId)}
                onClick={confirmarEliminacion}
                className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold shadow-sm disabled:opacity-50 cursor-pointer"
              >
                {deletingId ? 'Retirando...' : 'Retirar curso'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}