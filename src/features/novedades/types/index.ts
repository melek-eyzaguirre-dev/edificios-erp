import type { ColorCategoria } from '@/features/categorias/types'

export type Prioridad = 'baja' | 'media' | 'alta' | 'critica'
export type EstadoNovedad = 'abierta' | 'en_proceso' | 'resuelta'

export interface Novedad {
  id: number
  titulo: string
  descripcion: string
  prioridad: Prioridad
  estado: EstadoNovedad
  categoriaId?: number | null
  subcategoriaId?: number | null
  categoria?: { id: number; nombre: string; color: ColorCategoria } | null
  subcategoria?: { id: number; nombre: string; color: ColorCategoria; parent_id?: number | null } | null
  registradoPor?: { id: number; name: string }
  createdAt: string
  evidenciaPath?: string | null
  turno?: { id: number; tipo: string; inicio: string; fin: string; usuario?: { name: string } }
}

export interface NuevaNovedadInput {
  condominioId: number
  titulo: string
  descripcion: string
  prioridad: Prioridad
  categoriaId?: number | null
  subcategoriaId?: number | null
  evidencia?: File
  turnoId?: number
  fechaHora?: string
}

export interface EditarNovedadInput {
  id: number
  titulo?: string
  descripcion?: string
  prioridad?: Prioridad
  estado?: EstadoNovedad
  categoriaId?: number | null
  subcategoriaId?: number | null
}
