import { 
  LayoutDashboard, 
  Users, 
  Clock, 
  GraduationCap, 
  BookOpen,
  Settings 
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
    roles: ['ADMIN', 'PROFESOR'],
  },
  {
    title: 'Asistencia',
    path: '/asistencia',
    icon: Clock,
    roles: ['ADMIN', 'PROFESOR', 'TRABAJADOR'],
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