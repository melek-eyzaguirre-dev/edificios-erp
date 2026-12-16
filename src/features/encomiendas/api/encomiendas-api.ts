import { apiClient } from '@/lib/api-client'
import type { CrearEncomiendaInput, EditarEncomiendaInput, Encomienda } from '../types'

export const encomiendasApi = {
  listar: async (condominioId?: number | null): Promise<Encomienda[]> => {
    const { data } = await apiClient.get<Encomienda[]>('/encomiendas', {
      params: condominioId ? { condominio_id: condominioId } : undefined,
    })
    return data
  },

  crear: async (input: CrearEncomiendaInput): Promise<Encomienda> => {
    const { data } = await apiClient.post<Encomienda>('/encomiendas', input)
    return data
  },

  actualizar: async ({ id, ...payload }: EditarEncomiendaInput): Promise<Encomienda> => {
    const { data } = await apiClient.patch<Encomienda>(`/encomiendas/${id}`, payload)
    return data
  },

  eliminar: async (id: number): Promise<void> => {
    await apiClient.delete(`/encomiendas/${id}`)
  },
}
