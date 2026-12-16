import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { useCondominioStore } from '@/store/condominio-store'
import { tareasApi } from '../api/tareas-api'
import type { CrearTareaInput, EditarTareaInput, EstadoTarea } from '../types'

export function useTareas() {
  const condominioId = useCondominioStore((s) => s.condominioActivoId)
  return useQuery({
    queryKey: ['tareas', condominioId],
    queryFn: () => tareasApi.listar(condominioId!),
    enabled: !!condominioId,
  })
}

export function useCrearTarea() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: CrearTareaInput) => tareasApi.crear(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tareas'] })
      toast.success('Tarea asignada correctamente al equipo.')
    },
    onError: () => toast.error('No se pudo crear la tarea.'),
  })
}

export function useActualizarTarea() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: EditarTareaInput) => tareasApi.actualizar(input),
    onSuccess: (_, vars) => {
      queryClient.invalidateQueries({ queryKey: ['tareas'] })
      if (vars.estado) {
        const labels: Record<EstadoTarea, string> = {
          pendiente: 'Pendiente',
          en_curso: 'En curso',
          completada: 'Completada',
        }
        toast.success(`Tarea marcada como "${labels[vars.estado]}".`)
      } else {
        toast.success('Tarea actualizada correctamente.')
      }
    },
    onError: () => toast.error('No se pudo actualizar la tarea.'),
  })
}

export function useEliminarTarea() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => tareasApi.eliminar(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tareas'] })
      toast.success('Tarea eliminada correctamente.')
    },
    onError: () => toast.error('No se pudo eliminar la tarea.'),
  })
}
