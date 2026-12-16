import { useEffect } from 'react'
import { useQuery } from '@tanstack/react-query'
import { apiClient } from '@/lib/api-client'
import { useCondominioStore } from '@/store/condominio-store'
import { useAuthStore } from '@/store/auth-store'

export interface Condominio {
  id: number
  nombre: string
  direccion?: string
  comuna?: string | null
  ciudad?: string | null
  logo_path?: string | null
  logo_full_url?: string | null
  mensaje_bienvenida?: string | null
  mensaje_bienvenida_residente?: string | null
}

const ADMIN_ROLES = new Set(['super_admin', 'admin_administradora', 'admin_condominio'])

export function useActiveCondominio() {
  const token = useAuthStore((state) => state.token)
  const rol = useAuthStore((state) => state.usuario?.rol)
  const activeId = useCondominioStore((state) => state.condominioActivoId)
  const setActive = useCondominioStore((state) => state.setCondominioActivo)

  const esAdmin = !!rol && ADMIN_ROLES.has(rol)

  const query = useQuery({
    queryKey: ['condominios', esAdmin ? 'all' : 'mine'],
    queryFn: async (): Promise<Condominio[]> => {
      if (esAdmin) {
        return (await apiClient.get<Condominio[]>('/condominios')).data
      }
      const single = (await apiClient.get<Condominio>('/mi-condominio')).data
      return single ? [single] : []
    },
    enabled: !!token,
    staleTime: 60_000,
  })

  useEffect(() => {
    if (!activeId && query.data?.[0]) {
      setActive(query.data[0].id)
    }
  }, [activeId, query.data, setActive])

  const condominioActual =
    query.data?.find((c) => c.id === activeId) ?? query.data?.[0] ?? null

  return {
    ...query,
    condominioActual,
  }
}
