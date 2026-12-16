export type RolObjetivoTarea = 'personal_aseo' | 'conserje' | 'mantencion' | 'todos'
export type PrioridadTarea = 'baja' | 'media' | 'alta'
export type EstadoTarea = 'pendiente' | 'en_curso' | 'completada'

export interface Tarea {
  id: number
  condominio_id: number
  asignado_a: number | null
  rol_objetivo: RolObjetivoTarea
  titulo: string
  descripcion: string | null
  zona: string | null
  prioridad: PrioridadTarea
  estado: EstadoTarea
  fecha_limite: string | null
  completada_at: string | null
  observacion_cierre: string | null
  created_at: string
  asignado_a_user?: { id: number; name: string; rol: string } | null
  asignadoA?: { id: number; name: string; rol: string } | null
  creado_por?: { id: number; name: string } | number
}

export interface CrearTareaInput {
  condominio_id: number
  asignado_a?: number | null
  rol_objetivo: RolObjetivoTarea
  titulo: string
  descripcion?: string
  zona?: string
  prioridad: PrioridadTarea
  fecha_limite?: string | null
}

export interface EditarTareaInput {
  id: number
  asignado_a?: number | null
  rol_objetivo?: RolObjetivoTarea
  titulo?: string
  descripcion?: string
  zona?: string
  prioridad?: PrioridadTarea
  estado?: EstadoTarea
  fecha_limite?: string | null
  observacion_cierre?: string | null
}

export const ROL_TAREA_LABELS: Record<RolObjetivoTarea, string> = {
  personal_aseo: 'Auxiliar de Aseo',
  mantencion: 'Mantención',
  conserje: 'Conserjería',
  todos: 'Todo el equipo',
}
