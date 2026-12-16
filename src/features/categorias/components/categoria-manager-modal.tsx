import { useState, type FormEvent } from 'react'
import { Check, CornerDownRight, Pencil, Plus, Tag, Trash2, X } from 'lucide-react'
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
  const [parentId, setParentId] = useState<string>('')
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
      parent_id: parentId ? Number(parentId) : null,
      nombre: nombre.trim(),
      color: parentId ? undefined : color,
    })
    setNombre('')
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
    const aviso = cat.subcategorias?.length
      ? `¿Eliminar "${cat.nombre}" y sus ${cat.subcategorias.length} subcategorías? Los registros existentes no se borrarán.`
      : `¿Eliminar "${cat.nombre}"? Los registros existentes se mantendrán sin esta etiqueta.`
    if (!confirm(aviso)) return
    await eliminar.mutateAsync(cat.id)
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Categorías y Subcategorías · ${moduloLabel}`}
      subtitle="Organiza categorías principales (ej. Administrativa, Copropietarios) y sus subcategorías."
      maxWidthClass="max-w-2xl"
    >
      <div className="space-y-6">
        <form onSubmit={handleCreate} className="space-y-3 rounded-xl border border-ink-200 bg-ink-50/70 p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-ink-500">
            {parentId ? 'Nueva subcategoría' : 'Nueva categoría principal'}
          </p>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-ink-600">Pertenece a (opcional)</label>
              <select
                value={parentId}
                onChange={(e) => setParentId(e.target.value)}
                className="w-full rounded-lg border border-ink-200 bg-white px-3 py-2 text-sm outline-none focus:border-ink-600"
              >
                <option value="">Categoría principal (raíz)</option>
                {categorias?.map((cat) => (
                  <option key={cat.id} value={String(cat.id)}>
                    Subcategoría de: {cat.nombre}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-ink-600">Nombre *</label>
              <div className="flex gap-2">
                <input
                  required
                  maxLength={80}
                  placeholder={parentId ? 'Ej. Entrega de llaves, Reclamos...' : 'Ej. Administrativa, Encomiendas...'}
                  value={nombre}
                  onChange={(e) => setNombre(e.target.value)}
                  className="min-w-0 flex-1 rounded-lg border border-ink-200 bg-white px-3 py-2 text-sm outline-none focus:border-ink-600"
                />
                <Button type="submit" disabled={crear.isPending || !nombre.trim()}>
                  <Plus className="h-4 w-4" />
                  <span>Agregar</span>
                </Button>
              </div>
            </div>
          </div>

          {!parentId && (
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
          )}
        </form>

        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-ink-500">
            Estructura actual ({categorias?.length ?? 0} categorías principales)
          </p>

          {isLoading && <p className="text-sm text-ink-500">Cargando categorías...</p>}

          {!isLoading && !categorias?.length && (
            <div className="rounded-xl border border-dashed border-ink-200 py-8 text-center">
              <Tag className="mx-auto h-6 w-6 text-ink-300" />
              <p className="mt-2 text-sm text-ink-500">Aún no hay categorías creadas para este módulo.</p>
            </div>
          )}

          <div className="space-y-2.5">
            {categorias?.map((cat) => (
              <div key={cat.id} className="overflow-hidden rounded-xl border border-ink-200 bg-white">
                <div className="flex flex-wrap items-center justify-between gap-2 bg-ink-50/50 px-4 py-3">
                  {editingId === cat.id ? (
                    <div className="flex flex-1 flex-wrap items-center gap-2">
                      <input
                        value={editNombre}
                        onChange={(e) => setEditNombre(e.target.value)}
                        className="min-w-[150px] flex-1 rounded-md border border-ink-300 px-2.5 py-1 text-sm"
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
                      <div className="flex items-center gap-2">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ring-1 ${getCategoriaBadgeClass(cat.color)}`}
                        >
                          <Tag className="h-3 w-3" />
                          {cat.nombre}
                        </span>
                        <span className="text-xs text-ink-400">
                          {cat.subcategorias?.length ?? 0} subcategorías
                        </span>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setParentId(String(cat.id))}
                          className="rounded-lg px-2 py-1 text-xs font-medium text-amber-600 hover:bg-amber-500/10"
                          title="Agregar subcategoría aquí"
                        >
                          + Subcategoría
                        </button>
                        <button
                          type="button"
                          onClick={() => startEdit(cat)}
                          className="rounded-lg p-1.5 text-ink-400 hover:bg-ink-100 hover:text-ink-800"
                          title="Editar"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(cat)}
                          disabled={eliminar.isPending}
                          className="rounded-lg p-1.5 text-ink-400 hover:bg-rose-50 hover:text-rose-600"
                          title="Eliminar"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </>
                  )}
                </div>

                {cat.subcategorias && cat.subcategorias.length > 0 && (
                  <div className="divide-y divide-ink-100 border-t border-ink-100 px-4">
                    {cat.subcategorias.map((sub) => (
                      <div key={sub.id} className="flex items-center justify-between gap-2 py-2.5 pl-3">
                        {editingId === sub.id ? (
                          <div className="flex flex-1 items-center gap-2">
                            <input
                              value={editNombre}
                              onChange={(e) => setEditNombre(e.target.value)}
                              className="flex-1 rounded-md border border-ink-300 px-2.5 py-1 text-xs"
                            />
                            <button
                              type="button"
                              onClick={saveEdit}
                              className="rounded-md bg-emerald-600 p-1 text-white"
                            >
                              <Check className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingId(null)}
                              className="rounded-md bg-ink-100 p-1 text-ink-600"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ) : (
                          <>
                            <span className="inline-flex items-center gap-2 text-sm text-ink-700">
                              <CornerDownRight className="h-3.5 w-3.5 text-ink-400" />
                              {sub.nombre}
                            </span>
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => startEdit(sub)}
                                className="rounded-md p-1 text-ink-400 hover:bg-ink-100 hover:text-ink-800"
                                title="Editar subcategoría"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDelete(sub)}
                                className="rounded-md p-1 text-ink-400 hover:bg-rose-50 hover:text-rose-600"
                                title="Eliminar subcategoría"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </Modal>
  )
}
