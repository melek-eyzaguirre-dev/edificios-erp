import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuthStore } from '@/store/auth-store'
import { apiClient } from '@/lib/api-client'

const navItems = [
  { to: '/residente', label: 'Mi Resumen', end: true },
  { to: '/residente/visitas', label: 'Mis Visitas' },
  { to: '/residente/reservas', label: 'Mis Reservas' },
]

export function ResidenteLayout() {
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
          <Link to="/residente" className="text-lg font-semibold text-ink-900">
            Portal Residente
          </Link>

          <div className="flex items-center gap-3">
            {usuario && <span className="text-sm text-ink-600">{usuario.name}</span>}
            <button
              type="button"
              onClick={handleLogout}
              className="rounded-md bg-white px-3 py-1.5 text-sm font-medium text-ink-700 shadow-sm hover:text-rose-700"
            >
              Cerrar sesión
            </button>
          </div>
        </div>

        <nav aria-label="Navegación de residente" className="mt-3 flex gap-2 overflow-x-auto text-sm">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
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