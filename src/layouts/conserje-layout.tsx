import { useState } from 'react'
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { Building2, LogOut, Megaphone, X } from 'lucide-react'
import { toast } from 'sonner'
import { AccessibilityButton, SpeakButton } from '@/components/accessibility/accessibility-panel'
import { useActiveCondominio } from '@/hooks/use-active-condominio'
import { useAuthStore } from '@/store/auth-store'
import { apiClient } from '@/lib/api-client'

const conserjeNavItems = [
  { to: '/conserje/encomiendas', label: 'Encomiendas' },
  { to: '/conserje/visitas', label: 'Visitas' },
  { to: '/conserje/novedades', label: 'Novedades' },
  { to: '/conserje/tareas', label: 'Tareas' },
  { to: '/conserje/estacionamientos', label: 'Estacionamientos' },
  { to: '/conserje/reservas', label: 'Reservas' },
  { to: '/conserje/turnos', label: 'Turnos' },
  { to: '/conserje/asistencias', label: 'Asistencias' },
  { to: '/conserje/ausencias', label: 'Ausencias' },
]

const personalNavItems = [
  { to: '/personal/tareas', label: 'Mis Tareas' },
  { to: '/personal/asistencias', label: 'Asistencias' },
  { to: '/personal/ausencias', label: 'Ausencias' },
]

export function ConserjeLayout() {
  const { condominioActual } = useActiveCondominio()
  const navigate = useNavigate()
  const { usuario, logout } = useAuthStore()
  const [bannerDismissed, setBannerDismissed] = useState(false)
  const navItems = usuario?.rol === 'personal_aseo' ? personalNavItems : conserjeNavItems

  const handleLogout = async () => {
    try {
      await apiClient.post('/logout')
    } catch {
      // Continuar limpieza local incluso si el token ya expiró
    } finally {
      logout()
      toast.info('Sesión cerrada correctamente.')
      navigate('/login', { replace: true })
    }
  }

  return (
    <div className="min-h-screen bg-ink-50">
      <header className="sticky top-0 z-30 border-b border-ink-200 bg-white/95 px-4 py-3 shadow-sm backdrop-blur-md">
        <div className="mx-auto max-w-7xl">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link to="/conserje" className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-ink-900 text-amber-500">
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
              <div>
                <span className="block text-sm font-bold text-ink-900">
                  {condominioActual?.nombre ?? 'Portería · Smart Communities'}
                </span>
                <span className="block text-[11px] text-ink-500">Panel Operativo de Turno</span>
              </div>
            </Link>

            <div className="flex items-center gap-2 sm:gap-3">
              <AccessibilityButton />
              {usuario && (
                <span className="hidden text-sm text-ink-600 sm:inline">
                  {usuario.name}{' '}
                  <span className="rounded-md bg-ink-100 px-2 py-0.5 text-xs font-semibold text-ink-700">
                    {usuario.rol}
                  </span>
                </span>
              )}
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 rounded-lg border border-ink-200 bg-white px-3 py-1.5 text-xs font-medium text-ink-700 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Salir</span>
              </button>
            </div>
          </div>

          <nav aria-label="Navegación de conserjería" className="mt-3 flex gap-2 overflow-x-auto pb-1 text-sm">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                    isActive
                      ? 'bg-ink-900 text-white shadow-sm'
                      : 'border border-ink-200 bg-white text-ink-600 hover:bg-ink-50 hover:text-ink-900'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-5 p-4 sm:p-6">
        {!bannerDismissed && condominioActual?.mensaje_bienvenida && (
          <div className="flex items-start justify-between gap-4 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4">
            <div className="flex items-start gap-3">
              <Megaphone className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-amber-600">
                  Mensaje de Administración · {condominioActual.nombre}
                </p>
                <p className="mt-1 text-sm text-ink-800">{condominioActual.mensaje_bienvenida}</p>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              <SpeakButton text={condominioActual.mensaje_bienvenida} label="Escuchar" />
              <button
                type="button"
                onClick={() => setBannerDismissed(true)}
                aria-label="Ocultar mensaje"
                className="rounded-lg p-1 text-ink-400 hover:bg-white/60 hover:text-ink-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        <Outlet />
      </main>
    </div>
  )
}
