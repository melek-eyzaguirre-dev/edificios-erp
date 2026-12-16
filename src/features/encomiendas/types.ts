export type EstadoEncomienda = 'recibida' | 'entregada'

export interface Encomienda {
  id: number
  condominio_id: number
  unidad_id: number | null
  destinatario: string
  courier: string
  descripcion: string | null
  codigo_retiro: string
  estado: EstadoEncomienda
  entregada_a: string | null
  entregada_at: string | null
  observaciones: string | null
  created_at: string
  unidad?: { id: number; numero: string; torre?: string | null } | null
  recibido_por?: { id: number; name: string } | number
}

export interface CrearEncomiendaInput {
  condominio_id: number
  unidad_id?: number | null
  destinatario: string
  courier: string
  descripcion?: string
  observaciones?: string
}

export interface EditarEncomiendaInput {
  id: number
  unidad_id?: number | null
  destinatario?: string
  courier?: string
  descripcion?: string
  estado?: EstadoEncomienda
  entregada_a?: string | null
  observaciones?: string
}

export const COURIERS_PRESET = [
  'Mercado Libre',
  'Chilexpress',
  'Bluexpress',
  'Starken',
  'Correos de Chile',
  'Amazon / Internacional',
  'Otro',
]
