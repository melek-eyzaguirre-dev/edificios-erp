import { apiClient } from '@/lib/api-client'
import type { Categoria, ColorCategoria, ModuloCategoria } from '../types'

export interface CrearCategoriaInput {
  condominio_id: number
  modulo: ModuloCategoria
  parent_id?: number | null
  nombre: string
  color?: ColorCategoria
}

export interface ActualizarCategoriaInput {
  id: number
  parent_id?: number | null
  nombre?: string
  color?: ColorCategoria
  activo?: boolean
}

export const categoriasApi = {
  listar: async (condominioId: number, modulo?: ModuloCategoria): Promise<Categoria[]> => {
    const { data } = await apiClient.get<Categoria[]>('/categorias', {
      params: { condominio_id: condominioId, ...(modulo ? { modulo } : {}), solo_raices: 1 },
    })
    return data
  },

  crear: async (input: CrearCategoriaInput): Promise<Categoria> => {
    const { data } = await apiClient.post<Categoria>('/categorias', input)
    return data
  },

  actualizar: async ({ id, ...payload }: ActualizarCategoriaInput): Promise<Categoria> => {
    const { data } = await apiClient.patch<Categoria>(`/categorias/${id}`, payload)
    return data
  },

  eliminar: async (id: number): Promise<void> => {
    await apiClient.delete(`/categorias/${id}`)
  },
}
