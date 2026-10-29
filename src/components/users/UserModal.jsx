import { useState, useEffect } from 'react'
import {
  X,
  Save,
  User,
  Mail,
  CreditCard,
  Shield,
  AlertTriangle,
  Lock,
  Eye,
  EyeOff,
  Building2,
  BookOpen,
  Phone
} from 'lucide-react'
import { userService } from '../../services/userService'

export default function UserModal({ isOpen, onClose, onSave, currentUser, roles = [], isSelf, lockRole = false }) {
  const [formData, setFormData] = useState({
    dni: '',
    nombre: '',
    apellido: '',
    email: '',
    telefono: '',
    password: '',
    confirmPassword: '',
    rol_id: '',
    departamento_id: '',
    materia_id: '',
    grado_id: '',
    cargo: '',
    preferencia_vista: 'default'
  })

  const [departamentos, setDepartamentos] = useState([])
  const [materias, setMaterias] = useState([])
  const [grados, setGrados] = useState([])
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  // Cargar catálogos al abrir el modal con manejo independiente de errores
  useEffect(() => {
    if (isOpen) {
      cargarCatalogos()
    }
  }, [isOpen])

  const cargarCatalogos = async () => {
    try {
      const deptosData = await userService.getDepartamentos().catch((e) => {
        console.error('Error al cargar departamentos:', e)
        return []
      })
      const matData = await userService.getMaterias().catch((e) => {
        console.error('Error al cargar materias:', e)
        return []
      })
      const gradData = await userService.getGrados().catch((e) => {
        console.error('Error al cargar grados:', e)
        return []
      })

      setDepartamentos(deptosData || [])
      setMaterias(matData || [])
      setGrados(gradData || [])
    } catch (err) {
      console.error('Error general al cargar catálogos:', err)
    }
  }

  // Sincronizar datos al crear o editar usuario
  useEffect(() => {
    if (!isOpen) return

    // Buscar flexiblemente el rol Apoderado / Padre
    const rolPadre = roles.find((r) => {
      if (!r?.nombre) return false
      const name = r.nombre.toUpperCase()
      return name.includes('PADRE') || name.includes('APODERADO') || name.includes('FAMILIA')
    })

    const targetRolId = lockRole && rolPadre ? rolPadre.id : currentUser?.rol_id || roles[0]?.id || ''

    if (currentUser) {
      const trabData = Array.isArray(currentUser.trabajadores)
        ? currentUser.trabajadores[0]
        : currentUser.trabajadores

      const asigData = trabData?.profesor_materia_seccion?.[0]

      setFormData({
        dni: currentUser.dni || '',
        nombre: currentUser.nombre || '',
        apellido: currentUser.apellido || '',
        email: currentUser.email || '',
        telefono: currentUser.telefono || '',
        password: '',
        confirmPassword: '',
        rol_id: targetRolId,
        departamento_id: trabData?.departamento_id || '',
        materia_id: asigData?.materia_id || '',
        grado_id: asigData?.grado_id || '',
        cargo: trabData?.cargo || '',
        preferencia_vista: currentUser.preferencia_vista || 'default'
      })
    } else {
      setFormData({
        dni: '',
        nombre: '',
        apellido: '',
        email: '',
        telefono: '',
        password: '',
        confirmPassword: '',
        rol_id: targetRolId,
        departamento_id: '',
        materia_id: '',
        grado_id: '',
        cargo: '',
        preferencia_vista: 'default'
      })
    }
    setError('')
    setShowPassword(false)
  }, [currentUser, roles, isOpen, lockRole])

  if (!isOpen) return null

  // Identificar el rol seleccionado de forma flexible (limpiando tildes y mayúsculas)
  const rolSeleccionado = roles.find((r) => Number(r.id) === Number(formData.rol_id))
  const nombreRol = rolSeleccionado?.nombre
    ? rolSeleccionado.nombre.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase()
    : ''

  const esTrabajador = nombreRol === 'TRABAJADOR'
  const esProfesor = nombreRol.includes('PROFESOR') || nombreRol.includes('DOCENTE')

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    if (formData.dni.length !== 8) {
      setError('El DNI debe tener exactamente 8 dígitos.')
      return
    }

    // Validar área obligatoria únicamente para TRABAJADOR
    if (esTrabajador && !formData.departamento_id) {
      setError('Debes seleccionar un Área / Departamento para el personal.')
      return
    }

    // Validaciones de contraseña al crear un nuevo usuario
    if (!currentUser) {
      if (!formData.password) {
        setError('Debes ingresar una contraseña.')
        return
      }
      if (formData.password.length < 6) {
        setError('La contraseña debe tener al menos 6 caracteres.')
        return
      }
      if (formData.password !== formData.confirmPassword) {
        setError('Las contraseñas no coinciden.')
        return
      }
    }

    // Confirmación al cambiar de rol a un usuario existente
    if (currentUser && Number(formData.rol_id) !== Number(currentUser.rol_id)) {
      const confirmRoleChange = window.confirm(
        `⚠️ ATENCIÓN: ¿Estás seguro de que deseas cambiar el rol de ${currentUser.nombre} ${currentUser.apellido}? Esto modificará sus permisos de acceso al sistema.`
      )
      if (!confirmRoleChange) return
    }

    // Sanitizar payload: transformar cadenas vacías "" en null o enteros para evitar error de sintaxis en PostgreSQL
    const payload = {
      ...formData,
      rol_id: formData.rol_id ? Number(formData.rol_id) : null,
      departamento_id: formData.departamento_id ? Number(formData.departamento_id) : null,
      materia_id: formData.materia_id ? Number(formData.materia_id) : null,
      grado_id: formData.grado_id ? Number(formData.grado_id) : null
    }

    try {
      setLoading(true)
      await onSave(payload)
      onClose()
    } catch (err) {
      console.error(err)
      setError(err.message || 'Error al guardar el usuario.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl border border-slate-200">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <h2 className="text-xl font-bold text-slate-900">
            {lockRole ? 'Nuevo Apoderado / Padre de Familia' : currentUser ? 'Editar Usuario' : 'Nuevo Usuario'}
          </h2>
          <button
            onClick={onClose}
            type="button"
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {error && (
          <div className="mt-4 rounded-xl bg-red-50 p-3 text-sm font-medium text-red-600 border border-red-200">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} autoComplete="off" className="mt-4 space-y-4">
          
          {/* DNI y Rol */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-slate-700">
                DNI
              </label>
              <div className="relative">
                <input
                  type="text"
                  required
                  maxLength={8}
                  autoComplete="off"
                  value={formData.dni}
                  onChange={(e) => setFormData({ ...formData, dni: e.target.value.replace(/\D/g, '') })}
                  placeholder="12345678"
                  className="w-full rounded-xl bg-slate-50 border border-slate-300 p-3 pl-10 text-slate-900 placeholder-slate-400 focus:bg-white focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 focus:outline-none transition-all font-medium text-sm"
                />
                <CreditCard className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-slate-700">
                Rol
              </label>
              <div className="relative">
                <select
                  required
                  disabled={isSelf || lockRole}
                  value={formData.rol_id}
                  onChange={(e) => setFormData({ ...formData, rol_id: Number(e.target.value) })}
                  className={`w-full rounded-xl border border-slate-300 p-3 pl-10 text-slate-900 focus:bg-white focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 focus:outline-none transition-all font-medium text-sm appearance-none ${
                    isSelf || lockRole ? 'bg-slate-100 opacity-70 cursor-not-allowed' : 'bg-slate-50'
                  }`}
                >
                  <option value="" disabled>Seleccionar Rol</option>
                  {roles.map((rol) => (
                    <option key={rol.id} value={rol.id}>
                      {rol.nombre}
                    </option>
                  ))}
                </select>
                <Shield className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              </div>
              {lockRole ? (
                <p className="mt-1 text-[11px] font-semibold text-blue-600 flex items-center gap-1">
                  🔒 Rol fijado para registro de Apoderado.
                </p>
              ) : isSelf ? (
                <p className="mt-1 flex items-center gap-1 text-[11px] font-medium text-amber-600">
                  <AlertTriangle className="h-3 w-3 inline" /> No puedes cambiar tu propio rol.
                </p>
              ) : null}
            </div>
          </div>

          {/* Nombre y Apellido */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-slate-700">
                Nombre
              </label>
              <div className="relative">
                <input
                  type="text"
                  required
                  autoComplete="off"
                  value={formData.nombre}
                  onChange={(e) => setFormData({ ...formData, nombre: e.target.value })}
                  placeholder="Juan"
                  className="w-full rounded-xl bg-slate-50 border border-slate-300 p-3 pl-10 text-slate-900 placeholder-slate-400 focus:bg-white focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 focus:outline-none transition-all font-medium text-sm"
                />
                <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-slate-700">
                Apellido
              </label>
              <div className="relative">
                <input
                  type="text"
                  required
                  autoComplete="off"
                  value={formData.apellido}
                  onChange={(e) => setFormData({ ...formData, apellido: e.target.value })}
                  placeholder="Pérez"
                  className="w-full rounded-xl bg-slate-50 border border-slate-300 p-3 pl-10 text-slate-900 placeholder-slate-400 focus:bg-white focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 focus:outline-none transition-all font-medium text-sm"
                />
                <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              </div>
            </div>
          </div>

          {/* Correo Electrónico y Teléfono */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-slate-700">
                Correo Electrónico
              </label>
              <div className="relative">
                <input
                  type="email"
                  required
                  autoComplete="new-email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  placeholder="usuario@colegio.edu.pe"
                  className="w-full rounded-xl bg-slate-50 border border-slate-300 p-3 pl-10 text-slate-900 placeholder-slate-400 focus:bg-white focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 focus:outline-none transition-all font-medium text-sm"
                />
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-slate-700">
                Teléfono / Celular
              </label>
              <div className="relative">
                <input
                  type="text"
                  maxLength={9}
                  autoComplete="off"
                  value={formData.telefono}
                  onChange={(e) => setFormData({ ...formData, telefono: e.target.value.replace(/\D/g, '') })}
                  placeholder="987654321"
                  className="w-full rounded-xl bg-slate-50 border border-slate-300 p-3 pl-10 text-slate-900 placeholder-slate-400 focus:bg-white focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 focus:outline-none transition-all font-medium text-sm"
                />
                <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              </div>
            </div>
          </div>

          {/* Campos de Contraseña (Solo al crear) */}
          {!currentUser && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-slate-700">
                  Contraseña
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete="new-password"
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    placeholder="••••••••"
                    className="w-full rounded-xl bg-slate-50 border border-slate-300 p-3 pl-10 pr-10 text-slate-900 placeholder-slate-400 focus:bg-white focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 focus:outline-none transition-all font-medium text-sm"
                  />
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-slate-700">
                  Confirmar Contraseña
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete="new-password"
                    value={formData.confirmPassword}
                    onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                    placeholder="••••••••"
                    className="w-full rounded-xl bg-slate-50 border border-slate-300 p-3 pl-10 pr-10 text-slate-900 placeholder-slate-400 focus:bg-white focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 focus:outline-none transition-all font-medium text-sm"
                  />
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* CASO 1: Selector de Área (SOLO PARA ROL TRABAJADOR) */}
          {esTrabajador && (
            <div className="rounded-xl bg-blue-50/60 p-4 border border-blue-100 space-y-3">
              <p className="text-xs font-bold uppercase tracking-wider text-blue-700 flex items-center gap-1.5">
                <Building2 className="h-4 w-4" /> Asignación de Área Laboral *
              </p>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Área / Departamento
                </label>
                <select
                  required
                  value={formData.departamento_id}
                  onChange={(e) => setFormData({ ...formData, departamento_id: e.target.value })}
                  className="w-full rounded-xl bg-white border border-slate-300 p-2.5 text-slate-900 text-sm focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 focus:outline-none"
                >
                  <option value="">-- Selecciona Área (Obligatorio) --</option>
                  {departamentos.map((dep) => (
                    <option key={dep.id} value={dep.id}>
                      {dep.nombre}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Cargo Específico (Opcional)
                </label>
                <input
                  type="text"
                  value={formData.cargo}
                  onChange={(e) => setFormData({ ...formData, cargo: e.target.value })}
                  placeholder="ej: Secretaria, Auxiliar de Mantenimiento"
                  className="w-full rounded-xl bg-white border border-slate-300 p-2.5 text-slate-900 text-sm placeholder-slate-400 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 focus:outline-none"
                />
              </div>
            </div>
          )}

          {/* CASO 2: Selector de Materia y Grado (SOLO PARA ROL PROFESOR) */}
          {esProfesor && (
            <div className="rounded-xl bg-emerald-50/60 p-4 border border-emerald-100 space-y-3">
              <p className="text-xs font-bold uppercase tracking-wider text-emerald-700 flex items-center gap-1.5">
                <BookOpen className="h-4 w-4" /> Asignación Académica Inicial
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    Materia Principal
                  </label>
                  <select
                    value={formData.materia_id}
                    onChange={(e) => setFormData({ ...formData, materia_id: e.target.value })}
                    className="w-full rounded-xl bg-white border border-slate-300 p-2.5 text-slate-900 text-sm focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20 focus:outline-none"
                  >
                    <option value="">-- Opcional / Por asignar --</option>
                    {materias.map((mat) => (
                      <option key={mat.id} value={mat.id}>
                        {mat.nombre} {mat.codigo ? `(${mat.codigo})` : ''}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    Grado Asignado
                  </label>
                  <select
                    value={formData.grado_id}
                    onChange={(e) => setFormData({ ...formData, grado_id: e.target.value })}
                    className="w-full rounded-xl bg-white border border-slate-300 p-2.5 text-slate-900 text-sm focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20 focus:outline-none"
                  >
                    <option value="">-- Opcional / Por asignar --</option>
                    {grados.map((gra) => (
                      <option key={gra.id} value={gra.id}>
                        {gra.nombre} {gra.niveles_educativos?.nombre ? `(${gra.niveles_educativos.nombre})` : ''}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* Botones de Acción */}
          <div className="mt-6 flex justify-end gap-3 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-bold text-white shadow-lg shadow-blue-600/30 hover:bg-blue-700 transition-all disabled:opacity-50"
            >
              <Save className="h-4 w-4" />
              {loading ? 'Guardando...' : 'Guardar Usuario'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}