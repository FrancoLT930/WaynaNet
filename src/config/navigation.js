import { 
  LayoutDashboard, 
  Users, 
  Clock, 
  GraduationCap, 
  UserCheck,
  BookOpen,
  Settings,
  Calendar
} from 'lucide-react'

export const navigationConfig = [
  {
    title: 'Dashboard',
    path: '/dashboard',
    icon: LayoutDashboard,
    roles: ['ADMIN', 'PROFESOR', 'TRABAJADOR', 'PADRE'],
  },
  {
    title: 'Gestión de Usuarios',
    path: '/usuarios',
    icon: Users,
    roles: ['ADMIN'],
  },
  {
    title: 'Estudiantes',
    path: '/estudiantes',
    icon: GraduationCap,
    roles: ['ADMIN'],
  },
  {
    title: 'Asistencia',
    path: '/asistencia',
    icon: Clock,
    roles: ['ADMIN', 'PROFESOR', 'TRABAJADOR', 'PADRE'],
  },
  {
    title: 'Carga Académica',
    path: '/carga-academica',
    icon: UserCheck,
    roles: ['ADMIN'],
  },
  {
    title: 'Horarios',
    path: '/horarios',
    icon: Calendar,
    roles: ['ADMIN'],
  },
  {
    title: 'Mi Horario',
    path: '/mi-horario',
    icon: Calendar,
    roles: ['PROFESOR', 'PADRE'],
  },
  {
    title: 'Calificaciones',
    path: '/notas',
    icon: BookOpen,
    roles: ['ADMIN', 'PROFESOR', 'PADRE'],
  },
  {
    title: 'Configuración',
    path: '/configuracion',
    icon: Settings,
    roles: ['ADMIN'],
  },
]