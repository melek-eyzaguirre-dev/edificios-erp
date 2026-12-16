import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend } from 'recharts'
import { AlertTriangle, CalendarCheck2, Download, ShieldCheck, UserCheck } from 'lucide-react'
import { toast } from 'sonner'
import { Card, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { useDashboardSummary } from '../hooks/use-dashboard-summary'

function exportSummary(data: { kpis: Record<string, number>; series: Array<{ fecha: string; visitas: number; novedades: number }> }) {
  const rows = [['fecha', 'visitas', 'novedades'], ...data.series.map((row) => [row.fecha, String(row.visitas), String(row.novedades)])]
  const csv = rows.map((row) => row.join(',')).join('\n')
  const link = document.createElement('a')
  link.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
  link.download = 'resumen-condominio.csv'
  link.click()
  URL.revokeObjectURL(link.href)
  toast.success('Resumen operativo exportado en CSV.')
}

export function StatsOverview() {
  const { data, isLoading, isError } = useDashboardSummary()
  const kpis = [
    {
      label: 'Reservas este mes',
      caption: 'Espacios comunes agendados',
      valor: data?.kpis.reservas_mes ?? 0,
      icon: CalendarCheck2,
      badgeClass: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
      accentClass: 'border-t-emerald-500',
    },
    {
      label: 'Visitas hoy',
      caption: 'Ingresos registrados en portería',
      valor: data?.kpis.visitas_hoy ?? 0,
      icon: UserCheck,
      badgeClass: 'bg-sky-50 text-sky-700 ring-sky-200',
      accentClass: 'border-t-sky-500',
    },
    {
      label: 'Visitas dentro',
      caption: 'Actualmente en el edificio',
      valor: data?.kpis.visitas_dentro ?? 0,
      icon: ShieldCheck,
      badgeClass: 'bg-amber-500/15 text-amber-600 ring-amber-500/30',
      accentClass: 'border-t-amber-500',
    },
    {
      label: 'Novedades abiertas',
      caption: 'Incidencias pendientes de cierre',
      valor: data?.kpis.novedades_abiertas ?? 0,
      icon: AlertTriangle,
      badgeClass: 'bg-rose-50 text-rose-700 ring-rose-200',
      accentClass: 'border-t-rose-500',
    },
  ]

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-32 animate-pulse rounded-xl border border-ink-200 bg-white p-5" />
          ))}
        </div>
        <div className="h-80 animate-pulse rounded-xl border border-ink-200 bg-white p-5" />
      </div>
    )
  }

  if (isError) {
    return (
      <Card className="border-rose-200 bg-rose-50/50">
        <p className="text-sm font-medium text-rose-700">
          No se pudieron cargar los indicadores. Verifica que la sesión siga activa y que exista un condominio.
        </p>
      </Card>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-amber-600">Panel ejecutivo</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-ink-900">Resumen operativo</h1>
          <p className="mt-0.5 text-sm text-ink-500">
            Indicadores clave de seguridad, visitas, reservas y novedades del condominio.
          </p>
        </div>
        {data && (
          <Button variant="secondary" onClick={() => exportSummary(data)}>
            <Download className="h-4 w-4 text-amber-600" />
            <span>Exportar CSV</span>
          </Button>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((kpi) => {
          const Icon = kpi.icon
          return (
            <Card key={kpi.label} className={`border-t-4 ${kpi.accentClass}`}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <CardTitle>{kpi.label}</CardTitle>
                  <p className="mt-2 text-3xl font-bold tabular-nums text-ink-900">{kpi.valor}</p>
                </div>
                <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ring-1 ${kpi.badgeClass}`}>
                  <Icon className="h-5 w-5" />
                </div>
              </div>
              <p className="mt-3 text-xs text-ink-400">{kpi.caption}</p>
            </Card>
          )
        })}
      </div>

      <Card>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-ink-900">Actividad de los últimos 7 días</h2>
            <p className="text-xs text-ink-500">Comparativa diaria de visitas registradas y novedades reportadas</p>
          </div>
        </div>
        <div className="mt-5 h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data?.series ?? []}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e4e9ee" vertical={false} />
              <XAxis dataKey="fecha" stroke="#6c869c" fontSize={12} tickLine={false} />
              <YAxis stroke="#6c869c" fontSize={12} tickLine={false} allowDecimals={false} />
              <Tooltip
                contentStyle={{
                  borderRadius: '10px',
                  borderColor: '#c7d1db',
                  boxShadow: '0 10px 25px -5px rgba(17, 25, 34, 0.1)',
                }}
              />
              <Legend wrapperStyle={{ fontSize: '12px' }} />
              <Bar dataKey="visitas" name="Visitas" fill="#2f4256" radius={[6, 6, 0, 0]} />
              <Bar dataKey="novedades" name="Novedades" fill="#c8842a" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>
    </div>
  )
}
