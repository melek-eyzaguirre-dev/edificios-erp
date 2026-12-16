import { apiClient } from '@/lib/api-client'
import type { CrearTareaInput, EditarTareaInput, Tarea } from '../types'

const normalizeTarea = (raw: Tarea & Record<string, unknown>): Tarea => {
  const asignadoObj = raw.asignado_a && typeof raw.asignado_a === 'object'
    ? (raw.asignado_a as Tarea['asignadoA'])
    : (raw.asignadoA as Tarea['asignadoA']) ?? null

  return {
    ...raw,
    asignado_a: typeof raw.asignado_a === 'number' ? raw.asignado_a : asignadoObj?.id ?? null,
    asignadoA: asignadoObj,
  }
}

export const tareasApi = {
  listar: async (condominioId: number): Promise<Tarea[]> => {
    const { data } = await apiClient.get<Array<Tarea & Record<string, unknown>>>('/tareas', {
      params: { condominio_id: condominioId },
    })
    return data.map(normalizeTarea)
  },

  crear: async (input: CrearTareaInput): Promise<Tarea> => {
    const { data } = await apiClient.post<Tarea & Record<string, unknown>>('/tareas', input)
    return normalizeTarea(data)
  },

  actualizar: async ({ id, ...payload }: EditarTareaInput): Promise<Tarea> => {
    const { data } = await apiClient.patch<Tarea & Record<string, unknown>>(`/tareas/${id}`, payload)
    return normalizeTarea(data)
  },

  eliminar: async (id: number): Promise<void> => {
    await apiClient.delete(`/tareas/${id}`)
  },
}
