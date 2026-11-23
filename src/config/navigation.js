import { 
  LayoutDashboard, 
  Users, 
  Clock, 
  GraduationCap, 
  UserCheck,
  BookOpen,
  Settings,
  Calendar,
  FileText,
  CreditCard
} from 'lucide-react'

export const navigationConfig = [
  {
    title: 'Dashboard',
    path: '/dashboard',
    icon: LayoutDashboard,
    roles: ['ADMIN', 'PROFESOR', 'TRABAJADOR', 'PADRE'],
  },
  {
    title: 'Asistencia',
    path: '/asistencia',
    icon: Clock,
    roles: ['ADMIN', 'PROFESOR', 'TRABAJADOR', 'PADRE'],
  },
  {
    title: 'Estudiantes',
    path: '/estudiantes',
    icon: GraduationCap,
    roles: ['ADMIN'],
  },
  {
    title: 'Gestión de Usuarios',
    path: '/usuarios',
    icon: Users,
    roles: ['ADMIN'],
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
    title: 'Pensiones',
    path: '/pensiones',
    icon: CreditCard,
    roles: ['ADMIN'],
  },
  {
    title: 'Mis Pensiones',
    path: '/mis-pensiones',
    icon: CreditCard,
    roles: ['PADRE'],
  },
  {
    title: 'Boletas de Pago',
    path: '/boletas',
    icon: FileText,
    roles: ['ADMIN'],
  },
  {
    title: 'Mis Boletas',
    path: '/mis-boletas',
    icon: FileText,
    roles: ['PROFESOR', 'TRABAJADOR'],
  },
  {
    title: 'Configuración',
    path: '/configuracion',
    icon: Settings,
    roles: ['ADMIN'],
  },
]