import { useEffect, useState, type FormEvent } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Building2, ImagePlus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Modal } from '@/components/ui/modal'
import { Button } from '@/components/ui/button'
import { apiClient } from '@/lib/api-client'
import type { Condominio } from '@/hooks/use-active-condominio'

interface Props {
  open: boolean
  condominio: Condominio | null
  onClose: () => void
}

export function CondominioBrandingModal({ open, condominio, onClose }: Props) {
  const queryClient = useQueryClient()
  const [nombre, setNombre] = useState('')
  const [mensajePersonal, setMensajePersonal] = useState('')
  const [mensajeResidente, setMensajeResidente] = useState('')
  const [logoFile, setLogoFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [eliminarLogo, setEliminarLogo] = useState(false)

  useEffect(() => {
    if (!condominio || !open) return
    setNombre(condominio.nombre ?? '')
    setMensajePersonal(condominio.mensaje_bienvenida ?? '')
    setMensajeResidente(condominio.mensaje_bienvenida_residente ?? '')
    setLogoFile(null)
    setEliminarLogo(false)
    setPreviewUrl(condominio.logo_full_url ?? null)
  }, [condominio, open])

  const mutation = useMutation({
    mutationFn: async () => {
      if (!condominio) return
      const form = new FormData()
      form.append('nombre', nombre.trim())
      form.append('mensaje_bienvenida', mensajePersonal.trim())
      form.append('mensaje_bienvenida_residente', mensajeResidente.trim())
      if (logoFile) form.append('logo', logoFile)
      if (eliminarLogo) form.append('eliminar_logo', '1')
      const { data } = await apiClient.post<Condominio>(`/condominios/${condominio.id}/branding`, form)
      return data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['condominios'] })
      toast.success('Identidad y mensajes del edificio actualizados.')
      onClose()
    },
    onError: () => {
      toast.error('No se pudo actualizar la configuración del edificio.')
    },
  })

  const handleFileChange = (file?: File) => {
    if (!file) return
    setLogoFile(file)
    setEliminarLogo(false)
    setPreviewUrl(URL.createObjectURL(file))
  }

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (!nombre.trim()) return
    mutation.mutate()
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Personalizar edificio"
      subtitle="Sube el logo del condominio y configura mensajes de bienvenida para el equipo y residentes."
      maxWidthClass="max-w-xl"
    >
      <form className="space-y-5" onSubmit={handleSubmit}>
        {/* Logo */}
        <div className="flex flex-col items-start gap-4 rounded-xl border border-ink-200 bg-ink-50/70 p-4 sm:flex-row sm:items-center">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-ink-200 bg-white shadow-sm">
            {previewUrl ? (
              <img src={previewUrl} alt="Logo del edificio" className="h-full w-full object-contain p-1" />
            ) : (
              <Building2 className="h-8 w-8 text-amber-600" />
            )}
          </div>

          <div className="flex-1 space-y-2">
            <p className="text-sm font-semibold text-ink-900">Logo del edificio</p>
            <p className="text-xs text-ink-500">PNG, JPG o WebP (máx. 4 MB). Se mostrará en el panel y portales.</p>
            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-ink-200 bg-white px-3 py-1.5 text-xs font-medium text-ink-700 hover:bg-ink-50">
                <ImagePlus className="h-3.5 w-3.5 text-amber-600" />
                <span>Subir imagen</span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={(e) => handleFileChange(e.target.files?.[0])}
                />
              </label>

              {previewUrl && (
                <button
                  type="button"
                  onClick={() => {
                    setLogoFile(null)
                    setPreviewUrl(null)
                    setEliminarLogo(true)
                  }}
                  className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-100"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Quitar</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Nombre */}
        <div>
          <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-ink-600">
            Nombre del condominio / edificio *
          </label>
          <input
            required
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            className="w-full rounded-lg border border-ink-200 px-3 py-2 text-sm outline-none focus:border-ink-600 focus:ring-2 focus:ring-ink-100"
          />
        </div>

        {/* Mensaje personal / conserjería */}
        <div>
          <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-ink-600">
            Mensaje de bienvenida para Conserjes y Personal
          </label>
          <textarea
            rows={3}
            maxLength={1000}
            placeholder="Ej. Buen turno equipo. Recuerden revisar el libro de novedades y registrar encomiendas..."
            value={mensajePersonal}
            onChange={(e) => setMensajePersonal(e.target.value)}
            className="w-full rounded-lg border border-ink-200 px-3 py-2 text-sm outline-none focus:border-ink-600 focus:ring-2 focus:ring-ink-100"
          />
        </div>

        {/* Mensaje residentes */}
        <div>
          <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-ink-600">
            Mensaje de bienvenida para Residentes
          </label>
          <textarea
            rows={3}
            maxLength={1000}
            placeholder="Ej. Bienvenido a tu comunidad. Consulta tus gastos comunes y reserva espacios comunes..."
            value={mensajeResidente}
            onChange={(e) => setMensajeResidente(e.target.value)}
            className="w-full rounded-lg border border-ink-200 px-3 py-2 text-sm outline-none focus:border-ink-600 focus:ring-2 focus:ring-ink-100"
          />
        </div>

        <div className="flex justify-end gap-2 border-t border-ink-100 pt-4">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" disabled={mutation.isPending}>
            {mutation.isPending ? 'Guardando...' : 'Guardar configuración'}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
