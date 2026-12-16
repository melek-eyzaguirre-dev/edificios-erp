import { apiClient } from '@/lib/api-client'
import type { EditarNovedadInput, EstadoNovedad, NuevaNovedadInput, Novedad } from '../types'

interface PaginatedResponse {
  data: Array<Novedad & Record<string, unknown>>
}

const mapNovedad = (item: Novedad & Record<string, unknown>): Novedad => {
  const regPorRaw = item.registrado_por ?? item.registradoPor
  const registradoPor =
    regPorRaw && typeof regPorRaw === 'object'
      ? (regPorRaw as Novedad['registradoPor'])
      : undefined

  return {
    ...item,
    createdAt: String(item.created_at ?? item.createdAt ?? ''),
    evidenciaPath: (item.evidencia_path ?? item.evidenciaPath ?? null) as string | null,
    categoriaId: (item.categoria_id ?? item.categoriaId ?? null) as number | null,
    subcategoriaId: (item.subcategoria_id ?? item.subcategoriaId ?? null) as number | null,
    categoria: (item.categoria ?? null) as Novedad['categoria'],
    subcategoria: (item.subcategoria ?? null) as Novedad['subcategoria'],
    registradoPor,
    turno: item.turno as Novedad['turno'],
  }
}

export const novedadesApi = {
  listar: async (condominioId: number): Promise<Novedad[]> => {
    const { data } = await apiClient.get<PaginatedResponse>('/novedades', {
      params: { condominio_id: condominioId },
    })
    return data.data.map(mapNovedad)
  },

  crear: async (input: NuevaNovedadInput): Promise<Novedad> => {
    const form = new FormData()
    form.append('condominio_id', String(input.condominioId))
    form.append('titulo', input.titulo)
    form.append('descripcion', input.descripcion)
    form.append('prioridad', input.prioridad)
    if (input.categoriaId) form.append('categoria_id', String(input.categoriaId))
    if (input.subcategoriaId) form.append('subcategoria_id', String(input.subcategoriaId))
    if (input.turnoId) form.append('turno_id', String(input.turnoId))
    if (input.fechaHora) form.append('fecha_hora', input.fechaHora)
    if (input.evidencia) form.append('evidencia', input.evidencia)
    const { data } = await apiClient.post<Novedad & Record<string, unknown>>('/novedades', form)
    return mapNovedad(data)
  },

  actualizar: async ({ id, categoriaId, subcategoriaId, ...rest }: EditarNovedadInput): Promise<Novedad> => {
    const payload: Record<string, unknown> = { ...rest }
    if (categoriaId !== undefined) payload.categoria_id = categoriaId
    if (subcategoriaId !== undefined) payload.subcategoria_id = subcategoriaId
    const { data } = await apiClient.patch<Novedad & Record<string, unknown>>(`/novedades/${id}`, payload)
    return mapNovedad(data)
  },

  actualizarEstado: async (id: number, estado: EstadoNovedad): Promise<Novedad> => {
    const { data } = await apiClient.patch<Novedad & Record<string, unknown>>(`/novedades/${id}`, { estado })
    return mapNovedad(data)
  },

  eliminar: async (id: number): Promise<void> => {
    await apiClient.delete(`/novedades/${id}`)
  },
}
