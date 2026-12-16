import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { isAxiosError } from 'axios'
import { toast } from 'sonner'
import { useCondominioStore } from '@/store/condominio-store'
import {
  categoriasApi,
  type ActualizarCategoriaInput,
  type CrearCategoriaInput,
} from '../api/categorias-api'
import type { ModuloCategoria } from '../types'

export function useCategorias(modulo?: ModuloCategoria) {
  const condominioId = useCondominioStore((state) => state.condominioActivoId)
  return useQuery({
    queryKey: ['categorias', condominioId, modulo ?? 'all'],
    queryFn: () => categoriasApi.listar(condominioId!, modulo),
    enabled: !!condominioId,
  })
}

export function useCrearCategoria() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: CrearCategoriaInput) => categoriasApi.crear(input),
    onSuccess: (cat) => {
      queryClient.invalidateQueries({ queryKey: ['categorias'] })
      toast.success(`Categoría "${cat.nombre}" creada correctamente.`)
    },
    onError: (error) => {
      const msg = isAxiosError<{ message?: string }>(error)
        ? error.response?.data?.message
        : undefined
      toast.error(msg || 'No se pudo crear la categoría. Verifica si ya existe.')
    },
  })
}

export function useActualizarCategoria() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: ActualizarCategoriaInput) => categoriasApi.actualizar(input),
    onSuccess: (cat) => {
      queryClient.invalidateQueries({ queryKey: ['categorias'] })
      queryClient.invalidateQueries({ queryKey: ['novedades'] })
      toast.success(`Categoría "${cat.nombre}" actualizada.`)
    },
    onError: () => {
      toast.error('No se pudo actualizar la categoría.')
    },
  })
}

export function useEliminarCategoria() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => categoriasApi.eliminar(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['categorias'] })
      queryClient.invalidateQueries({ queryKey: ['novedades'] })
      toast.success('Categoría eliminada correctamente.')
    },
    onError: () => {
      toast.error('No se pudo eliminar la categoría.')
    },
  })
}
