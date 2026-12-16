import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { isAxiosError } from 'axios'
import { toast } from 'sonner'
import { useCondominioStore } from '@/store/condominio-store'
import { novedadesApi } from '../api/novedades-api'
import type { EditarNovedadInput, EstadoNovedad, NuevaNovedadInput } from '../types'

export function useNovedades() {
  const condominioId = useCondominioStore((state) => state.condominioActivoId)
  return useQuery({
    queryKey: ['novedades', condominioId],
    queryFn: () => novedadesApi.listar(condominioId!),
    enabled: !!condominioId,
  })
}

export function useCrearNovedad() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: NuevaNovedadInput) => novedadesApi.crear(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['novedades'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard-summary'] })
      toast.success('Novedad registrada correctamente en la bitácora.')
    },
    onError: (error) => {
      const msg = isAxiosError<{ message?: string }>(error) ? error.response?.data?.message : undefined
      toast.error(msg || 'No se pudo guardar la novedad. Revisa los campos.')
    },
  })
}

export function useActualizarNovedad() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: EditarNovedadInput) => novedadesApi.actualizar(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['novedades'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard-summary'] })
      toast.success('Novedad actualizada correctamente.')
    },
    onError: () => {
      toast.error('No se pudieron guardar los cambios de la novedad.')
    },
  })
}

export function useActualizarEstadoNovedad() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, estado }: { id: number; estado: EstadoNovedad }) =>
      novedadesApi.actualizarEstado(id, estado),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['novedades'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard-summary'] })
      const labels: Record<EstadoNovedad, string> = {
        abierta: 'Abierta',
        en_proceso: 'En proceso',
        resuelta: 'Resuelta',
      }
      toast.success(`Estado actualizado a "${labels[variables.estado]}".`)
    },
    onError: () => {
      toast.error('No se pudo actualizar el estado de la novedad.')
    },
  })
}

export function useEliminarNovedad() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => novedadesApi.eliminar(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['novedades'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard-summary'] })
      toast.success('Novedad eliminada de la bitácora.')
    },
    onError: () => {
      toast.error('No se pudo eliminar la novedad.')
    },
  })
}
