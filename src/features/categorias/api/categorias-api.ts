import { apiClient } from '@/lib/api-client'
import type { Categoria, ColorCategoria, ModuloCategoria } from '../types'

export interface CrearCategoriaInput {
  condominio_id: number
  modulo: ModuloCategoria
  nombre: string
  color: ColorCategoria
}

export interface ActualizarCategoriaInput {
  id: number
  nombre?: string
  color?: ColorCategoria
  activo?: boolean
}

export const categoriasApi = {
  listar: async (condominioId: number, modulo?: ModuloCategoria): Promise<Categoria[]> => {
    const { data } = await apiClient.get<Categoria[]>('/categorias', {
      params: { condominio_id: condominioId, ...(modulo ? { modulo } : {}) },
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
