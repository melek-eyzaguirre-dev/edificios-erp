import { useMemo, useState, type FormEvent } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  CheckCircle2,
  Clock,
  KeyRound,
  Package,
  PackageCheck,
  Pencil,
  Plus,
  Search,
  Trash2,
  Truck,
} from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Modal } from '@/components/ui/modal'
import { SpeakButton } from '@/components/accessibility/accessibility-panel'
import { apiClient } from '@/lib/api-client'
import { useAuthStore } from '@/store/auth-store'
import { useCondominioStore } from '@/store/condominio-store'
import {
  useActualizarEncomienda,
  useCrearEncomienda,
  useEliminarEncomienda,
  useEncomiendas,
} from '../hooks/use-encomiendas'
import { COURIERS_PRESET, type Encomienda } from '../types'

interface UnidadOption {
  id: number
  numero: string
  torre?: string | null
}

export function EncomiendasList() {
  const condominioId = useCondominioStore((s) => s.condominioActivoId)
  const rol = useAuthStore((s) => s.usuario?.rol)
  const puedeGestionar = rol !== 'residente'

  const { data: encomiendas, isLoading } = useEncomiendas()
  const crear = useCrearEncomienda()
  const actualizar = useActualizarEncomienda()
  const eliminar = useEliminarEncomienda()

  const { data: unidades } = useQuery({
    queryKey: ['unidades', condominioId],
    queryFn: async () =>
      (await apiClient.get<UnidadOption[]>('/unidades', { params: { condominio_id: condominioId } })).data,
    enabled: puedeGestionar && !!condominioId,
  })

  const [busqueda, setBusqueda] = useState('')
  const [filtroEstado, setFiltroEstado] = useState<string>('todos')

  // Modal Crear/Editar
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Encomienda | null>(null)
  const [unidadId, setUnidadId] = useState('')
  const [destinatario, setDestinatario] = useState('')
  const [courier, setCourier] = useState('Mercado Libre')
  const [descripcion, setDescripcion] = useState('')
  const [observaciones, setObservaciones] = useState('')

  // Modal Entregar
  const [entregarTarget, setEntregarTarget] = useState<Encomienda | null>(null)
  const [entregadaA, setEntregadaA] = useState('')

  const openCreate = () => {
    setEditing(null)
    setUnidadId('')
    setDestinatario('')
    setCourier('Mercado Libre')
    setDescripcion('')
    setObservaciones('')
    setFormOpen(true)
  }

  const openEdit = (enc: Encomienda) => {
    setEditing(enc)
    setUnidadId(enc.unidad_id ? String(enc.unidad_id) : '')
    setDestinatario(enc.destinatario)
    setCourier(enc.courier)
    setDescripcion(enc.descripcion ?? '')
    setObservaciones(enc.observaciones ?? '')
    setFormOpen(true)
  }

  const openEntregar = (enc: Encomienda) => {
    setEntregarTarget(enc)
    setEntregadaA(enc.destinatario)
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!condominioId) return

    if (editing) {
      await actualizar.mutateAsync({
        id: editing.id,
        unidad_id: unidadId ? Number(unidadId) : null,
        destinatario: destinatario.trim(),
        courier,
        descripcion: descripcion.trim(),
        observaciones: observaciones.trim(),
      })
    } else {
      await crear.mutateAsync({
        condominio_id: condominioId,
        unidad_id: unidadId ? Number(unidadId) : null,
        destinatario: destinatario.trim(),
        courier,
        descripcion: descripcion.trim(),
        observaciones: observaciones.trim(),
      })
    }
    setFormOpen(false)
  }

  const handleConfirmEntrega = async (e: FormEvent) => {
    e.preventDefault()
    if (!entregarTarget) return
    await actualizar.mutateAsync({
      id: entregarTarget.id,
      estado: 'entregada',
      entregada_a: entregadaA.trim() || entregarTarget.destinatario,
    })
    setEntregarTarget(null)
  }

  const handleDelete = async (enc: Encomienda) => {
    if (!confirm(`¿Eliminar la encomienda de "${enc.destinatario}" (${enc.courier})?`)) return
    await eliminar.mutateAsync(enc.id)
  }

  const filtradas = useMemo(() => {
    const q = busqueda.trim().toLowerCase()
    return (encomiendas ?? []).filter((e) => {
      if (filtroEstado !== 'todos' && e.estado !== filtroEstado) return false
      if (
        q &&
        !e.destinatario.toLowerCase().includes(q) &&
        !e.courier.toLowerCase().includes(q) &&
        !e.codigo_retiro.toLowerCase().includes(q) &&
        !(e.unidad?.numero.toLowerCase().includes(q) ?? false)
      ) {
        return false
      }
      return true
    })
  }, [encomiendas, busqueda, filtroEstado])

  const counts = useMemo(() => {
    const list = encomiendas ?? []
    return {
      total: list.length,
      recibidas: list.filter((e) => e.estado === 'recibida').length,
      entregadas: list.filter((e) => e.estado === 'entregada').length,
    }
  }, [encomiendas])

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-amber-600">
            {puedeGestionar ? 'Portería y Paquetería' : 'Mis Paquetes'}
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-ink-900">
            {puedeGestionar ? 'Control de encomiendas' : 'Mis encomiendas en conserjería'}
          </h1>
          <p className="mt-0.5 text-sm text-ink-500">
            {puedeGestionar
              ? 'Registra paquetes recibidos, genera código de retiro y controla entregas con trazabilidad.'
              : 'Consulta tus paquetes recibidos en portería y muestra tu código de retiro al conserje.'}
          </p>
        </div>

        {puedeGestionar && (
          <Button onClick={openCreate}>
            <Plus className="h-4 w-4" />
            <span>Registrar encomienda</span>
          </Button>
        )}
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-ink-500">Total registradas</span>
            <Package className="h-4 w-4 text-ink-400" />
          </div>
          <p className="mt-1.5 text-2xl font-bold tabular-nums text-ink-900">{counts.total}</p>
        </Card>
        <Card className="border-l-4 border-l-amber-500 p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-ink-500">En conserjería (por retirar)</span>
            <Clock className="h-4 w-4 text-amber-600" />
          </div>
          <p className="mt-1.5 text-2xl font-bold tabular-nums text-amber-600">{counts.recibidas}</p>
        </Card>
        <Card className="border-l-4 border-l-emerald-500 p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-ink-500">Entregadas</span>
            <PackageCheck className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-1.5 text-2xl font-bold tabular-nums text-emerald-600">{counts.entregadas}</p>
        </Card>
      </div>

      {/* Filtros */}
      <Card className="p-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="relative sm:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
            <input
              type="search"
              placeholder="Buscar por destinatario, depto, courier o código..."
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              className="w-full rounded-lg border border-ink-200 py-2 pl-9 pr-3 text-sm outline-none focus:border-ink-600"
            />
          </div>
          <select
            aria-label="Filtrar estado"
            value={filtroEstado}
            onChange={(e) => setFiltroEstado(e.target.value)}
            className="rounded-lg border border-ink-200 px-3 py-2 text-sm text-ink-700 outline-none focus:border-ink-600"
          >
            <option value="todos">Todos los estados</option>
            <option value="recibida">En conserjería (por retirar)</option>
            <option value="entregada">Entregadas</option>
          </select>
        </div>
      </Card>

      {/* Listado */}
      {isLoading && (
        <div className="space-y-3">
          {[1, 2].map((i) => (
            <div key={i} className="h-24 animate-pulse rounded-xl border border-ink-200 bg-white" />
          ))}
        </div>
      )}

      {!isLoading && filtradas.length === 0 && (
        <Card className="border-dashed py-12 text-center">
          <Package className="mx-auto h-10 w-10 text-ink-300" />
          <h3 className="mt-3 text-base font-semibold text-ink-800">No hay encomiendas para mostrar</h3>
          <p className="mt-1 text-sm text-ink-500">
            {puedeGestionar
              ? 'Cuando llegue un paquete a portería, regístralo aquí para avisar al residente.'
              : 'Por el momento no tienes paquetes pendientes en conserjería.'}
          </p>
        </Card>
      )}

      <div className="space-y-3">
        {filtradas.map((enc) => {
          const isPending = enc.estado === 'recibida'
          const unidadLabel = enc.unidad
            ? `Depto ${enc.unidad.numero}${enc.unidad.torre ? ` · Torre ${enc.unidad.torre}` : ''}`
            : 'Sin unidad asignada'
          const speechText = `Encomienda de ${enc.courier} para ${enc.destinatario}, ${unidadLabel}. Estado: ${isPending ? `lista para retiro en conserjería con código ${enc.codigo_retiro}` : `entregada a ${enc.entregada_a}`}.`

          return (
            <Card key={enc.id} className="p-5">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-ink-900 px-2.5 py-0.5 text-xs font-semibold text-white">
                      <Truck className="h-3 w-3 text-amber-500" />
                      {enc.courier}
                    </span>
                    <span className="text-base font-semibold text-ink-900">{enc.destinatario}</span>
                    <span className="rounded-md bg-ink-100 px-2 py-0.5 text-xs font-medium text-ink-700">
                      {unidadLabel}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ${
                        isPending
                          ? 'bg-amber-500/15 text-amber-600 ring-amber-500/30'
                          : 'bg-emerald-50 text-emerald-700 ring-emerald-200'
                      }`}
                    >
                      {isPending ? <Clock className="h-3 w-3" /> : <CheckCircle2 className="h-3 w-3" />}
                      {isPending ? 'En conserjería' : 'Entregada'}
                    </span>
                  </div>

                  {enc.descripcion && <p className="text-sm text-ink-600">{enc.descripcion}</p>}

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-1 text-xs text-ink-400">
                    <span className="inline-flex items-center gap-1 font-semibold text-ink-700">
                      <KeyRound className="h-3.5 w-3.5 text-amber-600" />
                      Código retiro: <code className="rounded bg-ink-100 px-1.5 py-0.5 font-mono">{enc.codigo_retiro}</code>
                    </span>
                    <span>Recibida: {new Date(enc.created_at).toLocaleString()}</span>
                    {enc.entregada_at && (
                      <span className="text-emerald-700">
                        Entregada a {enc.entregada_a} ({new Date(enc.entregada_at).toLocaleString()})
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2 self-end sm:self-center">
                  <SpeakButton text={speechText} label="Escuchar" />

                  {puedeGestionar && isPending && (
                    <Button size="sm" onClick={() => openEntregar(enc)}>
                      <PackageCheck className="h-4 w-4" />
                      <span>Entregar</span>
                    </Button>
                  )}

                  {puedeGestionar && (
                    <>
                      <button
                        type="button"
                        onClick={() => openEdit(enc)}
                        title="Editar encomienda"
                        className="rounded-lg border border-ink-200 p-2 text-ink-500 hover:bg-ink-50 hover:text-ink-900"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(enc)}
                        title="Eliminar encomienda"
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

      {/* Modal Crear / Editar */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? 'Editar encomienda' : 'Registrar encomienda recibida'}
        subtitle="Se genera automáticamente un código de retiro de 4 dígitos para el residente."
      >
        <form className="space-y-4" onSubmit={handleSubmit}>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-ink-600">
                Unidad / Departamento
              </label>
              <select
                value={unidadId}
                onChange={(e) => setUnidadId(e.target.value)}
                className="w-full rounded-lg border border-ink-200 px-3 py-2 text-sm outline-none focus:border-ink-600"
              >
                <option value="">Seleccionar departamento...</option>
                {unidades?.map((u) => (
                  <option key={u.id} value={String(u.id)}>
                    Depto {u.numero} {u.torre ? `· Torre ${u.torre}` : ''}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-ink-600">
                Courier / Empresa *
              </label>
              <select
                value={courier}
                onChange={(e) => setCourier(e.target.value)}
                className="w-full rounded-lg border border-ink-200 px-3 py-2 text-sm outline-none focus:border-ink-600"
              >
                {COURIERS_PRESET.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-ink-600">
              Nombre destinatario *
            </label>
            <input
              required
              placeholder="Ej. María González"
              value={destinatario}
              onChange={(e) => setDestinatario(e.target.value)}
              className="w-full rounded-lg border border-ink-200 px-3 py-2 text-sm outline-none focus:border-ink-600"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-ink-600">
              Descripción del paquete
            </label>
            <input
              placeholder="Ej. Caja mediana frágil, bolsa sellada..."
              value={descripcion}
              onChange={(e) => setDescripcion(e.target.value)}
              className="w-full rounded-lg border border-ink-200 px-3 py-2 text-sm outline-none focus:border-ink-600"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-ink-600">
              Observaciones
            </label>
            <textarea
              rows={2}
              value={observaciones}
              onChange={(e) => setObservaciones(e.target.value)}
              className="w-full rounded-lg border border-ink-200 px-3 py-2 text-sm outline-none focus:border-ink-600"
            />
          </div>

          <div className="flex justify-end gap-2 border-t border-ink-100 pt-4">
            <Button type="button" variant="secondary" onClick={() => setFormOpen(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={crear.isPending || actualizar.isPending}>
              {editing ? 'Guardar cambios' : 'Registrar en portería'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal Confirmar Entrega */}
      <Modal
        open={!!entregarTarget}
        onClose={() => setEntregarTarget(null)}
        title="Confirmar entrega de encomienda"
        subtitle={
          entregarTarget
            ? `${entregarTarget.courier} · Código de retiro: ${entregarTarget.codigo_retiro}`
            : undefined
        }
        maxWidthClass="max-w-md"
      >
        <form className="space-y-4" onSubmit={handleConfirmEntrega}>
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-ink-600">
              ¿Quién retira el paquete? *
            </label>
            <input
              required
              value={entregadaA}
              onChange={(e) => setEntregadaA(e.target.value)}
              placeholder="Nombre de quien recibe"
              className="w-full rounded-lg border border-ink-200 px-3 py-2 text-sm outline-none focus:border-ink-600"
            />
          </div>
          <div className="flex justify-end gap-2 border-t border-ink-100 pt-4">
            <Button type="button" variant="secondary" onClick={() => setEntregarTarget(null)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={actualizar.isPending}>
              <PackageCheck className="h-4 w-4" />
              <span>Confirmar entrega</span>
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
