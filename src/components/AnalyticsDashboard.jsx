"use client"

import { useState } from "react"
import { Activity, CalendarCheck2, UsersRound, XCircle, RefreshCw } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { AnalyticsProvider } from "@/app/context/AnalyticsProvider"
import { useAnalytics } from "@/hooks/useAnalytics"

const numberFormat = new Intl.NumberFormat("es-MX")
const percentFormat = new Intl.NumberFormat("es-MX", { maximumFractionDigits: 1 })

function Card({ children, className = "" }) {
    return <section className={`rounded-xl border bg-card text-card-foreground shadow-sm ${className}`}>{children}</section>
}

function CardHeader({ children, className = "" }) {
    return <div className={`flex flex-col gap-1.5 p-6 ${className}`}>{children}</div>
}

function CardTitle({ children, className = "" }) {
    return <h2 className={`font-semibold leading-none tracking-tight ${className}`}>{children}</h2>
}

function CardDescription({ children }) {
    return <p className="text-sm text-muted-foreground">{children}</p>
}

function CardContent({ children, className = "" }) {
    return <div className={`p-6 pt-0 ${className}`}>{children}</div>
}

function formatNumber(value) {
    return numberFormat.format(value ?? 0)
}

function formatDateLabel(value, interval) {
    const date = new Date(`${value}${value.length === 7 ? "-01" : ""}T12:00:00`)
    if (Number.isNaN(date.getTime())) return value

    const options = interval === "month"
        ? { month: "short", year: "2-digit" }
        : { day: "numeric", month: "short" }
    return new Intl.DateTimeFormat("es-MX", options).format(date)
}

function formatMinutes(minutes) {
    const hours = Math.floor((minutes || 0) / 60)
    const remainingMinutes = (minutes || 0) % 60
    if (!hours) return `${remainingMinutes} min`
    if (!remainingMinutes) return `${hours} h`
    return `${hours} h ${remainingMinutes} min`
}

function MetricCard({ title, value, description, icon: Icon, change, invertChange = false, suffix = "" }) {
    const improved = change !== null && change !== undefined
        ? (invertChange ? change <= 0 : change >= 0)
        : null
    const changeLabel = change === null || change === undefined
        ? null
        : `${change > 0 ? "+" : ""}${percentFormat.format(change)}${suffix} vs. periodo anterior`

    return (
        <Card className="min-w-0">
            <CardHeader className="flex-row items-start justify-between space-y-0 pb-2">
                <div className="space-y-1">
                    <CardDescription>{title}</CardDescription>
                    <CardTitle className="text-2xl">{value}</CardTitle>
                </div>
                <span className="rounded-lg bg-secondary p-2 text-muted-foreground">
                    <Icon className="size-5" aria-hidden="true" />
                </span>
            </CardHeader>
            <CardContent>
                {changeLabel && (
                    <p className={`text-xs ${improved ? "text-emerald-600 dark:text-emerald-400" : "text-destructive"}`}>
                        {changeLabel}
                    </p>
                )}
                {description && <p className="mt-1 text-xs text-muted-foreground">{description}</p>}
            </CardContent>
        </Card>
    )
}

function TrendChart({ rows, interval }) {
    const width = 760
    const height = 260
    const padding = { top: 68, right: 12, bottom: 40, left: 36 }
    const chartWidth = width - padding.left - padding.right
    const chartHeight = height - padding.top - padding.bottom
    const maxTotal = Math.max(1, ...rows.map((row) => row.total))
    const slotWidth = rows.length ? chartWidth / rows.length : chartWidth
    const barWidth = Math.max(2, Math.min(18, slotWidth * 0.62))
    const labelEvery = Math.max(1, Math.ceil(rows.length / 7))
    const tooltipWidth = 150
    const tooltipHeight = 60
    const series = [
        { key: "completed", label: "Completadas", color: "var(--chart-2)" },
        { key: "pending", label: "Pendientes", color: "var(--chart-1)" },
        { key: "canceled", label: "Canceladas", color: "var(--chart-5)" },
    ]
    const [hoveredDate, setHoveredDate] = useState(null)
    const [pinnedDate, setPinnedDate] = useState(null)
    const activeDate = hoveredDate || pinnedDate

    if (!rows.length) {
        return <p className="py-16 text-center text-sm text-muted-foreground">No hay citas en este periodo.</p>
    }

    return (
        <div className="space-y-4">
            <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-muted-foreground" aria-label="Leyenda">
                {series.map((item) => (
                    <span key={item.key} className="inline-flex items-center gap-2">
                        <span className="size-2.5 rounded-sm" style={{ backgroundColor: item.color }} />
                        {item.label}
                    </span>
                ))}
            </div>
            <p className="text-xs text-muted-foreground">Pasa el cursor o toca una barra para ver el total y el desglose de citas.</p>
            <div className="w-full overflow-x-auto">
                <svg
                    className="h-auto min-w-[560px] w-full"
                    viewBox={`0 0 ${width} ${height}`}
                    role="group"
                    aria-label="Tendencia de citas por periodo. Cada barra se puede seleccionar para ver sus datos."
                >
                    {[0, 0.5, 1].map((fraction) => {
                        const y = padding.top + chartHeight * fraction
                        return (
                            <g key={fraction}>
                                <line x1={padding.left} x2={width - padding.right} y1={y} y2={y} className="stroke-border" strokeDasharray="4 4" />
                                <text x={padding.left - 8} y={y + 4} textAnchor="end" className="fill-muted-foreground" fontSize="10">
                                    {Math.round(maxTotal * (1 - fraction))}
                                </text>
                            </g>
                        )
                    })}
                    {rows.map((row, index) => {
                        const slotX = padding.left + index * slotWidth
                        const x = slotX + (slotWidth - barWidth) / 2
                        const barTop = padding.top + chartHeight - (row.total / maxTotal) * chartHeight
                        const isActive = activeDate === row.date
                        let stackHeight = 0
                        const bars = series.map((item) => {
                            const segmentHeight = (row[item.key] / maxTotal) * chartHeight
                            const y = padding.top + chartHeight - stackHeight - segmentHeight
                            stackHeight += segmentHeight
                            return (
                                <rect
                                    key={item.key}
                                    x={x}
                                    y={y}
                                    width={barWidth}
                                    height={Math.max(segmentHeight, row[item.key] ? 1 : 0)}
                                    rx="2"
                                    fill={item.color}
                                />
                            )
                        })

                        return (
                            <g
                                key={row.date}
                                role="button"
                                tabIndex={0}
                                aria-pressed={pinnedDate === row.date}
                                aria-label={`${formatDateLabel(row.date, interval)}: ${row.total} citas; ${row.completed} completadas, ${row.pending} pendientes y ${row.canceled} canceladas`}
                                onMouseEnter={() => setHoveredDate(row.date)}
                                onMouseLeave={() => setHoveredDate(null)}
                                onFocus={() => setHoveredDate(row.date)}
                                onBlur={() => setHoveredDate(null)}
                                onClick={() => setPinnedDate((current) => current === row.date ? null : row.date)}
                                onKeyDown={(event) => {
                                    if (event.key === "Enter" || event.key === " ") {
                                        event.preventDefault()
                                        setPinnedDate((current) => current === row.date ? null : row.date)
                                    }
                                }}
                                className="cursor-pointer outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                            >
                                <rect
                                    x={slotX}
                                    y={padding.top}
                                    width={slotWidth}
                                    height={chartHeight}
                                    fill={isActive ? "var(--accent)" : "transparent"}
                                    opacity={isActive ? 0.65 : 1}
                                />
                                {bars}
                                {index % labelEvery === 0 && (
                                    <text
                                        x={x + barWidth / 2}
                                        y={height - 12}
                                        textAnchor="middle"
                                        className="fill-muted-foreground"
                                        fontSize="10"
                                    >
                                        {formatDateLabel(row.date, interval)}
                                    </text>
                                )}
                                {isActive && (
                                    <foreignObject
                                        x={Math.max(padding.left, Math.min(width - padding.right - tooltipWidth, slotX + slotWidth / 2 - tooltipWidth / 2))}
                                        y={Math.max(2, barTop - tooltipHeight - 8)}
                                        width={tooltipWidth}
                                        height={tooltipHeight}
                                        className="pointer-events-none overflow-visible"
                                    >
                                        <div className="rounded-lg border bg-popover px-3 py-2 text-popover-foreground shadow-lg">
                                            <p className="truncate text-[11px] font-medium text-muted-foreground">{formatDateLabel(row.date, interval)}</p>
                                            <p className="text-sm font-semibold">{formatNumber(row.total)} {row.total === 1 ? "cita" : "citas"}</p>
                                            <p className="truncate text-[10px] text-muted-foreground">
                                                {row.completed} completadas · {row.pending} pendientes · {row.canceled} canceladas
                                            </p>
                                        </div>
                                    </foreignObject>
                                )}
                            </g>
                        )
                    })}
                </svg>
            </div>
        </div>
    )
}

function Filters({ filters, onApply, loading }) {
    const [draft, setDraft] = useState(filters)
    const [formError, setFormError] = useState("")

    const updateField = (field, value) => {
        setDraft((current) => ({ ...current, [field]: value }))
        setFormError("")
    }

    const handleSubmit = (event) => {
        event.preventDefault()
        if (!draft.startDate || !draft.endDate) {
            setFormError("Selecciona una fecha de inicio y una fecha de fin.")
            return
        }
        if (draft.startDate > draft.endDate) {
            setFormError("La fecha de inicio debe ser anterior o igual a la fecha de fin.")
            return
        }
        const rangeDays = Math.floor(
            (Date.parse(`${draft.endDate}T00:00:00Z`) - Date.parse(`${draft.startDate}T00:00:00Z`)) / 86400000
        ) + 1
        if (rangeDays > 366) {
            setFormError("El periodo no puede superar los 366 días.")
            return
        }
        onApply(draft)
    }

    return (
        <form onSubmit={handleSubmit} className="flex flex-col gap-3 rounded-xl border bg-card p-4 sm:flex-row sm:flex-wrap sm:items-end">
            <label className="grid w-full gap-1.5 text-sm font-medium sm:w-auto">
                Desde
                <Input
                    type="date"
                    value={draft.startDate}
                    max={draft.endDate || undefined}
                    onChange={(event) => updateField("startDate", event.target.value)}
                    required
                />
            </label>
            <label className="grid w-full gap-1.5 text-sm font-medium sm:w-auto">
                Hasta
                <Input
                    type="date"
                    value={draft.endDate}
                    min={draft.startDate || undefined}
                    onChange={(event) => updateField("endDate", event.target.value)}
                    required
                />
            </label>
            <label className="grid w-full gap-1.5 text-sm font-medium sm:w-auto">
                Agrupar por
                <select
                    value={draft.interval}
                    onChange={(event) => updateField("interval", event.target.value)}
                    className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm shadow-xs outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 sm:w-auto"
                >
                    <option value="day">Día</option>
                    <option value="week">Semana</option>
                    <option value="month">Mes</option>
                </select>
            </label>
            <Button type="submit" disabled={loading} className="w-full sm:ml-auto sm:w-auto">
                <Activity className="size-4" aria-hidden="true" />
                Aplicar filtros
            </Button>
            {formError && <p className="w-full text-sm text-destructive" role="alert">{formError}</p>}
        </form>
    )
}

function AnalyticsContent() {
    const { analytics, error, filters, loading, retry, setFilters } = useAnalytics()
    const overview = analytics?.overview
    const formatRate = (value) => `${percentFormat.format(value ?? 0)}%`

    return (
        <section className="mx-auto w-full max-w-7xl space-y-6 p-3 sm:p-6 lg:p-8">
            <header className="space-y-1">
                <p className="text-sm font-medium text-muted-foreground">Rendimiento del negocio</p>
                <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Analytics</h1>
                <p className="text-sm text-muted-foreground">Una vista clara de tus citas, servicios y equipo.</p>
            </header>

            <Filters filters={filters} onApply={setFilters} loading={loading} />

            {loading && !analytics && (
                <div className="rounded-xl border bg-card p-6 text-sm text-muted-foreground" role="status">
                    Cargando estadísticas…
                </div>
            )}

            {error && (
                <div className="flex flex-col gap-3 rounded-xl border border-destructive/40 bg-destructive/5 p-4 sm:flex-row sm:items-center sm:justify-between" role="alert">
                    <div>
                        <p className="font-medium">No se pudieron cargar las estadísticas</p>
                        <p className="mt-1 text-sm text-muted-foreground">{error}</p>
                    </div>
                    <Button type="button" variant="outline" onClick={retry} disabled={loading}>
                        <RefreshCw className="size-4" aria-hidden="true" />
                        Reintentar
                    </Button>
                </div>
            )}

            {analytics && (
                <div className="space-y-6" aria-busy={loading}>
                    {loading && <p className="text-sm text-muted-foreground" role="status">Actualizando estadísticas…</p>}
                    <div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-4">
                        <MetricCard
                            title="Citas de hoy"
                            value={formatNumber(overview.todaysAppointments)}
                            description="Citas previstas para hoy: pendientes, confirmadas y completadas. No incluye canceladas."
                            icon={CalendarCheck2}
                        />
                        <MetricCard
                            title="Citas completadas"
                            value={formatNumber(overview.completedAppointments.current)}
                            change={overview.completedAppointments.percentageChange}
                            description="Citas con estado completada dentro del rango seleccionado."
                            icon={Activity}
                        />
                        <MetricCard
                            title="Nuevos clientes"
                            value={formatNumber(overview.newClients.current)}
                            change={overview.newClients.percentageChange}
                            description="Clientes cuya primera cita no cancelada ocurrió en el rango seleccionado."
                            icon={UsersRound}
                        />
                        <MetricCard
                            title="Tasa de cancelación"
                            value={formatRate(overview.cancellationRate.current)}
                            change={overview.cancellationRate.change}
                            invertChange
                            suffix=" pp"
                            description="Porcentaje de citas canceladas sobre el total de citas del rango seleccionado."
                            icon={XCircle}
                        />
                    </div>

                    <div className="grid min-w-0 gap-4 sm:gap-6 xl:grid-cols-5">
                        <Card className="min-w-0 xl:col-span-3">
                            <CardHeader>
                                <CardTitle>Tendencia de citas</CardTitle>
                                <CardDescription>Volumen de citas por estado durante el periodo seleccionado.</CardDescription>
                            </CardHeader>
                            <CardContent>
                                <TrendChart rows={analytics.appointmentsOverTime} interval={filters.interval} />
                            </CardContent>
                        </Card>

                        <Card className="min-w-0 xl:col-span-2">
                            <CardHeader>
                                <CardTitle>Servicios más solicitados</CardTitle>
                                <CardDescription>Los cinco servicios con más citas en el periodo.</CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-5">
                                {analytics.topServices.length === 0 ? (
                                    <p className="py-10 text-center text-sm text-muted-foreground">No hay servicios reservados en este periodo.</p>
                                ) : analytics.topServices.map((service) => (
                                    <div key={service.serviceId} className="space-y-2">
                                        <div className="flex items-center justify-between gap-3 text-sm">
                                            <span className="truncate font-medium">{service.serviceName}</span>
                                            <span className="shrink-0 text-muted-foreground">{formatNumber(service.bookings)}</span>
                                        </div>
                                        <div className="h-2 overflow-hidden rounded-full bg-secondary" role="progressbar" aria-valuenow={service.percentage} aria-valuemin={0} aria-valuemax={100} aria-label={`${service.serviceName}: ${percentFormat.format(service.percentage)}%`}>
                                            <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${Math.min(100, Math.max(0, service.percentage))}%` }} />
                                        </div>
                                    </div>
                                ))}
                            </CardContent>
                        </Card>
                    </div>

                    <Card>
                        <CardHeader>
                            <CardTitle>Rendimiento del equipo</CardTitle>
                            <CardDescription>Citas asignadas, servicios realizados y ocupación por profesional.</CardDescription>
                        </CardHeader>
                        <CardContent>
                            {analytics.employees.length === 0 ? (
                                <p className="py-10 text-center text-sm text-muted-foreground">No hay profesionales para mostrar.</p>
                            ) : (
                                <>
                                    <div className="space-y-3 md:hidden">
                                        {analytics.employees.map((employee) => (
                                            <article key={employee.userId} className="rounded-lg border p-4">
                                                <h3 className="mb-3 truncate font-semibold">{employee.userName}</h3>
                                                <dl className="grid grid-cols-2 gap-x-3 gap-y-3 text-sm">
                                                    <div>
                                                        <dt className="text-xs text-muted-foreground">Citas asignadas</dt>
                                                        <dd className="font-medium">{formatNumber(employee.assignedAppointments)}</dd>
                                                    </div>
                                                    <div>
                                                        <dt className="text-xs text-muted-foreground">Completadas</dt>
                                                        <dd className="font-medium">{formatNumber(employee.completedAppointments)}</dd>
                                                    </div>
                                                    <div>
                                                        <dt className="text-xs text-muted-foreground">Servicios realizados</dt>
                                                        <dd className="font-medium">{formatNumber(employee.servicesPerformed)}</dd>
                                                    </div>
                                                    <div>
                                                        <dt className="text-xs text-muted-foreground">Cancelación</dt>
                                                        <dd className="font-medium">{formatRate(employee.cancellationRate)}</dd>
                                                    </div>
                                                    <div className="col-span-2">
                                                        <dt className="text-xs text-muted-foreground">Ocupación</dt>
                                                        <dd className="font-medium">
                                                            {employee.occupancyRate === null
                                                                ? "Sin horario disponible"
                                                                : `${formatRate(employee.occupancyRate)} · ${formatMinutes(employee.occupiedMinutes)} ocupados`}
                                                        </dd>
                                                    </div>
                                                </dl>
                                            </article>
                                        ))}
                                    </div>
                                    <div className="hidden overflow-x-auto md:block">
                                    <table className="w-full min-w-[720px] text-left text-sm">
                                        <thead>
                                            <tr className="border-b text-xs uppercase tracking-wide text-muted-foreground">
                                                <th className="pb-3 pr-4 font-medium">Profesional</th>
                                                <th className="pb-3 pr-4 font-medium">Citas</th>
                                                <th className="pb-3 pr-4 font-medium">Completadas</th>
                                                <th className="pb-3 pr-4 font-medium">Servicios</th>
                                                <th className="pb-3 pr-4 font-medium">Cancelación</th>
                                                <th className="pb-3 font-medium">Ocupación</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {analytics.employees.map((employee) => (
                                                <tr key={employee.userId} className="border-b last:border-0">
                                                    <td className="py-4 pr-4 font-medium">{employee.userName}</td>
                                                    <td className="py-4 pr-4">{formatNumber(employee.assignedAppointments)}</td>
                                                    <td className="py-4 pr-4">{formatNumber(employee.completedAppointments)}</td>
                                                    <td className="py-4 pr-4">{formatNumber(employee.servicesPerformed)}</td>
                                                    <td className="py-4 pr-4">{formatRate(employee.cancellationRate)}</td>
                                                    <td className="py-4">
                                                        {employee.occupancyRate === null
                                                            ? <span className="text-muted-foreground">Sin horario</span>
                                                            : <span>{formatRate(employee.occupancyRate)} <span className="text-xs text-muted-foreground">({formatMinutes(employee.occupiedMinutes)})</span></span>}
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                    </div>
                                </>
                            )}
                        </CardContent>
                    </Card>
                </div>
            )}
        </section>
    )
}

export default function AnalyticsDashboard() {
    return (
        <AnalyticsProvider>
            <AnalyticsContent />
        </AnalyticsProvider>
    )
}
