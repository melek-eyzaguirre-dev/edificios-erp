import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { apiClient } from '@/lib/api-client'
import { useActiveCondominio } from '@/hooks/use-active-condominio'
import { useCondominioStore } from '@/store/condominio-store'

/**
 * Representa el cargo individual asignado a una unidad/departamento
 * dentro de un período mensual de gastos comunes.
 */
interface Cargo {
  id: number
  monto: string | number
  pagado: string | number
  estado?: string
  vencimiento?: string | null
  unidad?: {
    id: number
    numero: string
    torre?: string | null
  }
}

/**
 * Representa un período de gastos comunes (ej. 2026-12-01) en estado
 * borrador o emitido.
 */
interface Periodo {
  id: number
  periodo: string
  total_gastos: string | number
  estado: string
  cargos_count?: number
}

/**
 * Extiende Periodo incluyendo el desglose de cargos por unidad.
 */
interface PeriodoDetalle extends Periodo {
  cargos: Cargo[]
}

/**
 * Extrae el mensaje de error devuelto por la API de Laravel (HTTP 422/403/500)
 * o retorna un mensaje legible por defecto.
 */
function getApiErrorMessage(err: unknown, fallback: string): string {
  if (
    typeof err === 'object' &&
    err !== null &&
    'response' in err &&
    typeof (err as { response?: { data?: { message?: string } } }).response?.data?.message === 'string'
  ) {
    return (err as { response: { data: { message: string } } }).response.data.message
  }
  return fallback
}

export function GastosList() {
  // Sincroniza automáticamente el condominio activo del usuario autenticado
  useActiveCondominio()
  const queryClient = useQueryClient()
  const condominioId = useCondominioStore((state) => state.condominioActivoId)

  // --- Estados del formulario superior (emisión y prorrateo de período) ---
  const [periodoFecha, setPeriodoFecha] = useState('')
  const [totalGastos, setTotalGastos] = useState('')
  const [vencimientoFecha, setVencimientoFecha] = useState('')
  const [distribuirAlCrear, setDistribuirAlCrear] = useState(true)
  const [formError, setFormError] = useState<string | null>(null)
  const [formSuccess, setFormSuccess] = useState<string | null>(null)

  // --- Estados del detalle inferior y abonos independientes por unidad ---
  const [selectedPeriodoId, setSelectedPeriodoId] = useState<number | null>(null)
  // Diccionario { [cargoId]: montoIngresado } para evitar que escribir en una fila afecte a las demás
  const [amountsByCargo, setAmountsByCargo] = useState<Record<number, string>>({})
  const [paymentError, setPaymentError] = useState<string | null>(null)

  /**
   * 1. Consulta el listado paginado de períodos del condominio activo.
   */
  const { data: periodosData, isLoading: loadingPeriodos } = useQuery({
    queryKey: ['gastos-comunes', condominioId],
    queryFn: async () => {
      const { data } = await apiClient.get('/gastos-comunes', {
        params: condominioId ? { condominio_id: condominioId } : undefined,
      })
      return data
    },
  })

  /**
   * 2. Consulta el detalle de cargos por unidad cuando se selecciona un período.
   * Se invalida automáticamente al registrar pagos o prorratear.
   */
  const { data: detail, isLoading: loadingDetail } = useQuery<PeriodoDetalle>({
    queryKey: ['gastos-comunes-detalle', selectedPeriodoId],
    queryFn: async () => {
      const { data } = await apiClient.get(`/gastos-comunes/${selectedPeriodoId}/detalle`)
      return data
    },
    enabled: selectedPeriodoId !== null,
  })

  /**
   * 3. Crea un nuevo período de gastos comunes y, si está marcado,
   * encadena la distribución automática según el % de prorrateo de cada unidad.
   */
  const createPeriodoMutation = useMutation({
    mutationFn: async (payload: {
      condominio_id: number
      periodo: string
      total_gastos: number
      vencimiento?: string
      distribuir: boolean
    }) => {
      const { data: nuevoPeriodo } = await apiClient.post<Periodo>('/gastos-comunes', {
        condominio_id: payload.condominio_id,
        periodo: payload.periodo,
        total_gastos: payload.total_gastos,
      })

      if (payload.distribuir) {
        const { data: periodoEmitido } = await apiClient.post<PeriodoDetalle>(
          `/gastos-comunes/${nuevoPeriodo.id}/distribuir`,
          payload.vencimiento ? { vencimiento: payload.vencimiento } : {},
        )
        return { periodo: periodoEmitido, distribuido: true }
      }

      return { periodo: nuevoPeriodo, distribuido: false }
    },
    onSuccess: ({ periodo, distribuido }) => {
      setFormError(null)
      setFormSuccess(
        distribuido
          ? 'Período creado y distribuido por prorrateo entre las unidades.'
          : 'Período guardado como borrador. Puedes prorratearlo desde la tabla.',
      )
      setPeriodoFecha('')
      setTotalGastos('')
      setVencimientoFecha('')
      setSelectedPeriodoId(periodo.id)
      queryClient.invalidateQueries({ queryKey: ['gastos-comunes'] })
      queryClient.invalidateQueries({ queryKey: ['gastos-comunes-detalle', periodo.id] })
    },
    onError: (err: unknown) => {
      setFormSuccess(null)
      setFormError(
        getApiErrorMessage(
          err,
          'No se pudo crear o distribuir el período. Verifica que las unidades tengan prorrateo configurado.',
        ),
      )
    },
  })

  /**
   * 4. Distribuye por prorrateo un período que había quedado en borrador.
   */
  const distributeMutation = useMutation({
    mutationFn: async (periodoId: number) => {
      const { data } = await apiClient.post<PeriodoDetalle>(`/gastos-comunes/${periodoId}/distribuir`, {})
      return data
    },
    onSuccess: (periodoActualizado) => {
      setFormError(null)
      setFormSuccess('Cargos distribuidos por prorrateo correctamente.')
      setSelectedPeriodoId(periodoActualizado.id)
      queryClient.invalidateQueries({ queryKey: ['gastos-comunes'] })
      queryClient.invalidateQueries({ queryKey: ['gastos-comunes-detalle', periodoActualizado.id] })
    },
    onError: (err: unknown) => {
      setFormSuccess(null)
      setFormError(
        getApiErrorMessage(
          err,
          'No se pudo distribuir el período. Verifica que las unidades tengan prorrateo mayor a 0.',
        ),
      )
    },
  })

  /**
   * 5. Registra un pago total o abono parcial sobre un cargo individual.
   */
  const payMutation = useMutation({
    mutationFn: async ({ cargoId, pagado }: { cargoId: number; pagado: number }) => {
      const { data } = await apiClient.post(`/gastos-comunes/cargos/${cargoId}/pagos`, {
        pagado,
      })
      return data
    },
    onSuccess: (_data, variables) => {
      setPaymentError(null)
      // Limpia únicamente el campo numérico del departamento recién pagado
      setAmountsByCargo((prev) => ({ ...prev, [variables.cargoId]: '' }))
      queryClient.invalidateQueries({ queryKey: ['gastos-comunes-detalle', selectedPeriodoId] })
      queryClient.invalidateQueries({ queryKey: ['gastos-comunes'] })
    },
    onError: (err: unknown) => {
      setPaymentError(getApiErrorMessage(err, 'No se pudo registrar el pago.'))
    },
  })

  // Validación previa al envío del formulario de nuevo período
  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setFormError(null)
    setFormSuccess(null)

    if (!condominioId) {
      setFormError('Selecciona un condominio activo antes de emitir gastos comunes.')
      return
    }

    const montoNumerico = Number(totalGastos)
    if (!periodoFecha || Number.isNaN(montoNumerico) || montoNumerico <= 0) {
      setFormError('Ingresa una fecha de período válida y un monto total mayor a 0.')
      return
    }

    createPeriodoMutation.mutate({
      condominio_id: condominioId,
      periodo: periodoFecha,
      total_gastos: montoNumerico,
      vencimiento: vencimientoFecha || undefined,
      distribuir: distribuirAlCrear,
    })
  }

  // Validación previa al registro de abono en una unidad
  const handlePaySubmit = (cargo: Cargo) => {
    const montoTotal = Number(cargo.monto)
    const yaPagado = Number(cargo.pagado || 0)
    const pendiente = Number((montoTotal - yaPagado).toFixed(2))

    // Si el usuario deja el campo vacío, asume el pago total del saldo pendiente
    const rawValue = amountsByCargo[cargo.id]
    const montoAbono = rawValue !== undefined && rawValue !== '' ? Number(rawValue) : pendiente

    if (Number.isNaN(montoAbono) || montoAbono <= 0 || montoAbono > pendiente) {
      setPaymentError(`El monto debe ser mayor a 0 y no superar el saldo pendiente ($${pendiente}).`)
      return
    }

    payMutation.mutate({ cargoId: cargo.id, pagado: montoAbono })
  }

  const periodos: Periodo[] = periodosData?.data ?? []

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Gastos Comunes</h1>
          <p className="text-sm text-slate-600">
            Emite períodos mensuales, calcula el prorrateo por unidad y registra pagos parciales o totales.
          </p>
        </div>
      </header>

      {/* Sección 1: Formulario superior de creación y prorrateo */}
      <section aria-labelledby="titulo-emitir-periodo" className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
        <h2 id="titulo-emitir-periodo" className="mb-3 text-base font-semibold text-slate-900">
          Emitir Nuevo Período de Gastos Comunes
        </h2>

        {formError && (
          <div role="alert" className="mb-3 rounded-md border border-red-200 bg-red-50 px-4 py-2 text-sm text-red-700">
            {formError}
          </div>
        )}

        {formSuccess && (
          <div role="status" className="mb-3 rounded-md border border-emerald-200 bg-emerald-50 px-4 py-2 text-sm text-emerald-700">
            {formSuccess}
          </div>
        )}

        <form onSubmit={handleCreateSubmit} className="grid grid-cols-1 gap-4 md:grid-cols-4">
          <div>
            <label htmlFor="periodo-fecha" className="mb-1 block text-xs font-medium text-slate-700">
              Fecha del período
            </label>
            <input
              id="periodo-fecha"
              type="date"
              required
              value={periodoFecha}
              onChange={(e) => setPeriodoFecha(e.target.value)}
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="total-gastos" className="mb-1 block text-xs font-medium text-slate-700">
              Total gastos del mes ($)
            </label>
            <input
              id="total-gastos"
              type="number"
              min="1"
              step="any"
              required
              placeholder="Ej: 1500000"
              value={totalGastos}
              onChange={(e) => setTotalGastos(e.target.value)}
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="vencimiento-fecha" className="mb-1 block text-xs font-medium text-slate-700">
              Vencimiento (opcional)
            </label>
            <input
              id="vencimiento-fecha"
              type="date"
              value={vencimientoFecha}
              onChange={(e) => setVencimientoFecha(e.target.value)}
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
            />
          </div>

          <div className="flex flex-col justify-between gap-2">
            <label className="flex items-center gap-2 text-xs text-slate-700">
              <input
                type="checkbox"
                checked={distribuirAlCrear}
                onChange={(e) => setDistribuirAlCrear(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-slate-900"
              />
              Distribuir por prorrateo al crear
            </label>

            <button
              type="submit"
              disabled={createPeriodoMutation.isPending || !condominioId}
              className="w-full rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50"
            >
              {createPeriodoMutation.isPending
                ? 'Procesando...'
                : distribuirAlCrear
                  ? 'Crear y Prorratear'
                  : 'Guardar Borrador'}
            </button>
          </div>
        </form>
      </section>

      {/* Sección 2: Historial de períodos emitidos o en borrador */}
      <section aria-label="Listado de períodos de gastos comunes" className="overflow-x-auto rounded-lg border border-slate-200 bg-white shadow-sm">
        <table className="min-w-full divide-y divide-slate-200 text-sm">
          <thead className="bg-slate-50 text-left font-semibold text-slate-700">
            <tr>
              <th className="px-4 py-3">Período</th>
              <th className="px-4 py-3">Total Gastos</th>
              <th className="px-4 py-3">Unidades</th>
              <th className="px-4 py-3">Estado</th>
              <th className="px-4 py-3">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {loadingPeriodos ? (
              <tr>
                <td colSpan={5} className="px-4 py-6 text-center text-slate-500">
                  Cargando períodos...
                </td>
              </tr>
            ) : periodos.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-6 text-center text-slate-500">
                  No hay períodos registrados para este condominio.
                </td>
              </tr>
            ) : (
              periodos.map((p) => (
                <tr key={p.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-medium">{p.periodo}</td>
                  <td className="px-4 py-3">${Number(p.total_gastos).toLocaleString('es-CL')}</td>
                  <td className="px-4 py-3">{p.cargos_count ?? 0}</td>
                  <td className="px-4 py-3 capitalize">{p.estado}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setPaymentError(null)
                          setSelectedPeriodoId(p.id)
                        }}
                        className="rounded bg-slate-900 px-3 py-1 text-xs font-medium text-white hover:bg-slate-800"
                      >
                        Ver cargos
                      </button>

                      {/* Permite prorratear si el período quedó guardado como borrador */}
                      {p.estado !== 'emitido' && (
                        <button
                          type="button"
                          disabled={distributeMutation.isPending}
                          onClick={() => distributeMutation.mutate(p.id)}
                          className="rounded border border-slate-300 bg-white px-3 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50"
                        >
                          Prorratear
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </section>

      {/* Sección 3: Desglose de cargos por unidad y registro de pagos */}
      {selectedPeriodoId !== null && (
        <section aria-labelledby="titulo-detalle-cargos" className="space-y-4 rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 id="titulo-detalle-cargos" className="text-lg font-semibold text-slate-900">
              Cargos del período {detail?.periodo ?? ''}
            </h2>
            <button
              type="button"
              onClick={() => setSelectedPeriodoId(null)}
              className="text-sm text-slate-500 hover:text-slate-800"
            >
              Cerrar detalle
            </button>
          </div>

          {paymentError && (
            <div role="alert" className="rounded-md border border-red-200 bg-red-50 px-4 py-2 text-sm text-red-700">
              {paymentError}
            </div>
          )}

          {loadingDetail ? (
            <p className="text-sm text-slate-500">Cargando cargos...</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-sm">
                <thead className="bg-slate-50 text-left font-semibold text-slate-700">
                  <tr>
                    <th className="px-3 py-2">Unidad</th>
                    <th className="px-3 py-2">Monto Cargo</th>
                    <th className="px-3 py-2">Pagado</th>
                    <th className="px-3 py-2">Pendiente</th>
                    <th className="px-3 py-2">Estado</th>
                    <th className="px-3 py-2">Registrar Abono</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {detail?.cargos?.map((cargo) => {
                    const monto = Number(cargo.monto)
                    const pagado = Number(cargo.pagado || 0)
                    const pendiente = Number((monto - pagado).toFixed(2))
                    const estaPagado = pendiente <= 0

                    return (
                      <tr key={cargo.id}>
                        <td className="px-3 py-2 font-medium">
                          {cargo.unidad?.torre ? `${cargo.unidad.torre} - ` : ''}
                          {cargo.unidad?.numero ?? `Unidad #${cargo.id}`}
                        </td>
                        <td className="px-3 py-2">${monto.toLocaleString('es-CL')}</td>
                        <td className="px-3 py-2 text-emerald-700">${pagado.toLocaleString('es-CL')}</td>
                        <td className="px-3 py-2 font-semibold text-slate-900">
                          ${pendiente.toLocaleString('es-CL')}
                        </td>
                        <td className="px-3 py-2">
                          <span
                            className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${
                              estaPagado
                                ? 'bg-emerald-100 text-emerald-800'
                                : pagado > 0
                                  ? 'bg-amber-100 text-amber-800'
                                  : 'bg-slate-100 text-slate-700'
                            }`}
                          >
                            {estaPagado ? 'Pagado' : pagado > 0 ? 'Parcial' : 'Pendiente'}
                          </span>
                        </td>
                        <td className="px-3 py-2">
                          {estaPagado ? (
                            <span className="text-xs text-slate-400">Saldado</span>
                          ) : (
                            <div className="flex items-center gap-2">
                              <input
                                type="number"
                                min="0.01"
                                max={pendiente}
                                step="any"
                                aria-label={`Monto a pagar para unidad ${cargo.unidad?.numero ?? cargo.id}`}
                                placeholder={String(pendiente)}
                                value={amountsByCargo[cargo.id] ?? ''}
                                onChange={(e) =>
                                  setAmountsByCargo((prev) => ({
                                    ...prev,
                                    [cargo.id]: e.target.value,
                                  }))
                                }
                                className="w-28 rounded border border-slate-300 px-2 py-1 text-sm"
                              />
                              <button
                                type="button"
                                disabled={payMutation.isPending}
                                onClick={() => handlePaySubmit(cargo)}
                                className="rounded bg-emerald-600 px-3 py-1 text-xs font-medium text-white hover:bg-emerald-700 disabled:opacity-50"
                              >
                                Pagar
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </div>
  )
}