import { useState, useEffect } from 'react'
import { userService } from '../../services/userService'
import { useAuth } from '../../context/AuthContext'
import UserModal from '../../components/users/UserModal'
import {
  Users,
  UserPlus,
  Search,
  Filter,
  Edit2,
  Trash2,
  Shield,
  RefreshCw
} from 'lucide-react'

export default function UsersPage() {
  const { user: authUser, profile } = useAuth()
  const [users, setUsers] = useState([])
  const [roles, setRoles] = useState([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedRole, setSelectedRole] = useState('')
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [currentUser, setCurrentUser] = useState(null)

  const currentUserId = profile?.id || authUser?.id

  const fetchData = async () => {
    try {
      setLoading(true)
      const [usersData, rolesData] = await Promise.all([
        userService.getUsers(),
        userService.getRoles()
      ])
      setUsers(usersData || [])
      setRoles(rolesData || [])
    } catch (error) {
      console.error('Error al cargar información:', error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
  }, [])

  const handleOpenCreateModal = () => {
    setCurrentUser(null)
    setIsModalOpen(true)
  }

  const handleOpenEditModal = (user) => {
    setCurrentUser(user)
    setIsModalOpen(true)
  }

  const handleSaveUser = async (formData) => {
    if (currentUser) {
      await userService.updateUser(currentUser.id, formData)
    } else {
      await userService.createUser(formData)
    }
    fetchData()
  }

  const handleDeleteUser = async (id, isSelf) => {
    if (isSelf) return

    if (window.confirm('¿Está seguro de que desea eliminar este usuario?')) {
      try {
        await userService.deleteUser(id)
        fetchData()
      } catch (error) {
        console.error('Error al eliminar usuario:', error)
      }
    }
  }

  const filteredUsers = users.filter((user) => {
    const matchesSearch =
      user.nombre?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.apellido?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.dni?.includes(searchTerm) ||
      user.email?.toLowerCase().includes(searchTerm.toLowerCase())

    const matchesRole = selectedRole ? user.rol_id === Number(selectedRole) : true

    return matchesSearch && matchesRole
  })

  const getRoleBadgeColor = (roleName) => {
    switch (roleName?.toUpperCase()) {
      case 'ADMIN':
        return 'bg-purple-100 text-purple-800 border-purple-200'
      case 'PROFESOR':
        return 'bg-blue-100 text-blue-800 border-blue-200'
      case 'TRABAJADOR':
        return 'bg-amber-100 text-amber-800 border-amber-200'
      case 'PADRE':
        return 'bg-emerald-100 text-emerald-800 border-emerald-200'
      case 'KIOSKO':
        return 'bg-slate-100 text-slate-800 border-slate-200'
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200'
    }
  }

  return (
    <div className="space-y-6">
      {/* Encabezado */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Gestión de Usuarios</h1>
          <p className="text-sm text-slate-500 mt-1">
            Administra las cuentas y roles del personal, docentes y apoderados.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={fetchData}
            className="flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 shadow-sm transition-all"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            Actualizar
          </button>
          <button
            onClick={handleOpenCreateModal}
            className="flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-bold text-white shadow-lg shadow-blue-600/30 hover:bg-blue-700 transition-all"
          >
            <UserPlus className="h-4 w-4" />
            Nuevo Usuario
          </button>
        </div>
      </div>

      {/* Tarjetas de Resumen */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl bg-white p-5 shadow-sm border border-slate-200 flex items-center gap-4">
          <div className="rounded-xl bg-blue-50 p-3 text-blue-600 border border-blue-100">
            <Users className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Total Usuarios</p>
            <p className="text-2xl font-bold text-slate-900">{users.length}</p>
          </div>
        </div>

        <div className="rounded-2xl bg-white p-5 shadow-sm border border-slate-200 flex items-center gap-4">
          <div className="rounded-xl bg-purple-50 p-3 text-purple-600 border border-purple-100">
            <Shield className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Roles Configurados</p>
            <p className="text-2xl font-bold text-slate-900">{roles.length}</p>
          </div>
        </div>

        <div className="rounded-2xl bg-white p-5 shadow-sm border border-slate-200 flex items-center gap-4">
          <div className="rounded-xl bg-emerald-50 p-3 text-emerald-600 border border-emerald-100">
            <Users className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Filtrados</p>
            <p className="text-2xl font-bold text-slate-900">{filteredUsers.length}</p>
          </div>
        </div>
      </div>

      {/* Barra de Búsqueda y Filtros */}
      <div className="flex flex-col gap-3 sm:flex-row bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Buscar por Nombre, Apellido, DNI o Correo..."
            className="w-full rounded-xl bg-slate-50 border border-slate-300 p-2.5 pl-10 text-sm text-slate-900 placeholder-slate-400 focus:bg-white focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 focus:outline-none transition-all font-medium"
          />
        </div>

        <div className="relative sm:w-60">
          <Filter className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <select
            value={selectedRole}
            onChange={(e) => setSelectedRole(e.target.value)}
            className="w-full rounded-xl bg-slate-50 border border-slate-300 p-2.5 pl-10 text-sm text-slate-900 focus:bg-white focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 focus:outline-none transition-all font-medium appearance-none"
          >
            <option value="">Todos los Roles</option>
            {roles.map((rol) => (
              <option key={rol.id} value={rol.id}>
                {rol.nombre}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Tabla de Usuarios */}
      <div className="rounded-2xl bg-white border border-slate-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-slate-500 font-medium">
            Cargando lista de usuarios...
          </div>
        ) : filteredUsers.length === 0 ? (
          <div className="p-12 text-center text-slate-500 font-medium">
            No se encontraron usuarios registrados con los criterios seleccionados.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase tracking-wider text-xs">
                  <th className="p-4">Usuario</th>
                  <th className="p-4">DNI</th>
                  <th className="p-4">Correo</th>
                  <th className="p-4">Rol</th>
                  <th className="p-4 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredUsers.map((user) => {
                  const isSelf = user.id === currentUserId

                  return (
                    <tr key={user.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="p-4 font-semibold text-slate-900">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-full bg-slate-800 text-white flex items-center justify-center font-bold text-xs shadow-sm">
                            {user.nombre?.[0]}
                            {user.apellido?.[0]}
                          </div>
                          <div>
                            <p className="font-bold text-slate-900">
                              {user.nombre} {user.apellido}
                              {isSelf && (
                                <span className="ml-2 text-[10px] font-bold uppercase tracking-wide bg-blue-100 text-blue-700 px-2 py-0.5 rounded-md">
                                  Tú
                                </span>
                              )}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="p-4 font-medium text-slate-600">{user.dni}</td>
                      <td className="p-4 text-slate-600">{user.email}</td>
                      <td className="p-4">
                        <span className={`inline-block px-3 py-1 rounded-full text-xs font-bold border ${getRoleBadgeColor(user.roles?.nombre)}`}>
                          {user.roles?.nombre || 'Sin Rol'}
                        </span>
                      </td>
                      <td className="p-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => handleOpenEditModal(user)}
                            className="p-2 rounded-lg text-slate-600 hover:bg-slate-100 hover:text-blue-600 transition-colors"
                            title="Editar"
                          >
                            <Edit2 className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => handleDeleteUser(user.id, isSelf)}
                            disabled={isSelf}
                            className={`p-2 rounded-lg transition-colors ${
                              isSelf
                                ? 'text-slate-300 cursor-not-allowed opacity-40'
                                : 'text-slate-600 hover:bg-red-50 hover:text-red-600'
                            }`}
                            title={isSelf ? 'No puedes eliminar tu propia cuenta' : 'Eliminar'}
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal Formulario */}
      <UserModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSave={handleSaveUser}
        currentUser={currentUser}
        roles={roles}
        isSelf={currentUser?.id === currentUserId}
      />
    </div>
  )
}