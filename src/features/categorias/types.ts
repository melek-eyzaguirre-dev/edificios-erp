export type ModuloCategoria =
  | 'novedades'
  | 'proveedores'
  | 'inventario'
  | 'gastos_comunes'
  | 'visitas'
  | 'reservas'

export type ColorCategoria = 'ink' | 'amber' | 'sky' | 'emerald' | 'rose' | 'violet' | 'orange'

export interface Categoria {
  id: number
  condominio_id: number
  modulo: ModuloCategoria
  parent_id: number | null
  nombre: string
  color: ColorCategoria
  activo: boolean
  subcategorias?: Categoria[]
}

export const COLOR_OPTIONS: Array<{ value: ColorCategoria; label: string; dot: string; badge: string }> = [
  { value: 'amber', label: 'Ámbar', dot: 'bg-amber-500', badge: 'bg-amber-500/15 text-amber-600 ring-amber-500/30' },
  { value: 'sky', label: 'Azul', dot: 'bg-sky-500', badge: 'bg-sky-50 text-sky-700 ring-sky-200' },
  { value: 'emerald', label: 'Verde', dot: 'bg-emerald-500', badge: 'bg-emerald-50 text-emerald-700 ring-emerald-200' },
  { value: 'rose', label: 'Rojo', dot: 'bg-rose-500', badge: 'bg-rose-50 text-rose-700 ring-rose-200' },
  { value: 'violet', label: 'Violeta', dot: 'bg-violet-500', badge: 'bg-violet-50 text-violet-700 ring-violet-200' },
  { value: 'orange', label: 'Naranja', dot: 'bg-orange-500', badge: 'bg-orange-50 text-orange-700 ring-orange-200' },
  { value: 'ink', label: 'Pizarra', dot: 'bg-ink-600', badge: 'bg-ink-100 text-ink-700 ring-ink-200' },
]

export function getCategoriaBadgeClass(color?: string | null): string {
  const match = COLOR_OPTIONS.find((c) => c.value === color)
  return match?.badge ?? COLOR_OPTIONS[0].badge
}
