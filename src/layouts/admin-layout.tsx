import { useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import {
  BarChart3,
  Building2,
  CalendarCheck2,
  Car,
  ClipboardCheck,
  ClipboardList,
  Clock,
  DollarSign,
  FileWarning,
  LogOut,
  Menu,
  Package,
  PackageCheck,
  SlidersHorizontal,
  Truck,
  UserCheck,
  UserCog,
  Users,
  X,
  type LucideIcon,
} from 'lucide-react'
import { toast } from 'sonner'
import { AccessibilityButton } from '@/components/accessibility/accessibility-panel'
import { CondominioBrandingModal } from '@/features/condominio/components/condominio-branding-modal'
import { useAuthStore } from '@/store/auth-store'
import { useCondominioStore } from '@/store/condominio-store'
import { cn } from '@/lib/utils'
import { authApi } from '@/api/auth-api'
import { useActiveCondominio } from '@/hooks/use-active-condominio'

interface NavItem {
  to: string
  label: string
  icon: LucideIcon
  end?: boolean
  supervisionOnly?: boolean
}

interface NavGroup {
  title: string
  items: NavItem[]
}

const NAV_GROUPS: NavGroup[] = [
  {
    title: 'Resumen',
    items: [{ to: '/admin', label: 'Estadísticas', icon: BarChart3, end: true }],
  },
  {
    title: 'Operación Diaria',
    items: [
      { to: '/admin/novedades', label: 'Novedades', icon: FileWarning },
      { to: '/admin/encomiendas', label: 'Encomiendas', icon: PackageCheck },
      { to: '/admin/visitas', label: 'Visitas', icon: UserCheck },
      { to: '/admin/reservas', label: 'Reservas', icon: CalendarCheck2 },
      { to: '/admin/estacionamientos', label: 'Estacionamientos', icon: Car },
    ],
  },
  {
    title: 'Comunidad y Finanzas',
    items: [
      { to: '/admin/gastos-comunes', label: 'Gastos comunes', icon: DollarSign },
      { to: '/admin/residentes', label: 'Residentes', icon: Users },
      { to: '/admin/proveedores', label: 'Proveedores', icon: Truck },
      { to: '/admin/inventario', label: 'Inventario', icon: Package },
    ],
  },
  {
    title: 'Equipo y Turnos',
    items: [
      { to: '/admin/tareas', label: 'Tareas asignadas', icon: ClipboardCheck },
      { to: '/admin/turnos', label: 'Turnos', icon: Clock, supervisionOnly: true },
      { to: '/admin/personal', label: 'Personal', icon: UserCog },
      { to: '/admin/asistencias', label: 'Asistencias', icon: ClipboardList },
      { to: '/admin/ausencias', label: 'Ausencias', icon: CalendarCheck2 },
    ],
  },
]

const ROLE_LABELS: Record<string, string> = {
  super_admin: 'Super Admin',
  admin_administradora: 'Administradora',
  admin_condominio: 'Administrador',
  conserje: 'Conserje',
  residente: 'Residente',
  personal_aseo: 'Personal Aseo',
}

export function AdminLayout() {
  const { data: condominios, condominioActual } = useActiveCondominio()
  const condominioActivoId = useCondominioStore((s) => s.condominioActivoId)
  const setCondominioActivo = useCondominioStore((s) => s.setCondominioActivo)
  const usuario = useAuthStore((s) => s.usuario)
  const logout = useAuthStore((s) => s.logout)
  const navigate = useNavigate()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [brandingOpen, setBrandingOpen] = useState(false)

  const esSupervision =
    usuario?.rol === 'super_admin' ||
    usuario?.rol === 'admin_administradora' ||
    usuario?.rol === 'admin_condominio'

  const initials = (usuario?.name ?? 'AD')
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

  const handleLogout = async () => {
    try {
      await authApi.logout()
    } finally {
      logout()
      toast.info('Sesión cerrada correctamente.')
      navigate('/login', { replace: true })
    }
  }

  const sidebarContent = (
    <div className="flex h-full flex-col bg-ink-950 text-ink-200">
      <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-amber-500/20 text-amber-500 ring-1 ring-amber-500/30">
            {condominioActual?.logo_full_url ? (
              <img
                src={condominioActual.logo_full_url}
                alt={condominioActual.nombre}
                className="h-full w-full bg-white object-contain p-0.5"
              />
            ) : (
              <Building2 className="h-5 w-5" />
            )}
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold tracking-tight text-white">Smart Communities</p>
            <p className="truncate text-[11px] text-ink-400">
              {condominioActual?.nombre ?? 'ERP de Edificios'}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          aria-label="Cerrar menú"
          className="rounded-lg p-1.5 text-ink-400 hover:bg-white/10 hover:text-white lg:hidden"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
        {NAV_GROUPS.map((group) => {
          const visibleItems = group.items.filter((item) => !item.supervisionOnly || esSupervision)
          if (!visibleItems.length) return null

          return (
            <div key={group.title}>
              <p className="mb-1.5 px-3 text-[11px] font-semibold uppercase tracking-wider text-ink-400">
                {group.title}
              </p>
              <div className="space-y-0.5">
                {visibleItems.map((item) => {
                  const Icon = item.icon
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      end={item.end}
                      onClick={() => setMobileOpen(false)}
                      className={({ isActive }) =>
                        cn(
                          'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                          isActive
                            ? 'bg-amber-500/15 text-white ring-1 ring-amber-500/30'
                            : 'text-ink-300 hover:bg-white/5 hover:text-white',
                        )
                      }
                    >
                      {({ isActive }) => (
                        <>
                          <Icon className={cn('h-4 w-4 shrink-0', isActive ? 'text-amber-500' : 'text-ink-400')} />
                          <span>{item.label}</span>
                        </>
                      )}
                    </NavLink>
                  )
                })}
              </div>
            </div>
          )
        })}
      </nav>

      <div className="border-t border-white/10 p-3">
        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-ink-300 transition-colors hover:bg-red-500/15 hover:text-red-300"
        >
          <LogOut className="h-4 w-4" />
          <span>Cerrar sesión</span>
        </button>
      </div>
    </div>
  )

  return (
    <div className="flex min-h-screen bg-ink-50">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 lg:block">{sidebarContent}</aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-ink-950/60 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-50 w-72 max-w-[85vw] shadow-2xl">{sidebarContent}</aside>
        </div>
      )}

      {/* Main content area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-ink-200/80 bg-white/90 px-4 backdrop-blur-md sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Abrir menú"
              className="rounded-lg border border-ink-200 p-2 text-ink-600 hover:bg-ink-50 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>

            <div className="flex min-w-0 items-center gap-2 rounded-lg border border-ink-200/80 bg-ink-50 px-3 py-1.5">
              <Building2 className="h-4 w-4 shrink-0 text-amber-600" />
              {condominios && condominios.length > 1 ? (
                <select
                  aria-label="Condominio activo"
                  value={condominioActivoId ?? ''}
                  onChange={(e) => setCondominioActivo(Number(e.target.value))}
                  className="bg-transparent text-xs font-semibold text-ink-800 outline-none sm:text-sm"
                >
                  {condominios.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.nombre}
                    </option>
                  ))}
                </select>
              ) : (
                <span className="truncate text-xs font-semibold text-ink-800 sm:text-sm">
                  {condominioActual?.nombre ?? 'Cargando condominio...'}
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            {esSupervision && condominioActual && (
              <button
                type="button"
                onClick={() => setBrandingOpen(true)}
                title="Logo y mensajes del edificio"
                className="inline-flex items-center gap-1.5 rounded-lg border border-ink-200 bg-white px-2.5 py-1.5 text-xs font-medium text-ink-700 transition-colors hover:border-amber-500/50 hover:bg-amber-500/10"
              >
                <SlidersHorizontal className="h-4 w-4 text-amber-600" />
                <span className="hidden lg:inline">Edificio</span>
              </button>
            )}

            <AccessibilityButton />

            <div className="hidden text-right sm:block">
              <p className="text-sm font-semibold leading-tight text-ink-900">{usuario?.name}</p>
              <p className="text-xs text-ink-500">
                {ROLE_LABELS[usuario?.rol ?? ''] ?? usuario?.rol}
              </p>
            </div>
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-ink-900 text-xs font-semibold text-white ring-2 ring-amber-500/30">
              {initials}
            </div>
            <button
              type="button"
              onClick={handleLogout}
              title="Cerrar sesión"
              className="hidden items-center gap-1.5 rounded-lg border border-ink-200 px-3 py-1.5 text-xs font-medium text-ink-600 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-700 sm:inline-flex"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Salir</span>
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>

      <CondominioBrandingModal
        open={brandingOpen}
        condominio={condominioActual}
        onClose={() => setBrandingOpen(false)}
      />
    </div>
  )
}
