import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useActiveCondominio } from '@/hooks/use-active-condominio'
import { useAuthStore } from '@/store/auth-store'
import { apiClient } from '@/lib/api-client'

const navItems = [
  { to: '/conserje/visitas', label: 'Visitas' },
  { to: '/conserje/estacionamientos', label: 'Estacionamientos' },
  { to: '/conserje/novedades', label: 'Novedades' },
  { to: '/conserje/reservas', label: 'Reservas' },
  { to: '/conserje/turnos', label: 'Turnos' },
  { to: '/conserje/asistencias', label: 'Asistencias' },
  { to: '/conserje/ausencias', label: 'Ausencias' },
]

// Layout aparte y más simple para el panel de conserjería:
// pensado para uso rápido en tablet/celular en la portería.
export function ConserjeLayout() {
  useActiveCondominio()
  const navigate = useNavigate()
  const { usuario, logout } = useAuthStore()

  const handleLogout = async () => {
    try {
      await apiClient.post('/logout')
    } catch {
      // Continuar limpieza local incluso si el token ya expiró
    } finally {
      logout()
      navigate('/login', { replace: true })
    }
  }

  return (
    <div className="min-h-screen bg-ink-50 p-4">
      <header className="mb-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link to="/conserje" className="text-lg font-semibold text-ink-900">
            Portería
          </Link>

          <div className="flex items-center gap-3">
            {usuario && (
              <span className="text-sm text-ink-600">
                {usuario.name}{' '}
                <span className="rounded bg-white px-2 py-0.5 text-xs font-medium text-ink-700 shadow-sm">
                  {usuario.rol}
                </span>
              </span>
            )}
            <button
              type="button"
              onClick={handleLogout}
              className="rounded-md bg-white px-3 py-1.5 text-sm font-medium text-ink-700 shadow-sm hover:text-rose-700"
            >
              Cerrar sesión
            </button>
          </div>
        </div>

        <nav aria-label="Navegación de conserjería" className="mt-3 flex gap-2 overflow-x-auto text-sm">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `whitespace-nowrap rounded-md px-3 py-2 shadow-sm transition-colors ${
                  isActive
                    ? 'bg-sky-700 font-medium text-white'
                    : 'bg-white text-ink-600 hover:text-sky-700'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>
      </header>

      <Outlet />
    </div>
  )
}