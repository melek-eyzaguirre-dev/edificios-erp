import { useState, type FormEvent } from 'react'
import { Pencil, Plus, Tag, Trash2, Check, X } from 'lucide-react'
import { Modal } from '@/components/ui/modal'
import { Button } from '@/components/ui/button'
import { useCondominioStore } from '@/store/condominio-store'
import {
  useActualizarCategoria,
  useCategorias,
  useCrearCategoria,
  useEliminarCategoria,
} from '../hooks/use-categorias'
import {
  COLOR_OPTIONS,
  getCategoriaBadgeClass,
  type Categoria,
  type ColorCategoria,
  type ModuloCategoria,
} from '../types'

interface Props {
  open: boolean
  modulo: ModuloCategoria
  moduloLabel: string
  onClose: () => void
}

export function CategoriaManagerModal({ open, modulo, moduloLabel, onClose }: Props) {
  const condominioId = useCondominioStore((s) => s.condominioActivoId)
  const { data: categorias, isLoading } = useCategorias(modulo)
  const crear = useCrearCategoria()
  const actualizar = useActualizarCategoria()
  const eliminar = useEliminarCategoria()

  const [nombre, setNombre] = useState('')
  const [color, setColor] = useState<ColorCategoria>('amber')
  const [editingId, setEditingId] = useState<number | null>(null)
  const [editNombre, setEditNombre] = useState('')
  const [editColor, setEditColor] = useState<ColorCategoria>('amber')

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault()
    if (!condominioId || !nombre.trim()) return
    await crear.mutateAsync({
      condominio_id: condominioId,
      modulo,
      nombre: nombre.trim(),
      color,
    })
    setNombre('')
    setColor('amber')
  }

  const startEdit = (cat: Categoria) => {
    setEditingId(cat.id)
    setEditNombre(cat.nombre)
    setEditColor(cat.color)
  }

  const saveEdit = async () => {
    if (!editingId || !editNombre.trim()) return
    await actualizar.mutateAsync({ id: editingId, nombre: editNombre.trim(), color: editColor })
    setEditingId(null)
  }

  const handleDelete = async (cat: Categoria) => {
    if (!confirm(`¿Eliminar la categoría "${cat.nombre}"? Los registros existentes se mantendrán sin categoría.`)) {
      return
    }
    await eliminar.mutateAsync(cat.id)
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Categorías de ${moduloLabel}`}
      subtitle="Crea, edita o elimina etiquetas reutilizables para clasificar registros de este módulo."
    >
      <div className="space-y-6">
        <form onSubmit={handleCreate} className="space-y-3 rounded-xl border border-ink-200 bg-ink-50/70 p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-ink-500">Nueva categoría</p>
          <div className="flex flex-col gap-3 sm:flex-row">
            <input
              required
              maxLength={80}
              placeholder="Ej. Ascensores, Seguridad, Plomería..."
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              className="flex-1 rounded-lg border border-ink-200 bg-white px-3 py-2 text-sm outline-none focus:border-ink-600 focus:ring-2 focus:ring-ink-100"
            />
            <Button type="submit" disabled={crear.isPending || !nombre.trim()}>
              <Plus className="h-4 w-4" />
              <span>{crear.isPending ? 'Creando...' : 'Agregar'}</span>
            </Button>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <span className="text-xs text-ink-500">Color:</span>
            {COLOR_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setColor(opt.value)}
                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ring-1 transition-all ${
                  color === opt.value
                    ? `${opt.badge} ring-2 ring-offset-1`
                    : 'bg-white text-ink-600 ring-ink-200 hover:bg-ink-50'
                }`}
              >
                <span className={`h-2 w-2 rounded-full ${opt.dot}`} />
                {opt.label}
              </button>
            ))}
          </div>
        </form>

        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-ink-500">
            Categorías activas ({categorias?.length ?? 0})
          </p>

          {isLoading && <p className="text-sm text-ink-500">Cargando categorías...</p>}

          {!isLoading && !categorias?.length && (
            <div className="rounded-xl border border-dashed border-ink-200 py-8 text-center">
              <Tag className="mx-auto h-6 w-6 text-ink-300" />
              <p className="mt-2 text-sm text-ink-500">Aún no hay categorías creadas para este módulo.</p>
            </div>
          )}

          <div className="divide-y divide-ink-100 rounded-xl border border-ink-200 bg-white">
            {categorias?.map((cat) => (
              <div key={cat.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                {editingId === cat.id ? (
                  <div className="flex flex-1 flex-wrap items-center gap-2">
                    <input
                      value={editNombre}
                      onChange={(e) => setEditNombre(e.target.value)}
                      className="min-w-[160px] flex-1 rounded-md border border-ink-300 px-2.5 py-1 text-sm outline-none focus:border-ink-600"
                    />
                    <select
                      value={editColor}
                      onChange={(e) => setEditColor(e.target.value as ColorCategoria)}
                      className="rounded-md border border-ink-300 px-2 py-1 text-xs"
                    >
                      {COLOR_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={saveEdit}
                      disabled={actualizar.isPending}
                      className="rounded-md bg-emerald-600 p-1.5 text-white hover:bg-emerald-700"
                      title="Guardar"
                    >
                      <Check className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingId(null)}
                      className="rounded-md bg-ink-100 p-1.5 text-ink-600 hover:bg-ink-200"
                      title="Cancelar"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ) : (
                  <>
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ring-1 ${getCategoriaBadgeClass(cat.color)}`}
                    >
                      <Tag className="h-3 w-3" />
                      {cat.nombre}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => startEdit(cat)}
                        className="rounded-lg p-1.5 text-ink-400 hover:bg-ink-100 hover:text-ink-800"
                        title="Editar categoría"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(cat)}
                        disabled={eliminar.isPending}
                        className="rounded-lg p-1.5 text-ink-400 hover:bg-rose-50 hover:text-rose-600"
                        title="Eliminar categoría"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </Modal>
  )
}
