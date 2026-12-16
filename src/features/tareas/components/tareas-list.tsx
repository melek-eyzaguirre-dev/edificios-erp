import { useMemo, useState, type FormEvent } from 'react'
import {
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  MapPin,
  Pencil,
  Play,
  Plus,
  Trash2,
  User,
} from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Modal } from '@/components/ui/modal'
import { SpeakButton } from '@/components/accessibility/accessibility-panel'
import { useAuthStore } from '@/store/auth-store'
import { useCondominioStore } from '@/store/condominio-store'
import {
  useActualizarTarea,
  useCrearTarea,
  useEliminarTarea,
  useTareas,
} from '../hooks/use-tareas'
import {
  ROL_TAREA_LABELS,
  type PrioridadTarea,
  type RolObjetivoTarea,
  type Tarea,
} from '../types'

const PRIORIDAD_BADGE: Record<PrioridadTarea, { label: string; className: string }> = {
  baja: { label: 'Baja', className: 'bg-ink-100 text-ink-700 ring-ink-200' },
  media: { label: 'Media', className: 'bg-amber-500/15 text-amber-600 ring-amber-500/30' },
  alta: { label: 'Alta', className: 'bg-rose-50 text-rose-700 ring-rose-200' },
}

export function TareasList() {
  const condominioId = useCondominioStore((s) => s.condominioActivoId)
  const rol = useAuthStore((s) => s.usuario?.rol)
  const puedeAsignar =
    rol === 'super_admin' ||
    rol === 'admin_administradora' ||
    rol === 'admin_condominio' ||
    rol === 'conserje'

  const { data: tareas, isLoading } = useTareas()
  const crear = useCrearTarea()
  const actualizar = useActualizarTarea()
  const eliminar = useEliminarTarea()

  const [filtroEstado, setFiltroEstado] = useState<string>('todos')
  const [filtroRol, setFiltroRol] = useState<string>('todos')

  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Tarea | null>(null)
  const [titulo, setTitulo] = useState('')
  const [descripcion, setDescripcion] = useState('')
  const [zona, setZona] = useState('')
  const [rolObjetivo, setRolObjetivo] = useState<RolObjetivoTarea>('personal_aseo')
  const [prioridad, setPrioridad] = useState<PrioridadTarea>('media')
  const [fechaLimite, setFechaLimite] = useState('')

  const openCreate = () => {
    setEditing(null)
    setTitulo('')
    setDescripcion('')
    setZona('')
    setRolObjetivo('personal_aseo')
    setPrioridad('media')
    setFechaLimite(new Date().toISOString().slice(0, 10))
    setFormOpen(true)
  }

  const openEdit = (tarea: Tarea) => {
    setEditing(tarea)
    setTitulo(tarea.titulo)
    setDescripcion(tarea.descripcion ?? '')
    setZona(tarea.zona ?? '')
    setRolObjetivo(tarea.rol_objetivo)
    setPrioridad(tarea.prioridad)
    setFechaLimite(tarea.fecha_limite ?? '')
    setFormOpen(true)
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!condominioId) return

    if (editing) {
      await actualizar.mutateAsync({
        id: editing.id,
        titulo: titulo.trim(),
        descripcion: descripcion.trim(),
        zona: zona.trim(),
        rol_objetivo: rolObjetivo,
        prioridad,
        fecha_limite: fechaLimite || null,
      })
    } else {
      await crear.mutateAsync({
        condominio_id: condominioId,
        titulo: titulo.trim(),
        descripcion: descripcion.trim(),
        zona: zona.trim(),
        rol_objetivo: rolObjetivo,
        prioridad,
        fecha_limite: fechaLimite || null,
      })
    }
    setFormOpen(false)
  }

  const handleDelete = async (tarea: Tarea) => {
    if (!confirm(`¿Eliminar la tarea "${tarea.titulo}"?`)) return
    await eliminar.mutateAsync(tarea.id)
  }

  const stats = useMemo(() => {
    const list = tareas ?? []
    const total = list.length
    const completadas = list.filter((t) => t.estado === 'completada').length
    const enCurso = list.filter((t) => t.estado === 'en_curso').length
    const pendientes = list.filter((t) => t.estado === 'pendiente').length
    const porcentaje = total > 0 ? Math.round((completadas / total) * 100) : 0
    return { total, completadas, enCurso, pendientes, porcentaje }
  }, [tareas])

  const filtradas = useMemo(() => {
    return (tareas ?? []).filter((t) => {
      if (filtroEstado !== 'todos' && t.estado !== filtroEstado) return false
      if (filtroRol !== 'todos' && t.rol_objetivo !== filtroRol) return false
      return true
    })
  }, [tareas, filtroEstado, filtroRol])

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-amber-600">
            {puedeAsignar ? 'Gestión Operativa del Equipo' : 'Mi Jornada de Trabajo'}
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-ink-900">
            {puedeAsignar ? 'Tareas asignadas' : 'Mis tareas asignadas'}
          </h1>
          <p className="mt-0.5 text-sm text-ink-500">
            {puedeAsignar
              ? 'Asigna labores de aseo, mantención y conserjería y supervisa el avance diario.'
              : 'Revisa tus tareas del turno y márcalas en curso o completadas con un toque.'}
          </p>
        </div>

        {puedeAsignar && (
          <Button onClick={openCreate}>
            <Plus className="h-4 w-4" />
            <span>Asignar tarea</span>
          </Button>
        )}
      </div>

      {/* Progreso + KPIs */}
      <Card className="p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-sm font-semibold text-ink-900">Cumplimiento del equipo</p>
            <p className="text-xs text-ink-500">
              {stats.completadas} de {stats.total} tareas completadas
            </p>
          </div>
          <span className="text-2xl font-bold tabular-nums text-emerald-600">{stats.porcentaje}%</span>
        </div>
        <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-ink-100">
          <div
            className="h-full rounded-full bg-emerald-500 transition-all duration-500"
            style={{ width: `${stats.porcentaje}%` }}
          />
        </div>
        <div className="mt-4 grid grid-cols-3 gap-3 border-t border-ink-100 pt-4 text-center">
          <div>
            <p className="text-xs text-ink-500">Pendientes</p>
            <p className="text-lg font-bold text-rose-600">{stats.pendientes}</p>
          </div>
          <div>
            <p className="text-xs text-ink-500">En curso</p>
            <p className="text-lg font-bold text-amber-600">{stats.enCurso}</p>
          </div>
          <div>
            <p className="text-xs text-ink-500">Completadas</p>
            <p className="text-lg font-bold text-emerald-600">{stats.completadas}</p>
          </div>
        </div>
      </Card>

      {/* Filtros */}
      <div className="flex flex-wrap items-center gap-3">
        <select
          aria-label="Filtrar por estado"
          value={filtroEstado}
          onChange={(e) => setFiltroEstado(e.target.value)}
          className="rounded-lg border border-ink-200 bg-white px-3 py-2 text-sm text-ink-700"
        >
          <option value="todos">Todos los estados</option>
          <option value="pendiente">Pendientes</option>
          <option value="en_curso">En curso</option>
          <option value="completada">Completadas</option>
        </select>

        {puedeAsignar && (
          <select
            aria-label="Filtrar por área"
            value={filtroRol}
            onChange={(e) => setFiltroRol(e.target.value)}
            className="rounded-lg border border-ink-200 bg-white px-3 py-2 text-sm text-ink-700"
          >
            <option value="todos">Todas las áreas</option>
            <option value="personal_aseo">Auxiliar de Aseo</option>
            <option value="mantencion">Mantención</option>
            <option value="conserje">Conserjería</option>
          </select>
        )}
      </div>

      {/* Lista */}
      {isLoading && (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-24 animate-pulse rounded-xl border border-ink-200 bg-white" />
          ))}
        </div>
      )}

      {!isLoading && filtradas.length === 0 && (
        <Card className="border-dashed py-12 text-center">
          <ClipboardCheck className="mx-auto h-10 w-10 text-ink-300" />
          <h3 className="mt-3 text-base font-semibold text-ink-800">No hay tareas pendientes en esta vista</h3>
          <p className="mt-1 text-sm text-ink-500">
            {puedeAsignar
              ? 'Crea la primera tarea para el equipo de aseo, mantención o conserjería.'
              : '¡Excelente! No tienes tareas pendientes asignadas en este momento.'}
          </p>
        </Card>
      )}

      <div className="space-y-3">
        {filtradas.map((tarea) => {
          const prio = PRIORIDAD_BADGE[tarea.prioridad] ?? PRIORIDAD_BADGE.media
          const isDone = tarea.estado === 'completada'
          const speechText = `Tarea ${tarea.titulo}. Área ${ROL_TAREA_LABELS[tarea.rol_objetivo]}. ${tarea.zona ? `Zona ${tarea.zona}.` : ''} ${tarea.descripcion ?? ''}`

          return (
            <Card
              key={tarea.id}
              className={`p-5 ${isDone ? 'border-emerald-200/80 bg-emerald-50/20' : ''}`}
            >
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2
                      className={`text-base font-semibold ${
                        isDone ? 'text-ink-500 line-through' : 'text-ink-900'
                      }`}
                    >
                      {tarea.titulo}
                    </h2>
                    <span className="rounded-full bg-sky-50 px-2.5 py-0.5 text-xs font-semibold text-sky-700 ring-1 ring-sky-200">
                      {ROL_TAREA_LABELS[tarea.rol_objetivo]}
                    </span>
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ${prio.className}`}>
                      Prioridad {prio.label}
                    </span>
                  </div>

                  {tarea.descripcion && <p className="text-sm text-ink-600">{tarea.descripcion}</p>}

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-400">
                    {tarea.zona && (
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5 text-amber-600" />
                        {tarea.zona}
                      </span>
                    )}
                    {tarea.asignadoA && (
                      <span className="inline-flex items-center gap-1">
                        <User className="h-3.5 w-3.5" />
                        {tarea.asignadoA.name}
                      </span>
                    )}
                    {tarea.fecha_limite && (
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5" />
                        Meta: {tarea.fecha_limite}
                      </span>
                    )}
                    {tarea.completada_at && (
                      <span className="inline-flex items-center gap-1 font-medium text-emerald-700">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Completada {new Date(tarea.completada_at).toLocaleString()}
                      </span>
                    )}
                  </div>
                </div>

                {/* Controles rápidos accesibles */}
                <div className="flex shrink-0 flex-wrap items-center gap-2 self-end sm:self-start">
                  <SpeakButton text={speechText} label="Escuchar" />

                  {tarea.estado === 'pendiente' && (
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => actualizar.mutate({ id: tarea.id, estado: 'en_curso' })}
                    >
                      <Play className="h-3.5 w-3.5 text-amber-600" />
                      <span>Iniciar</span>
                    </Button>
                  )}

                  {!isDone ? (
                    <Button
                      size="sm"
                      onClick={() => actualizar.mutate({ id: tarea.id, estado: 'completada' })}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>Completar</span>
                    </Button>
                  ) : (
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => actualizar.mutate({ id: tarea.id, estado: 'pendiente' })}
                    >
                      <Clock className="h-3.5 w-3.5" />
                      <span>Reabrir</span>
                    </Button>
                  )}

                  {puedeAsignar && (
                    <>
                      <button
                        type="button"
                        onClick={() => openEdit(tarea)}
                        title="Editar tarea"
                        className="rounded-lg border border-ink-200 p-2 text-ink-500 hover:bg-ink-50 hover:text-ink-900"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(tarea)}
                        title="Eliminar tarea"
                        className="rounded-lg border border-ink-200 p-2 text-ink-500 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            </Card>
          )
        })}
      </div>

      {/* Modal Crear / Editar Tarea */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? 'Editar tarea' : 'Asignar nueva tarea'}
        subtitle="El trabajador verá esta tarea apenas inicie sesión en su panel."
      >
        <form className="space-y-4" onSubmit={handleSubmit}>
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-ink-600">
              Título de la tarea *
            </label>
            <input
              required
              placeholder="Ej. Limpieza vidrios acceso principal"
              value={titulo}
              onChange={(e) => setTitulo(e.target.value)}
              className="w-full rounded-lg border border-ink-200 px-3 py-2 text-sm outline-none focus:border-ink-600"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-ink-600">
              Instrucciones / Detalle
            </label>
            <textarea
              rows={3}
              placeholder="Indica los pasos, insumos o detalles importantes..."
              value={descripcion}
              onChange={(e) => setDescripcion(e.target.value)}
              className="w-full rounded-lg border border-ink-200 px-3 py-2 text-sm outline-none focus:border-ink-600"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-ink-600">
                Área / Rol responsable
              </label>
              <select
                value={rolObjetivo}
                onChange={(e) => setRolObjetivo(e.target.value as RolObjetivoTarea)}
                className="w-full rounded-lg border border-ink-200 px-3 py-2 text-sm outline-none focus:border-ink-600"
              >
                <option value="personal_aseo">Auxiliar de Aseo</option>
                <option value="mantencion">Mantención</option>
                <option value="conserje">Conserjería</option>
                <option value="todos">Todo el equipo</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-ink-600">
                Zona / Ubicación
              </label>
              <input
                placeholder="Ej. Torre A · Piso 1, Subterráneo -1"
                value={zona}
                onChange={(e) => setZona(e.target.value)}
                className="w-full rounded-lg border border-ink-200 px-3 py-2 text-sm outline-none focus:border-ink-600"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-ink-600">
                Prioridad
              </label>
              <select
                value={prioridad}
                onChange={(e) => setPrioridad(e.target.value as PrioridadTarea)}
                className="w-full rounded-lg border border-ink-200 px-3 py-2 text-sm outline-none focus:border-ink-600"
              >
                <option value="baja">Baja</option>
                <option value="media">Media</option>
                <option value="alta">Alta</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-ink-600">
                Fecha meta
              </label>
              <input
                type="date"
                value={fechaLimite}
                onChange={(e) => setFechaLimite(e.target.value)}
                className="w-full rounded-lg border border-ink-200 px-3 py-2 text-sm outline-none focus:border-ink-600"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 border-t border-ink-100 pt-4">
            <Button type="button" variant="secondary" onClick={() => setFormOpen(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={crear.isPending || actualizar.isPending}>
              {editing ? 'Guardar cambios' : 'Asignar tarea'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
