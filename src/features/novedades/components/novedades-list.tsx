import { useMemo, useState, type FormEvent } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  AlertCircle,
  CheckCircle2,
  ChevronRight,
  Clock,
  FileWarning,
  Paperclip,
  Pencil,
  Plus,
  Search,
  Tag,
  Trash2,
  User,
} from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Modal } from '@/components/ui/modal'
import { SpeakButton } from '@/components/accessibility/accessibility-panel'
import { apiClient } from '@/lib/api-client'
import { useCondominioStore } from '@/store/condominio-store'
import { useCategorias } from '@/features/categorias/hooks/use-categorias'
import { getCategoriaBadgeClass } from '@/features/categorias/types'
import { CategoriaManagerModal } from '@/features/categorias/components/categoria-manager-modal'
import {
  useActualizarEstadoNovedad,
  useActualizarNovedad,
  useCrearNovedad,
  useEliminarNovedad,
  useNovedades,
} from '../hooks/use-novedades'
import type { EstadoNovedad, Novedad, Prioridad } from '../types'

const priorityStyle: Record<Prioridad, { label: string; className: string }> = {
  baja: { label: 'Baja', className: 'bg-ink-100 text-ink-700 ring-ink-200' },
  media: { label: 'Media', className: 'bg-amber-500/15 text-amber-600 ring-amber-500/30' },
  alta: { label: 'Alta', className: 'bg-orange-50 text-orange-700 ring-orange-200' },
  critica: { label: 'Crítica', className: 'bg-rose-50 text-rose-700 ring-rose-200' },
}

const estadoStyle: Record<EstadoNovedad, string> = {
  abierta: 'border-rose-200 bg-rose-50 text-rose-700',
  en_proceso: 'border-amber-500/40 bg-amber-500/10 text-amber-600',
  resuelta: 'border-emerald-200 bg-emerald-50 text-emerald-700',
}

export function NovedadesList() {
  const condominioId = useCondominioStore((state) => state.condominioActivoId)
  const { data: novedades, isLoading } = useNovedades()
  const { data: categorias } = useCategorias('novedades')
  const crear = useCrearNovedad()
  const actualizar = useActualizarNovedad()
  const actualizarEstado = useActualizarEstadoNovedad()
  const eliminar = useEliminarNovedad()

  const { data: turnos } = useQuery({
    queryKey: ['turnos', condominioId],
    queryFn: async () =>
      (
        await apiClient.get<
          Array<{ id: number; tipo: string; inicio: string; fin: string; usuario?: { name: string } }>
        >('/turnos', { params: { condominio_id: condominioId } })
      ).data,
    enabled: !!condominioId,
  })

  // Filtros
  const [busqueda, setBusqueda] = useState('')
  const [filtroEstado, setFiltroEstado] = useState<string>('todos')
  const [filtroCategoria, setFiltroCategoria] = useState<string>('todas')
  const [filtroPrioridad, setFiltroPrioridad] = useState<string>('todas')

  // Modales
  const [catModalOpen, setCatModalOpen] = useState(false)
  const [formModalOpen, setFormModalOpen] = useState(false)
  const [editing, setEditing] = useState<Novedad | null>(null)

  // Campos formulario (crear / editar)
  const [titulo, setTitulo] = useState('')
  const [descripcion, setDescripcion] = useState('')
  const [prioridad, setPrioridad] = useState<Prioridad>('media')
  const [categoriaId, setCategoriaId] = useState<string>('')
  const [subcategoriaId, setSubcategoriaId] = useState<string>('')
  const [turnoId, setTurnoId] = useState<string>('')
  const [fechaHora, setFechaHora] = useState<string>('')
  const [evidencia, setEvidencia] = useState<File | undefined>(undefined)

  const subcategoriasDisponibles = useMemo(() => {
    if (!categoriaId || !categorias) return []
    return categorias.find((c) => String(c.id) === categoriaId)?.subcategorias ?? []
  }, [categoriaId, categorias])

  const openCreateModal = () => {
    setEditing(null)
    setTitulo('')
    setDescripcion('')
    setPrioridad('media')
    setCategoriaId('')
    setSubcategoriaId('')
    setTurnoId('')
    setFechaHora('')
    setEvidencia(undefined)
    setFormModalOpen(true)
  }

  const openEditModal = (novedad: Novedad) => {
    setEditing(novedad)
    setTitulo(novedad.titulo)
    setDescripcion(novedad.descripcion)
    setPrioridad(novedad.prioridad)
    setCategoriaId(novedad.categoriaId ? String(novedad.categoriaId) : '')
    setSubcategoriaId(novedad.subcategoriaId ? String(novedad.subcategoriaId) : '')
    setTurnoId('')
    setFechaHora('')
    setEvidencia(undefined)
    setFormModalOpen(true)
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!condominioId) return

    if (editing) {
      await actualizar.mutateAsync({
        id: editing.id,
        titulo: titulo.trim(),
        descripcion: descripcion.trim(),
        prioridad,
        categoriaId: categoriaId ? Number(categoriaId) : null,
        subcategoriaId: subcategoriaId ? Number(subcategoriaId) : null,
      })
    } else {
      await crear.mutateAsync({
        condominioId,
        titulo: titulo.trim(),
        descripcion: descripcion.trim(),
        prioridad,
        categoriaId: categoriaId ? Number(categoriaId) : null,
        subcategoriaId: subcategoriaId ? Number(subcategoriaId) : null,
        turnoId: turnoId ? Number(turnoId) : undefined,
        fechaHora: fechaHora || undefined,
        evidencia,
      })
    }

    setFormModalOpen(false)
  }

  const handleDelete = async (novedad: Novedad) => {
    if (!confirm(`¿Seguro que deseas eliminar la novedad "${novedad.titulo}"? Esta acción no se puede deshacer.`)) {
      return
    }
    await eliminar.mutateAsync(novedad.id)
  }

  const novedadesFiltradas = useMemo(() => {
    const q = busqueda.trim().toLowerCase()
    return (novedades ?? []).filter((n) => {
      if (filtroEstado !== 'todos' && n.estado !== filtroEstado) return false
      if (filtroPrioridad !== 'todas' && n.prioridad !== filtroPrioridad) return false
      if (filtroCategoria !== 'todas') {
        if (filtroCategoria === 'sin_categoria' && n.categoriaId) return false
        if (filtroCategoria !== 'sin_categoria' && String(n.categoriaId) !== filtroCategoria) return false
      }
      if (
        q &&
        !n.titulo.toLowerCase().includes(q) &&
        !n.descripcion.toLowerCase().includes(q) &&
        !(n.subcategoria?.nombre.toLowerCase().includes(q) ?? false)
      ) {
        return false
      }
      return true
    })
  }, [novedades, busqueda, filtroEstado, filtroCategoria, filtroPrioridad])

  const counts = useMemo(() => {
    const list = novedades ?? []
    return {
      total: list.length,
      abiertas: list.filter((n) => n.estado === 'abierta').length,
      enProceso: list.filter((n) => n.estado === 'en_proceso').length,
      resueltas: list.filter((n) => n.estado === 'resuelta').length,
    }
  }, [novedades])

  const isSaving = crear.isPending || actualizar.isPending

  return (
    <div className="space-y-6">
      {/* Cabecera */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-amber-600">Conserjería y Operaciones</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-ink-900">Libro de novedades</h1>
          <p className="mt-0.5 text-sm text-ink-500">
            Registra incidencias, clasifícalas por categoría y subcategoría, y haz seguimiento hasta su cierre.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" onClick={() => setCatModalOpen(true)}>
            <Tag className="h-4 w-4 text-amber-600" />
            <span>Categorías y subcategorías</span>
          </Button>
          <Button onClick={openCreateModal}>
            <Plus className="h-4 w-4" />
            <span>Registrar novedad</span>
          </Button>
        </div>
      </div>

      {/* Mini KPIs */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-ink-500">Total bitácora</span>
            <FileWarning className="h-4 w-4 text-ink-400" />
          </div>
          <p className="mt-1.5 text-2xl font-bold tabular-nums text-ink-900">{counts.total}</p>
        </Card>
        <Card className="border-l-4 border-l-rose-500 p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-ink-500">Abiertas</span>
            <AlertCircle className="h-4 w-4 text-rose-500" />
          </div>
          <p className="mt-1.5 text-2xl font-bold tabular-nums text-rose-600">{counts.abiertas}</p>
        </Card>
        <Card className="border-l-4 border-l-amber-500 p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-ink-500">En proceso</span>
            <Clock className="h-4 w-4 text-amber-600" />
          </div>
          <p className="mt-1.5 text-2xl font-bold tabular-nums text-amber-600">{counts.enProceso}</p>
        </Card>
        <Card className="border-l-4 border-l-emerald-500 p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-ink-500">Resueltas</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-1.5 text-2xl font-bold tabular-nums text-emerald-600">{counts.resueltas}</p>
        </Card>
      </div>

      {/* Barra de filtros */}
      <Card className="p-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
            <input
              type="search"
              placeholder="Buscar por título, detalle o subcategoría..."
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              className="w-full rounded-lg border border-ink-200 py-2 pl-9 pr-3 text-sm outline-none focus:border-ink-600 focus:ring-2 focus:ring-ink-100"
            />
          </div>

          <select
            aria-label="Filtrar por categoría"
            value={filtroCategoria}
            onChange={(e) => setFiltroCategoria(e.target.value)}
            className="rounded-lg border border-ink-200 px-3 py-2 text-sm text-ink-700 outline-none focus:border-ink-600"
          >
            <option value="todas">Todas las categorías</option>
            {categorias?.map((cat) => (
              <option key={cat.id} value={String(cat.id)}>
                {cat.nombre}
              </option>
            ))}
            <option value="sin_categoria">Sin categoría</option>
          </select>

          <select
            aria-label="Filtrar por estado"
            value={filtroEstado}
            onChange={(e) => setFiltroEstado(e.target.value)}
            className="rounded-lg border border-ink-200 px-3 py-2 text-sm text-ink-700 outline-none focus:border-ink-600"
          >
            <option value="todos">Todos los estados</option>
            <option value="abierta">Abierta</option>
            <option value="en_proceso">En proceso</option>
            <option value="resuelta">Resuelta</option>
          </select>

          <select
            aria-label="Filtrar por prioridad"
            value={filtroPrioridad}
            onChange={(e) => setFiltroPrioridad(e.target.value)}
            className="rounded-lg border border-ink-200 px-3 py-2 text-sm text-ink-700 outline-none focus:border-ink-600"
          >
            <option value="todas">Todas las prioridades</option>
            <option value="critica">Crítica</option>
            <option value="alta">Alta</option>
            <option value="media">Media</option>
            <option value="baja">Baja</option>
          </select>
        </div>
      </Card>

      {/* Lista de novedades */}
      {isLoading && (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-28 animate-pulse rounded-xl border border-ink-200 bg-white" />
          ))}
        </div>
      )}

      {!isLoading && novedadesFiltradas.length === 0 && (
        <Card className="border-dashed py-12 text-center">
          <FileWarning className="mx-auto h-10 w-10 text-ink-300" />
          <h3 className="mt-3 text-base font-semibold text-ink-800">Sin novedades para mostrar</h3>
          <p className="mt-1 text-sm text-ink-500">
            {novedades?.length
              ? 'Prueba limpiando los filtros de búsqueda.'
              : 'Registra la primera incidencia en la bitácora del condominio.'}
          </p>
          {!novedades?.length && (
            <div className="mt-4">
              <Button onClick={openCreateModal}>
                <Plus className="h-4 w-4" />
                <span>Registrar primera novedad</span>
              </Button>
            </div>
          )}
        </Card>
      )}

      <div className="space-y-3">
        {novedadesFiltradas.map((novedad) => {
          const prio = priorityStyle[novedad.prioridad] ?? priorityStyle.media
          const speechSummary = `${novedad.titulo}. ${novedad.categoria ? `Categoría ${novedad.categoria.nombre}.` : ''} ${novedad.subcategoria ? `Subcategoría ${novedad.subcategoria.nombre}.` : ''} Prioridad ${prio.label}. ${novedad.descripcion}`

          return (
            <Card key={novedad.id} className="p-5">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-base font-semibold text-ink-900">{novedad.titulo}</h2>
                    <span
                      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ${prio.className}`}
                    >
                      Prioridad {prio.label}
                    </span>
                    {novedad.categoria && (
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ${getCategoriaBadgeClass(novedad.categoria.color)}`}
                      >
                        <Tag className="h-3 w-3" />
                        <span>{novedad.categoria.nombre}</span>
                        {novedad.subcategoria && (
                          <>
                            <ChevronRight className="h-3 w-3 opacity-70" />
                            <span>{novedad.subcategoria.nombre}</span>
                          </>
                        )}
                      </span>
                    )}
                  </div>

                  <p className="whitespace-pre-line text-sm leading-relaxed text-ink-600">
                    {novedad.descripcion}
                  </p>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-1 text-xs text-ink-400">
                    <span className="inline-flex items-center gap-1">
                      <User className="h-3.5 w-3.5" />
                      {novedad.registradoPor?.name ?? 'Equipo de operación'}
                    </span>
                    {novedad.createdAt && (
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5" />
                        {new Date(novedad.createdAt).toLocaleString()}
                      </span>
                    )}
                    {novedad.turno && <span>Turno {novedad.turno.tipo}</span>}
                    {novedad.evidenciaPath && (
                      <span className="inline-flex items-center gap-1 font-medium text-amber-600">
                        <Paperclip className="h-3.5 w-3.5" />
                        Evidencia adjunta
                      </span>
                    )}
                  </div>
                </div>

                {/* Acciones CRUD + Lectura por voz */}
                <div className="flex shrink-0 flex-wrap items-center gap-2 self-end sm:self-start">
                  <SpeakButton text={speechSummary} label="Escuchar" />

                  <select
                    aria-label="Cambiar estado"
                    value={novedad.estado}
                    onChange={(event) =>
                      actualizarEstado.mutate({
                        id: novedad.id,
                        estado: event.target.value as EstadoNovedad,
                      })
                    }
                    className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold outline-none transition-colors ${estadoStyle[novedad.estado]}`}
                  >
                    <option value="abierta">Abierta</option>
                    <option value="en_proceso">En proceso</option>
                    <option value="resuelta">Resuelta</option>
                  </select>

                  <button
                    type="button"
                    onClick={() => openEditModal(novedad)}
                    title="Editar novedad"
                    aria-label="Editar novedad"
                    className="rounded-lg border border-ink-200 p-2 text-ink-500 transition-colors hover:border-ink-300 hover:bg-ink-50 hover:text-ink-900"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDelete(novedad)}
                    disabled={eliminar.isPending}
                    title="Eliminar novedad"
                    aria-label="Eliminar novedad"
                    className="rounded-lg border border-ink-200 p-2 text-ink-500 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </Card>
          )
        })}
      </div>

      {/* Modal Crear / Editar Novedad */}
      <Modal
        open={formModalOpen}
        onClose={() => setFormModalOpen(false)}
        title={editing ? 'Editar novedad' : 'Registrar nueva novedad'}
        subtitle={
          editing
            ? 'Actualiza el detalle, la categoría, subcategoría o prioridad.'
            : 'Completa los datos para dejar trazabilidad en la bitácora del condominio.'
        }
      >
        <form className="space-y-4" onSubmit={handleSubmit}>
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-ink-600">
              Título *
            </label>
            <input
              required
              placeholder="Ej. Entrega de llaves torre A o Encomienda depto 202"
              value={titulo}
              onChange={(e) => setTitulo(e.target.value)}
              className="w-full rounded-lg border border-ink-200 px-3 py-2 text-sm outline-none focus:border-ink-600 focus:ring-2 focus:ring-ink-100"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-ink-600">
              Descripción *
            </label>
            <textarea
              required
              rows={4}
              placeholder="Describe lo ocurrido, acciones tomadas y pendientes para el siguiente turno..."
              value={descripcion}
              onChange={(e) => setDescripcion(e.target.value)}
              className="w-full rounded-lg border border-ink-200 px-3 py-2 text-sm outline-none focus:border-ink-600 focus:ring-2 focus:ring-ink-100"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <div className="mb-1 flex items-center justify-between">
                <label className="text-xs font-semibold uppercase tracking-wide text-ink-600">
                  Categoría
                </label>
                <button
                  type="button"
                  onClick={() => setCatModalOpen(true)}
                  className="text-xs font-medium text-amber-600 hover:underline"
                >
                  + Gestionar
                </button>
              </div>
              <select
                value={categoriaId}
                onChange={(e) => {
                  setCategoriaId(e.target.value)
                  setSubcategoriaId('')
                }}
                className="w-full rounded-lg border border-ink-200 px-3 py-2 text-sm outline-none focus:border-ink-600"
              >
                <option value="">Sin categoría</option>
                {categorias?.map((cat) => (
                  <option key={cat.id} value={String(cat.id)}>
                    {cat.nombre}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-ink-600">
                Subcategoría
              </label>
              <select
                value={subcategoriaId}
                disabled={!categoriaId || subcategoriasDisponibles.length === 0}
                onChange={(e) => setSubcategoriaId(e.target.value)}
                className="w-full rounded-lg border border-ink-200 px-3 py-2 text-sm outline-none focus:border-ink-600 disabled:bg-ink-50 disabled:text-ink-400"
              >
                <option value="">
                  {!categoriaId
                    ? 'Selecciona primero una categoría'
                    : subcategoriasDisponibles.length === 0
                      ? 'Sin subcategorías'
                      : 'Seleccionar subcategoría...'}
                </option>
                {subcategoriasDisponibles.map((sub) => (
                  <option key={sub.id} value={String(sub.id)}>
                    {sub.nombre}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-ink-600">
              Prioridad
            </label>
            <select
              value={prioridad}
              onChange={(e) => setPrioridad(e.target.value as Prioridad)}
              className="w-full rounded-lg border border-ink-200 px-3 py-2 text-sm outline-none focus:border-ink-600"
            >
              <option value="baja">Prioridad baja</option>
              <option value="media">Prioridad media</option>
              <option value="alta">Prioridad alta</option>
              <option value="critica">Prioridad crítica</option>
            </select>
          </div>

          {!editing && (
            <>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-ink-600">
                    Fecha y hora (opcional)
                  </label>
                  <input
                    type="datetime-local"
                    value={fechaHora}
                    onChange={(e) => setFechaHora(e.target.value)}
                    className="w-full rounded-lg border border-ink-200 px-3 py-2 text-sm outline-none focus:border-ink-600"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-ink-600">
                    Turno asociado (opcional)
                  </label>
                  <select
                    value={turnoId}
                    onChange={(e) => setTurnoId(e.target.value)}
                    className="w-full rounded-lg border border-ink-200 px-3 py-2 text-sm outline-none focus:border-ink-600"
                  >
                    <option value="">Sin turno asociado</option>
                    {turnos?.map((turno) => (
                      <option key={turno.id} value={turno.id}>
                        {turno.tipo} · {turno.usuario?.name ?? 'personal'}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-ink-600">
                  Evidencia (imagen o audio)
                </label>
                <input
                  type="file"
                  accept="image/*,audio/*"
                  onChange={(e) => setEvidencia(e.target.files?.[0])}
                  className="block w-full rounded-lg border border-ink-200 px-3 py-2 text-xs text-ink-600 file:mr-3 file:rounded-md file:border-0 file:bg-ink-100 file:px-3 file:py-1 file:text-xs file:font-semibold file:text-ink-700 hover:file:bg-ink-200"
                />
              </div>
            </>
          )}

          <div className="flex justify-end gap-2 border-t border-ink-100 pt-4">
            <Button type="button" variant="secondary" onClick={() => setFormModalOpen(false)}>
              Cancelar
            </Button>
            <Button disabled={isSaving} type="submit">
              {isSaving ? 'Guardando...' : editing ? 'Guardar cambios' : 'Guardar en bitácora'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal Gestor de Categorías y Subcategorías */}
      <CategoriaManagerModal
        open={catModalOpen}
        modulo="novedades"
        moduloLabel="Novedades"
        onClose={() => setCatModalOpen(false)}
      />
    </div>
  )
}
