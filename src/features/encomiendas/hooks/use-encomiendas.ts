import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { useCondominioStore } from '@/store/condominio-store'
import { useAuthStore } from '@/store/auth-store'
import { encomiendasApi } from '../api/encomiendas-api'
import type { CrearEncomiendaInput, EditarEncomiendaInput } from '../types'

export function useEncomiendas() {
  const condominioId = useCondominioStore((s) => s.condominioActivoId)
  const rol = useAuthStore((s) => s.usuario?.rol)
  const esResidente = rol === 'residente'

  return useQuery({
    queryKey: ['encomiendas', esResidente ? 'residente' : condominioId],
    queryFn: () => encomiendasApi.listar(esResidente ? null : condominioId),
    enabled: esResidente || !!condominioId,
  })
}

export function useCrearEncomienda() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: CrearEncomiendaInput) => encomiendasApi.crear(input),
    onSuccess: (enc) => {
      queryClient.invalidateQueries({ queryKey: ['encomiendas'] })
      toast.success(`Encomienda registrada · Código de retiro: ${enc.codigo_retiro}`)
    },
    onError: () => toast.error('No se pudo registrar la encomienda.'),
  })
}

export function useActualizarEncomienda() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: EditarEncomiendaInput) => encomiendasApi.actualizar(input),
    onSuccess: (enc) => {
      queryClient.invalidateQueries({ queryKey: ['encomiendas'] })
      toast.success(
        enc.estado === 'entregada'
          ? `Encomienda marcada como entregada a ${enc.entregada_a ?? enc.destinatario}.`
          : 'Encomienda actualizada correctamente.',
      )
    },
    onError: () => toast.error('No se pudo actualizar la encomienda.'),
  })
}

export function useEliminarEncomienda() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => encomiendasApi.eliminar(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['encomiendas'] })
      toast.success('Encomienda eliminada del registro.')
    },
    onError: () => toast.error('No se pudo eliminar la encomienda.'),
  })
}
