"use client"

import { useState } from "react"
import {
    Activity,
    ArrowDown,
    ArrowRight,
    ArrowUp,
    CalendarCheck2,
    ChevronDown,
    Clock3,
    DollarSign,
    Info,
    RefreshCw,
    UserRoundPlus,
    UsersRound,
    XCircle,
} from "lucide-react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { AnalyticsProvider } from "@/app/context/AnalyticsProvider"
import { useAnalytics } from "@/hooks/useAnalytics"

const numberFormat = new Intl.NumberFormat("es-MX")
const percentFormat = new Intl.NumberFormat("es-MX", { maximumFractionDigits: 1 })
const currencyFormat = new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN" })

function Card({ children, className = "" }) {
    return <section className={`rounded-xl border bg-card text-card-foreground shadow-sm ${className}`}>{children}</section>
}

function CardHeader({ children, className = "" }) {
    return <div className={`flex flex-col gap-1.5 p-6 ${className}`}>{children}</div>
}

function CardTitle({ children, className = "" }) {
    return <h2 className={`font-semibold leading-tight tracking-tight ${className}`}>{children}</h2>
}

function CardDescription({ children }) {
    return <p className="text-sm text-muted-foreground">{children}</p>
}

function CardContent({ children, className = "" }) {
    return <div className={`p-6 pt-0 ${className}`}>{children}</div>
}

function FormulaTip({ children }) {
    return (
        <Tooltip>
            <TooltipTrigger asChild>
                <button type="button" className="inline-flex size-6 items-center justify-center rounded-full text-muted-foreground hover:bg-accent hover:text-foreground" aria-label="Cómo se calcula">
                    <Info className="size-4" aria-hidden="true" />
                </button>
            </TooltipTrigger>
            <TooltipContent className="max-w-64 leading-relaxed">{children}</TooltipContent>
        </Tooltip>
    )
}

function formatNumber(value) {
    return numberFormat.format(value ?? 0)
}

function formatRate(value) {
    return `${percentFormat.format(value ?? 0)}%`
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
    const total = minutes || 0
    const hours = Math.floor(total / 60)
    const remaining = total % 60
    if (!hours) return `${remaining} min`
    if (!remaining) return `${hours} h`
    return `${hours} h ${remaining} min`
}

function formatFullDate(value) {
    if (!value) return "Sin visitas registradas"
    const date = new Date(value)
    return Number.isNaN(date.getTime())
        ? "Fecha no disponible"
        : new Intl.DateTimeFormat("es-MX", { dateStyle: "medium" }).format(date)
}

function toDateInput(date) {
    const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60000)
    return localDate.toISOString().slice(0, 10)
}

function getPresetDates(preset) {
    const today = new Date()
    const start = new Date(today)
    if (preset === "today") return { startDate: toDateInput(today), endDate: toDateInput(today) }
    if (preset === "last7") start.setDate(start.getDate() - 6)
    if (preset === "last30") start.setDate(start.getDate() - 29)
    if (preset === "thisMonth") start.setDate(1)
    if (preset === "previousMonth") {
        start.setMonth(start.getMonth() - 1, 1)
        const previousMonthEnd = new Date(today.getFullYear(), today.getMonth(), 0)
        return { startDate: toDateInput(start), endDate: toDateInput(previousMonthEnd) }
    }
    return { startDate: toDateInput(start), endDate: toDateInput(today) }
}

function MetricCard({
    title,
    value,
    description,
    icon: Icon,
    formula,
    change,
    previous,
    invertChange = false,
    suffix = "%",
    showChange = false,
    accent = "bg-primary",
    sparkline = [],
    sparklineColor = "var(--chart-1)",
}) {
    const improved = change === null || change === undefined
        ? null
        : invertChange ? change <= 0 : change >= 0
    const changeLabel = change === null || change === undefined
        ? (showChange ? "Sin base anterior para calcular la variación." : null)
        : `${change > 0 ? "+" : ""}${percentFormat.format(change)}${suffix} frente al periodo anterior equivalente`

    const sparkMax = Math.max(1, ...sparkline)
    const sparkPoints = sparkline.length
        ? sparkline.map((value, index) => {
            const x = sparkline.length === 1 ? 50 : (index / (sparkline.length - 1)) * 100
            const y = 28 - ((value || 0) / sparkMax) * 22
            return `${x},${y}`
        }).join(" ")
        : ""

    return (
        <Card className="relative min-w-0 overflow-hidden transition-colors hover:border-border/80">
            <div className={`absolute inset-x-0 top-0 h-[2px] ${accent}`} />
            <CardHeader className="flex-row items-start justify-between space-y-0 pb-3">
                <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-1">
                        <CardDescription>{title}</CardDescription>
                        {formula && <FormulaTip>{formula}</FormulaTip>}
                    </div>
                    <CardTitle className="break-words text-3xl sm:text-[2rem]">{value}</CardTitle>
                </div>
                <span className="shrink-0 rounded-lg border border-border/70 bg-secondary/60 p-2 text-muted-foreground">
                    <Icon className="size-5" aria-hidden="true" />
                </span>
            </CardHeader>
            <CardContent className="relative">
                {changeLabel && (
                    <span className={`inline-flex rounded-full px-2 py-1 text-xs font-medium ${improved === null ? "bg-secondary text-muted-foreground" : improved ? "bg-emerald-500/10 text-emerald-500" : "bg-red-500/10 text-red-400"}`}>
                        {changeLabel}
                    </span>
                )}
                {previous !== undefined && <p className="mt-2 text-xs text-muted-foreground">Periodo anterior: {previous}</p>}
                {description && <p className="mt-2 max-w-[38ch] text-xs leading-relaxed text-muted-foreground">{description}</p>}
                {sparkPoints && (
                    <svg className="absolute bottom-5 right-5 h-8 w-24 opacity-70" viewBox="0 0 100 30" aria-hidden="true">
                        <polyline points={sparkPoints} fill="none" stroke={sparklineColor} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                )}
            </CardContent>
        </Card>
    )
}

function TrendChart({ rows, interval, mode }) {
    const width = 760
    const height = 260
    const padding = { top: 68, right: 12, bottom: 40, left: 48 }
    const chartWidth = width - padding.left - padding.right
    const chartHeight = height - padding.top - padding.bottom
    const series = mode === "appointments"
        ? [
            { key: "completed", label: "Completadas", color: "var(--chart-2)" },
            { key: "pending", label: "Pendientes", color: "var(--chart-1)" },
            { key: "canceled", label: "Canceladas", color: "var(--chart-5)" },
        ]
        : mode === "clients"
            ? [
                { key: "newClients", label: "Nuevos", color: "var(--chart-2)" },
                { key: "returningClients", label: "Recurrentes", color: "var(--chart-1)" },
            ]
            : [{ key: "completedAppointmentValue", label: "Ingresos estimados de citas completadas", color: "var(--chart-3)" }]
    const [visibleSeries, setVisibleSeries] = useState(series.map((item) => item.key))
    const [hoveredDate, setHoveredDate] = useState(null)
    const [pinnedDate, setPinnedDate] = useState(null)
    const activeDate = hoveredDate || pinnedDate
    const selectedSeries = series.filter((item) => visibleSeries.includes(item.key))
    const maxValue = Math.max(1, ...rows.map((row) => selectedSeries.reduce((sum, item) => sum + (row[item.key] || 0), 0)))
    const slotWidth = rows.length ? chartWidth / rows.length : chartWidth
    const barWidth = Math.max(2, Math.min(18, slotWidth * 0.62))
    const labelEvery = Math.max(1, Math.ceil(rows.length / 7))
    const tooltipWidth = 172
    const tooltipHeight = mode === "appointments" ? 64 : 48
    const formatValue = (value) => mode === "recordedValue" ? currencyFormat.format(value || 0) : formatNumber(value)

    const hasData = rows.some((row) => series.some((item) => (row[item.key] || 0) > 0))
    if (!rows.length || !hasData) {
        const emptyMessage = mode === "appointments"
            ? "No hay citas en el periodo seleccionado."
            : mode === "clients"
                ? "No hay clientes con actividad en el periodo seleccionado."
                : "No hay importes registrados en citas completadas en este periodo."
        return <p className="py-16 text-center text-sm text-muted-foreground">{emptyMessage}</p>
    }

    return (
        <div className="space-y-4">
            <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-muted-foreground" aria-label="Leyenda interactiva">
                {series.map((item) => (
                    <button
                        key={item.key}
                        type="button"
                        aria-pressed={visibleSeries.includes(item.key)}
                        onClick={() => setVisibleSeries((current) => current.includes(item.key)
                            ? current.filter((key) => key !== item.key)
                            : [...current, item.key])}
                        className={`inline-flex items-center gap-2 rounded-sm ${visibleSeries.includes(item.key) ? "" : "opacity-40"}`}
                    >
                        <span className="size-2.5 rounded-sm" style={{ backgroundColor: item.color }} />
                        {item.label}
                    </button>
                ))}
            </div>
            <p className="text-xs text-muted-foreground">Pasa el cursor, toca o enfoca una barra para ver el detalle del periodo.</p>
            <div className="w-full overflow-x-auto">
                <svg className="h-auto min-w-[560px] w-full" viewBox={`0 0 ${width} ${height}`} role="group" aria-label="Tendencia por periodo">
                    {[0, 0.5, 1].map((fraction) => {
                        const y = padding.top + chartHeight * fraction
                        const value = Math.round(maxValue * (1 - fraction))
                        return (
                            <g key={fraction}>
                                <line x1={padding.left} x2={width - padding.right} y1={y} y2={y} className="stroke-border" strokeDasharray="4 4" />
                                <text x={padding.left - 8} y={y + 4} textAnchor="end" className="fill-muted-foreground" fontSize="10">
                                    {mode === "recordedValue" ? currencyFormat.format(value) : formatNumber(value)}
                                </text>
                            </g>
                        )
                    })}
                    {rows.map((row, index) => {
                        const slotX = padding.left + index * slotWidth
                        const x = slotX + (slotWidth - barWidth) / 2
                        const rowTotal = selectedSeries.reduce((sum, item) => sum + (row[item.key] || 0), 0)
                        const barTop = padding.top + chartHeight - (rowTotal / maxValue) * chartHeight
                        const isActive = activeDate === row.date
                        let stackHeight = 0
                        const bars = selectedSeries.map((item) => {
                            const value = row[item.key] || 0
                            const segmentHeight = (value / maxValue) * chartHeight
                            const y = padding.top + chartHeight - stackHeight - segmentHeight
                            stackHeight += segmentHeight
                            return <rect key={item.key} x={x} y={y} width={barWidth} height={Math.max(segmentHeight, value ? 1 : 0)} rx="2" fill={item.color} />
                        })
                        return (
                            <g
                                key={row.date}
                                role="button"
                                tabIndex={0}
                                aria-pressed={pinnedDate === row.date}
                                aria-label={`${formatDateLabel(row.date, interval)}: ${formatValue(rowTotal)}${mode === "appointments" ? " citas" : ""}`}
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
                                <rect x={slotX} y={padding.top} width={slotWidth} height={chartHeight} fill={isActive ? "var(--accent)" : "transparent"} opacity={isActive ? 0.65 : 1} />
                                {bars}
                                {index % labelEvery === 0 && (
                                    <text x={x + barWidth / 2} y={height - 12} textAnchor="middle" className="fill-muted-foreground" fontSize="10">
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
                                            <p className="text-sm font-semibold">{formatValue(rowTotal)}{mode === "appointments" ? (rowTotal === 1 ? " cita" : " citas") : mode === "clients" ? " clientes" : ""}</p>
                                            <p className="truncate text-[10px] text-muted-foreground">
                                                {selectedSeries.map((item) => `${item.label}: ${formatValue(row[item.key])}`).join(" · ")}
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
    const [selectedPreset, setSelectedPreset] = useState("last30")
    const updateField = (field, value) => {
        setDraft((current) => ({ ...current, [field]: value }))
        setSelectedPreset("custom")
        setFormError("")
    }
    const applyPreset = (preset) => {
        setSelectedPreset(preset)
        if (preset !== "custom") setDraft((current) => ({ ...current, ...getPresetDates(preset) }))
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
        const rangeDays = Math.floor((Date.parse(`${draft.endDate}T00:00:00Z`) - Date.parse(`${draft.startDate}T00:00:00Z`)) / 86400000) + 1
        if (rangeDays > 366) {
            setFormError("El periodo no puede superar los 366 días.")
            return
        }
        onApply({ ...draft, inactiveDays: filters.inactiveDays || 45 })
    }

    return (
        <form onSubmit={handleSubmit} className="flex flex-col gap-3 rounded-xl border border-border/70 bg-card/80 p-3 backdrop-blur sm:flex-row sm:flex-wrap sm:items-end">
            <div className="flex w-full gap-2 overflow-x-auto pb-1 sm:flex-nowrap" role="group" aria-label="Periodos rápidos">
                {[
                    ["today", "Hoy"],
                    ["last7", "Últimos 7 días"],
                    ["last30", "Últimos 30 días"],
                    ["thisMonth", "Este mes"],
                    ["previousMonth", "Mes anterior"],
                    ["custom", "Personalizado"],
                ].map(([preset, label]) => (
                    <Button key={preset} type="button" size="sm" variant={selectedPreset === preset ? "secondary" : "outline"} onClick={() => applyPreset(preset)} aria-pressed={selectedPreset === preset}>
                        {label}
                    </Button>
                ))}
            </div>
            <label className="grid w-full gap-1.5 text-sm font-medium sm:w-auto">
                Desde
                <Input type="date" value={draft.startDate} max={draft.endDate || undefined} onChange={(event) => updateField("startDate", event.target.value)} required />
            </label>
            <label className="grid w-full gap-1.5 text-sm font-medium sm:w-auto">
                Hasta
                <Input type="date" value={draft.endDate} min={draft.startDate || undefined} onChange={(event) => updateField("endDate", event.target.value)} required />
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

function LoadingSkeleton() {
    return (
        <div className="space-y-6" role="status" aria-label="Cargando Analytics">
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
                {Array.from({ length: 4 }).map((_, index) => (
                    <Card key={index} className="p-5">
                        <Skeleton className="mb-4 h-4 w-28" />
                        <Skeleton className="mb-3 h-8 w-36" />
                        <Skeleton className="h-3 w-full max-w-48" />
                    </Card>
                ))}
            </div>
            <div className="grid gap-4 xl:grid-cols-5">
                <Card className="space-y-4 p-6 xl:col-span-3">
                    <Skeleton className="h-5 w-48" /><Skeleton className="h-64 w-full" />
                </Card>
                <Card className="space-y-4 p-6 xl:col-span-2">
                    <Skeleton className="h-5 w-40" />
                    {Array.from({ length: 4 }).map((_, index) => <Skeleton key={index} className="h-12 w-full" />)}
                </Card>
            </div>
            <Card className="space-y-4 p-6"><Skeleton className="h-5 w-48" /><Skeleton className="h-48 w-full" /></Card>
            <span className="sr-only">Cargando estadísticas…</span>
        </div>
    )
}

function ServicePanel({ services }) {
    const [mode, setMode] = useState("popularity")
    const [showAll, setShowAll] = useState(false)
    const sortedServices = services
        .filter((service) => mode === "completed" ? service.completedBookings > 0 : service.bookings > 0)
        .sort((a, b) => (
        mode === "completed" ? b.completedBookings - a.completedBookings || b.bookings - a.bookings : b.bookings - a.bookings
        ))
    const visibleServices = showAll ? sortedServices : sortedServices.slice(0, 5)
    const maximum = Math.max(1, ...sortedServices.map((service) => mode === "completed" ? service.completedBookings : service.bookings))

    return (
        <Card className="min-w-0 xl:col-span-2">
            <CardHeader>
                <CardTitle>Servicios</CardTitle>
                <CardDescription>Demanda y citas completadas del periodo seleccionado.</CardDescription>
                <div className="flex flex-wrap gap-2 pt-2">
                    <Button type="button" size="sm" variant={mode === "popularity" ? "secondary" : "outline"} onClick={() => setMode("popularity")}>Más solicitados</Button>
                    <Button type="button" size="sm" variant={mode === "completed" ? "secondary" : "outline"} onClick={() => setMode("completed")}>Más completados</Button>
                    <Tooltip>
                        <TooltipTrigger asChild>
                            <span><Button type="button" size="sm" variant="outline" disabled>Mayores ingresos</Button></span>
                        </TooltipTrigger>
                        <TooltipContent>Se requieren pagos confirmados para comparar ingresos por servicio.</TooltipContent>
                    </Tooltip>
                </div>
            </CardHeader>
            <CardContent className="space-y-5">
                {!services.length ? (
                    <p className="py-8 text-center text-sm text-muted-foreground">No hay servicios reservados en este periodo.</p>
                ) : (
                    <>
                        <p className="text-xs text-muted-foreground">
                            {mode === "popularity"
                                ? "La participación se calcula sobre las reservas no canceladas."
                                : "Se ordenan por citas completadas. No se muestran ingresos sin datos de pagos verificables."}
                        </p>
                        {visibleServices.map((service) => {
                            const value = mode === "completed" ? service.completedBookings : service.bookings
                            const comparison = service.bookingComparison
                            return (
                                <div key={service.serviceId} className="space-y-2">
                                    <div className="flex items-start justify-between gap-3 text-sm">
                                        <span className="min-w-0 truncate font-medium">{service.serviceName}</span>
                                        <span className="shrink-0 text-muted-foreground">{formatNumber(value)} {mode === "completed" ? "completadas" : "reservas"}</span>
                                    </div>
                                    <div className="h-2 overflow-hidden rounded-full bg-secondary" role="progressbar" aria-valuenow={Math.round((value / maximum) * 100)} aria-valuemin={0} aria-valuemax={100} aria-label={`${service.serviceName}: ${formatNumber(value)}`}>
                                        <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${(value / maximum) * 100}%` }} />
                                    </div>
                                    <div className="flex flex-wrap justify-between gap-2 text-xs text-muted-foreground">
                                        {mode === "popularity" && <span>{percentFormat.format(service.percentage)}% de las reservas</span>}
                                        {mode === "completed" ? null : comparison?.percentageChange === null
                                            ? <span>Sin reservas en el periodo anterior para comparar</span>
                                            : comparison && <span>{comparison.change > 0 ? "+" : ""}{formatNumber(comparison.change)} vs. periodo anterior</span>}
                                    </div>
                                </div>
                            )
                        })}
                        {sortedServices.length > 5 && (
                            <Button type="button" variant="ghost" size="sm" className="w-full" onClick={() => setShowAll((value) => !value)}>
                                {showAll ? "Mostrar menos" : `Ver los ${formatNumber(sortedServices.length)} servicios`}
                            </Button>
                        )}
                    </>
                )}
            </CardContent>
        </Card>
    )
}

function ClientsPanel({ clients, inactiveDays, onInactiveDaysChange }) {
    const newCount = clients.newClients.current
    const returningCount = clients.returningClients.current
    const clientTotal = Math.max(1, clients.totalUniqueClients.current)
    const listedInactive = clients.inactiveClientsList || []
    const newPercent = clientTotal > 0 ? (newCount / clientTotal) * 100 : 0
    const returningPercent = clientTotal > 0 ? (returningCount / clientTotal) * 100 : 0
    const donutBackground = clientTotal > 1
        ? `conic-gradient(var(--chart-4) 0 ${newPercent}%, var(--chart-1) ${newPercent}% ${newPercent + returningPercent}%, var(--secondary) ${newPercent + returningPercent}% 100%)`
        : "conic-gradient(var(--secondary) 0 100%)"

    return (
        <Card className="min-w-0">
            <CardHeader>
                <CardTitle>Clientes y fidelización</CardTitle>
                <CardDescription>Actividad basada en citas válidas; las canceladas no cuentan como visitas.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
                {!clients.totalUniqueClients.current && (
                    <p className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
                        No hay clientes con citas válidas en este periodo. Las métricas de fidelización aparecerán cuando exista actividad.
                    </p>
                )}
                <div className="grid items-center gap-5 sm:grid-cols-[180px_1fr]">
                    <div className="relative mx-auto size-40 rounded-full" style={{ background: donutBackground }} role="img" aria-label={`${formatNumber(newCount)} nuevos y ${formatNumber(returningCount)} recurrentes`}>
                        <div className="absolute inset-[18px] flex flex-col items-center justify-center rounded-full bg-card">
                            <strong className="text-3xl">{formatNumber(clients.totalUniqueClients.current)}</strong>
                            <span className="text-xs text-muted-foreground">clientes únicos</span>
                        </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                        <div className="rounded-lg border p-3">
                            <div className="flex items-center gap-2 text-xs text-muted-foreground"><span className="size-2 rounded-full" style={{ background: "var(--chart-4)" }} />Nuevos</div>
                            <p className="mt-1 text-xl font-semibold">{formatNumber(newCount)}</p>
                            <p className="text-xs text-muted-foreground">{percentFormat.format(newPercent)}%</p>
                        </div>
                        <div className="rounded-lg border p-3">
                            <div className="flex items-center gap-2 text-xs text-muted-foreground"><span className="size-2 rounded-full" style={{ background: "var(--chart-1)" }} />Recurrentes</div>
                            <p className="mt-1 text-xl font-semibold">{formatNumber(returningCount)}</p>
                            <p className="text-xs text-muted-foreground">{percentFormat.format(returningPercent)}%</p>
                        </div>
                    </div>
                </div>
                <div className="grid grid-cols-3 gap-2 border-t pt-4">
                    <div><p className="text-xs text-muted-foreground">Retención</p><p className="mt-1 text-lg font-semibold">{formatRate(clients.retentionRate.current)}</p></div>
                    <div><p className="text-xs text-muted-foreground">Visitas / cliente</p><p className="mt-1 text-lg font-semibold">{percentFormat.format(clients.averageVisitsPerClient.current)}</p></div>
                    <div><p className="text-xs text-muted-foreground">Inactivos</p><p className="mt-1 text-lg font-semibold">{formatNumber(clients.inactiveClients.current)}</p></div>
                </div>
                <div className="border-t pt-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <div><p className="font-medium">Clientes inactivos</p><p className="text-xs text-muted-foreground">Última cita válida hace al menos:</p></div>
                        <select value={inactiveDays} onChange={(event) => onInactiveDaysChange(Number(event.target.value))} className="h-9 rounded-md border border-input bg-background px-3 text-sm" aria-label="Umbral de inactividad en días">
                            {[30, 45, 60].map((days) => <option key={days} value={days}>{days} días</option>)}
                        </select>
                    </div>
                    <p className="mt-2 text-2xl font-semibold">{formatNumber(clients.inactiveClients.current)}</p>
                    {listedInactive.length > 0 && (
                        <ul className="mt-3 space-y-2">
                            {listedInactive.slice(0, 5).map((client) => (
                                <li key={client.businessClientId} className="flex items-center justify-between gap-3 text-sm">
                                    <span className="min-w-0 truncate">{client.name}<span className="block text-xs text-muted-foreground">{formatFullDate(client.lastVisit)}</span></span>
                                    <span className="shrink-0 text-xs text-muted-foreground">{formatNumber(client.daysSinceLastVisit)} días</span>
                                </li>
                            ))}
                        </ul>
                    )}
                    <Link href="/main/clients" className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline">
                        Consultar clientes en el CRM <ArrowRight className="size-4" aria-hidden="true" />
                    </Link>
                </div>
            </CardContent>
        </Card>
    )
}

const dayLabels = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"]

function DemandHeatmap({ demand }) {
    const [mode, setMode] = useState("occupancy")
    const slots = demand.slots || []
    const hours = Array.isArray(demand.openHours) && demand.openHours.length
        ? demand.openHours.map(Number).sort((a, b) => a - b)
        : [...new Set(
            slots
                .filter((slot) => slot.availableMinutes > 0)
                .map((slot) => Number(slot.timeSlot.slice(0, 2)))
        )].sort((a, b) => a - b)
    const dataByDayAndHour = new Map(slots.map((slot) => [`${slot.dayIndex}-${slot.timeSlot.slice(0, 2)}`, slot]))
    const maxAppointments = Math.max(1, ...slots.map((slot) => slot.appointments))
    const busiestSlot = slots.filter((slot) => slot.availableMinutes > 0).sort((a, b) => (b.occupancyRate || 0) - (a.occupancyRate || 0))[0]
    const availableSlots = slots.filter((slot) => slot.availableMinutes > 0)
    const dayTotals = dayLabels.map((label, dayIndex) => {
        const daySlots = availableSlots.filter((slot) => slot.dayIndex === dayIndex)
        const occupied = daySlots.reduce((sum, slot) => sum + slot.occupiedMinutes, 0)
        const available = daySlots.reduce((sum, slot) => sum + slot.availableMinutes, 0)
        return { label, occupied, available, rate: available ? (occupied / available) * 100 : null }
    }).filter((day) => day.available > 0)
    const busiestDay = [...dayTotals].sort((a, b) => (b.rate || 0) - (a.rate || 0))[0]
    const lowestSlot = [...availableSlots].sort((a, b) => (a.occupancyRate || 0) - (b.occupancyRate || 0))[0]
    const peakHour = [...availableSlots].sort((a, b) => b.appointments - a.appointments)[0]

    return (
        <Card className="min-w-0">
            <CardHeader>
                <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1"><CardTitle>Horarios y demanda</CardTitle><CardDescription>Disponibilidad y ocupación por día y hora de inicio.</CardDescription></div>
                    <div className="flex gap-2">
                        <Button type="button" size="sm" variant={mode === "occupancy" ? "secondary" : "outline"} onClick={() => setMode("occupancy")}>Ocupación</Button>
                        <Button type="button" size="sm" variant={mode === "appointments" ? "secondary" : "outline"} onClick={() => setMode("appointments")}>Citas</Button>
                    </div>
                </div>
            </CardHeader>
            <CardContent className="space-y-4">
                {!slots.length || !slots.some((slot) => slot.availableMinutes > 0 || slot.appointments > 0)
                    ? <p className="py-8 text-center text-sm text-muted-foreground">No hay horarios disponibles ni citas registradas para analizar en este periodo.</p>
                    : (
                    <>
                        <div className="overflow-x-auto">
                            <table className="w-full min-w-[610px] border-separate border-spacing-1 text-center text-xs">
                                <thead><tr><th className="p-2 text-left font-medium text-muted-foreground">Hora</th>{dayLabels.map((label) => <th key={label} className="p-2 font-medium text-muted-foreground">{label}</th>)}</tr></thead>
                                <tbody>
                                    {hours.map((hour) => (
                                        <tr key={hour}>
                                            <th className="whitespace-nowrap p-2 text-left font-medium text-muted-foreground">{String(hour).padStart(2, "0")}:00</th>
                                            {dayLabels.map((label, dayIndex) => {
                                                const hourKey = String(hour).padStart(2, "0")
                                                const slot = dataByDayAndHour.get(`${dayIndex}-${hourKey}`)
                                                const hasAvailability = (slot?.availableMinutes || 0) > 0
                                                const intensity = mode === "occupancy"
                                                    ? Math.max(0, Math.min(1, (slot?.occupancyRate || 0) / 100))
                                                    : Math.max(0, Math.min(1, (slot?.appointments || 0) / maxAppointments))
                                                const displayValue = mode === "occupancy"
                                                    ? (hasAvailability ? formatRate(slot.occupancyRate) : "—")
                                                    : formatNumber(slot?.appointments || 0)
                                                const details = slot
                                                    ? `${label} ${hourKey}:00 · ${slot.appointments} citas · ${formatMinutes(slot.occupiedMinutes)} ocupados · ${formatMinutes(slot.availableMinutes)} disponibles${slot.occupancyRate === null ? "" : ` · ${formatRate(slot.occupancyRate)} ocupación`}`
                                                    : "Sin datos para esta franja"
                                                return (
                                                    <td key={dayIndex}>
                                                        <Tooltip>
                                                            <TooltipTrigger asChild>
                                                                <button
                                                                    type="button"
                                                                    className={`h-9 w-full rounded-sm border border-border/60 px-1 text-[10px] font-medium focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring ${hasAvailability ? "" : "bg-muted/40 text-muted-foreground"}`}
                                                                    style={hasAvailability ? {
                                                                        backgroundColor: `color-mix(in oklch, var(--primary) ${Math.round(18 + intensity * 82)}%, var(--secondary))`,
                                                                        color: intensity > 0.55 ? "var(--primary-foreground)" : "var(--foreground)",
                                                                    } : undefined}
                                                                    aria-label={details}
                                                                >
                                                                    {displayValue}
                                                                </button>
                                                            </TooltipTrigger>
                                                            <TooltipContent className="max-w-64">{details}</TooltipContent>
                                                        </Tooltip>
                                                    </td>
                                                )
                                            })}
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                            <div className="rounded-lg border p-3">
                                <p className="text-xs text-muted-foreground">Día más ocupado</p>
                                <p className="mt-1 font-semibold">{busiestDay ? `${busiestDay.label} · ${formatRate(busiestDay.rate)}` : "Sin datos"}</p>
                            </div>
                            <div className="rounded-lg border p-3">
                                <p className="text-xs text-muted-foreground">Hora pico</p>
                                <p className="mt-1 font-semibold">{peakHour?.appointments ? `${peakHour.timeSlot} · ${formatNumber(peakHour.appointments)} citas` : "Sin citas"}</p>
                            </div>
                            <div className="rounded-lg border p-3">
                                <p className="text-xs text-muted-foreground">Menor demanda</p>
                                <p className="mt-1 font-semibold">{lowestSlot ? `${dayLabels[lowestSlot.dayIndex]} · ${lowestSlot.timeSlot}` : "Sin datos"}</p>
                            </div>
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                            <span>La intensidad representa {mode === "occupancy" ? "ocupación (puede superar 100% si hay conflictos)" : "cantidad de citas"}.</span>
                            {busiestSlot && <span>Mayor ocupación: {dayLabels[busiestSlot.dayIndex]} {busiestSlot.timeSlot}, {formatRate(busiestSlot.occupancyRate)}</span>}
                        </div>
                        {(demand.overlappingAssignedMinutes > 0 || demand.occupiedBeyondAvailabilityMinutes > 0) && (
                            <p className="rounded-md border border-amber-500/30 bg-amber-500/5 p-3 text-xs text-muted-foreground" role="status">
                                Se detectaron {formatMinutes(demand.overlappingAssignedMinutes)} de asignaciones superpuestas y {formatMinutes(demand.occupiedBeyondAvailabilityMinutes)} de ocupación fuera del horario disponible. Estos conflictos se informan y no se limitan artificialmente.
                            </p>
                        )}
                        {demand.dataCoverage?.message && <p className="text-xs text-muted-foreground">{demand.dataCoverage.message}</p>}
                    </>
                )}
            </CardContent>
        </Card>
    )
}

function OpportunityPanel({ overview, clients, demand, services, filters }) {
    const opportunities = []
    const appointmentCount = overview.totalAppointments.current
    if (appointmentCount >= 10 && overview.cancellationRate.change >= 5) {
        opportunities.push({
            title: "Cancelaciones en aumento",
            text: `La tasa de cancelación aumentó ${percentFormat.format(overview.cancellationRate.change)} puntos porcentuales frente al periodo anterior.`,
            href: "/main/appointments",
            action: "Revisar citas",
            icon: XCircle,
        })
    }
    if (clients.inactiveClients.current >= 5) {
        opportunities.push({
            title: "Clientes que podrías recuperar",
            text: `${formatNumber(clients.inactiveClients.current)} clientes no han tenido una cita válida en ${clients.inactiveThresholdDays} días o más.`,
            href: "/main/clients",
            action: "Consultar en CRM",
            icon: UsersRound,
        })
    }
    const leadingService = services.filter((service) => service.bookings >= 5).sort((a, b) => b.percentage - a.percentage)[0]
    if (leadingService && leadingService.percentage >= 50) {
        opportunities.push({
            title: "Servicio con alta demanda",
            text: `${leadingService.serviceName} representa ${percentFormat.format(leadingService.percentage)}% de las reservas no canceladas del periodo.`,
            href: "/main/services",
            action: "Ver servicios",
            icon: Activity,
        })
    }
    const availableSlots = (demand.slots || []).filter((slot) => slot.availableMinutes >= 240 && slot.occupancyRate !== null)
    const availableMinutes = availableSlots.reduce((sum, slot) => sum + slot.availableMinutes, 0)
    const averageOccupancy = availableMinutes
        ? availableSlots.reduce((sum, slot) => sum + slot.occupancyRate * slot.availableMinutes, 0) / availableMinutes
        : null
    const underusedSlot = averageOccupancy === null
        ? null
        : [...availableSlots].filter((slot) => slot.occupancyRate <= averageOccupancy - 20).sort((a, b) => a.occupancyRate - b.occupancyRate)[0]
    if (underusedSlot && appointmentCount >= 10) {
        opportunities.push({
            title: "Capacidad disponible",
            text: `${dayLabels[underusedSlot.dayIndex]} a las ${underusedSlot.timeSlot} tuvo ${formatRate(underusedSlot.occupancyRate)}, por debajo del promedio ponderado de ${formatRate(averageOccupancy)}.`,
            href: "/main/calendar",
            action: "Ver calendario",
            icon: Clock3,
        })
    }
    const nearCapacitySlot = [...availableSlots]
        .filter((slot) => slot.occupancyRate >= 90 && slot.appointments >= 5)
        .sort((a, b) => b.occupancyRate - a.occupancyRate)[0]
    if (nearCapacitySlot) {
        opportunities.push({
            title: "Horario con alta ocupación",
            text: `${dayLabels[nearCapacitySlot.dayIndex]} a las ${nearCapacitySlot.timeSlot} alcanzó ${formatRate(nearCapacitySlot.occupancyRate)} de ocupación. Revisa si conviene ampliar la disponibilidad.`,
            href: "/main/profesionals",
            action: "Revisar equipo",
            icon: Clock3,
        })
    }
    const periodLabel = `${filters.startDate} – ${filters.endDate}`
    const visibleOpportunities = opportunities.slice(0, 3)

    return (
        <Card>
            <CardHeader><CardTitle>Oportunidades para tu negocio</CardTitle><CardDescription>Señales automáticas basadas en los datos del {periodLabel}.</CardDescription></CardHeader>
            <CardContent>
                {visibleOpportunities.length ? (
                    <div className="grid gap-3 lg:grid-cols-3">
                        {visibleOpportunities.map((item) => {
                            const Icon = item.icon
                            return (
                                <article key={item.title} className="flex min-w-0 gap-3 rounded-lg border p-4">
                                    <span className="mt-0.5 rounded-md bg-secondary p-2 text-muted-foreground"><Icon className="size-4" aria-hidden="true" /></span>
                                    <div className="min-w-0">
                                        <h3 className="font-medium">{item.title}</h3>
                                        <p className="mt-1 text-sm text-muted-foreground">{item.text}</p>
                                        <Link href={item.href} className="mt-2 inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline">{item.action} <ArrowRight className="size-4" aria-hidden="true" /></Link>
                                    </div>
                                </article>
                            )
                        })}
                    </div>
                ) : <p className="py-4 text-sm text-muted-foreground">No hay recomendaciones con suficiente evidencia para este periodo.</p>}
            </CardContent>
        </Card>
    )
}

function SortableHeader({ label, sortKey, currentSort, onSort }) {
    const selected = currentSort.key === sortKey
    const SortIcon = selected ? (currentSort.direction === "asc" ? ArrowUp : ArrowDown) : null
    return (
        <th className="pb-3 pr-4 text-left font-medium">
            <button type="button" onClick={() => onSort(sortKey)} className="inline-flex items-center gap-1 hover:text-foreground">
                {label}{SortIcon && <SortIcon className="size-3" aria-hidden="true" />}
            </button>
        </th>
    )
}

function EmployeeDetails({ employee }) {
    const comparison = employee.previousPeriodComparison?.completedAppointments
    return (
        <dl className="grid gap-3 rounded-lg bg-muted/40 p-4 text-sm sm:grid-cols-2 lg:grid-cols-4">
            <div><dt className="text-xs text-muted-foreground">Servicios realizados</dt><dd className="font-medium">{formatNumber(employee.servicesPerformed)}</dd></div>
            <div><dt className="text-xs text-muted-foreground">Minutos ocupados</dt><dd className="font-medium">{formatMinutes(employee.occupiedMinutes)}</dd></div>
            <div><dt className="text-xs text-muted-foreground">Horario disponible</dt><dd className="font-medium">{formatMinutes(employee.availableWorkingMinutes)}</dd></div>
            <div><dt className="text-xs text-muted-foreground">Ingresos / ticket promedio</dt><dd className="font-medium">No disponible sin pagos confirmados</dd></div>
            <div className="sm:col-span-2 lg:col-span-4">
                <dt className="text-xs text-muted-foreground">Citas completadas vs. periodo anterior</dt>
                <dd className="font-medium">
                    {comparison?.percentageChange === null || comparison?.percentageChange === undefined
                        ? "Sin valor anterior para calcular la variación."
                        : `${comparison.percentageChange > 0 ? "+" : ""}${percentFormat.format(comparison.percentageChange)}% · ${formatNumber(comparison.current)} actuales frente a ${formatNumber(comparison.previous)} anteriores`}
                </dd>
            </div>
        </dl>
    )
}

function AnalyticsContent() {
    const { analytics, error, filters, loading, retry, setFilters } = useAnalytics()
    const [trendMode, setTrendMode] = useState("appointments")
    const [employeeSort, setEmployeeSort] = useState({ key: "assignedAppointments", direction: "desc" })
    const [expandedEmployeeId, setExpandedEmployeeId] = useState(null)
    const overview = analytics?.overview
    const changeSort = (key) => setEmployeeSort((current) => ({
        key,
        direction: current.key === key && current.direction === "desc" ? "asc" : "desc",
    }))
    const employees = [...(analytics?.employees || [])].sort((a, b) => {
        const left = a[employeeSort.key]
        const right = b[employeeSort.key]
        if ((left === null || left === undefined) && (right === null || right === undefined)) return 0
        if (left === null || left === undefined) return 1
        if (right === null || right === undefined) return -1
        const comparison = typeof left === "string" ? left.localeCompare(right) : left - right
        return employeeSort.direction === "asc" ? comparison : -comparison
    })

    return (
        <section className="mx-auto w-full max-w-7xl space-y-6 p-3 sm:p-6 lg:p-8">
            <header className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
                <div className="space-y-1">
                    <p className="text-sm font-medium text-muted-foreground">Rendimiento del negocio</p>
                    <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Analytics</h1>
                    <p className="text-sm text-muted-foreground">Observa cómo evoluciona tu negocio y dónde conviene actuar.</p>
                </div>
                <p className="text-xs text-muted-foreground">{filters.startDate} – {filters.endDate}</p>
            </header>

            <Filters filters={filters} onApply={setFilters} loading={loading} />

            {loading && !analytics && <LoadingSkeleton />}
            {error && (
                <div className="flex flex-col gap-3 rounded-xl border border-destructive/40 bg-destructive/5 p-4 sm:flex-row sm:items-center sm:justify-between" role="alert">
                    <div><p className="font-medium">No se pudieron cargar las estadísticas</p><p className="mt-1 text-sm text-muted-foreground">{error}</p></div>
                    <Button type="button" variant="outline" onClick={retry} disabled={loading}><RefreshCw className="size-4" aria-hidden="true" />Reintentar</Button>
                </div>
            )}

            {analytics && (
                <div className="space-y-6" aria-busy={loading}>
                    {loading && <p className="text-sm text-muted-foreground" role="status">Actualizando estadísticas…</p>}
                    <div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-4">
                        <MetricCard
                            title="Ingresos estimados"
                            value={currencyFormat.format(overview.totalRevenue?.current ?? 0)}
                            change={overview.revenueComparison?.percentageChange}
                            previous={currencyFormat.format(overview.revenueComparison?.previous ?? 0)}
                            showChange
                            description="Importe registrado en citas completadas. No incluye cobros confirmados."
                            formula="Suma del importe almacenado en las citas con estado COMPLETED. Es una estimación temporal, no dinero cobrado."
                            icon={DollarSign}
                            accent="bg-emerald-500"
                            sparklineColor="oklch(0.696 0.17 162.48)"
                            sparkline={(analytics.appointmentsOverTime || []).map((row) => row.completedAppointmentValue || 0)}
                        />
                        <MetricCard
                            title="Citas completadas"
                            value={formatNumber(overview.completedAppointmentsCount.current)}
                            change={overview.completedAppointmentsCount.percentageChange}
                            previous={formatNumber(overview.completedAppointmentsCount.previous)}
                            showChange
                            description="Citas con estado completada dentro del periodo seleccionado."
                            formula="Conteo de citas con estado COMPLETED. La variación compara periodos de igual duración."
                            icon={Activity}
                            accent="bg-blue-500"
                            sparklineColor="oklch(0.488 0.243 264.376)"
                            sparkline={(analytics.appointmentsOverTime || []).map((row) => row.completed || 0)}
                        />
                        <MetricCard
                            title="Clientes nuevos"
                            value={formatNumber(overview.newClients.current)}
                            change={overview.newClients.percentageChange}
                            previous={formatNumber(overview.newClients.previous)}
                            showChange
                            description="Clientes cuya primera cita válida ocurrió en el periodo."
                            formula="Primera cita no cancelada del cliente dentro del rango seleccionado."
                            icon={UserRoundPlus}
                            accent="bg-violet-500"
                            sparklineColor="oklch(0.627 0.265 303.9)"
                            sparkline={(analytics.appointmentsOverTime || []).map((row) => row.newClients || 0)}
                        />
                        <MetricCard
                            title="Ticket promedio"
                            value={overview.averageTicket ? currencyFormat.format(overview.averageTicket.current) : "No disponible"}
                            change={overview.averageTicket?.percentageChange}
                            previous={overview.averageTicket ? currencyFormat.format(overview.averageTicket.previous) : undefined}
                            showChange
                            description="Promedio estimado por cita completada. No representa cobros confirmados."
                            formula="Suma del importe registrado en citas completadas dividida entre esas citas. Mientras no existan pagos, es una estimación."
                            icon={DollarSign}
                            accent="bg-amber-500"
                            sparklineColor="oklch(0.769 0.188 70.08)"
                        />
                    </div>

                    <div className="flex items-start gap-2 rounded-lg border border-amber-500/25 bg-amber-500/5 px-4 py-3 text-xs leading-relaxed text-muted-foreground" role="note">
                        <Info className="mt-0.5 size-4 shrink-0 text-amber-500" aria-hidden="true" />
                        <p>
                            <strong className="text-foreground">Estos ingresos son una estimación temporal.</strong>{" "}
                            Se calculan con el importe registrado en las citas completadas y no representan pagos ni cobros confirmados desde Aera.
                        </p>
                    </div>

                    <section aria-label="Actividad operativa del periodo">
                        <div className="mb-3"><h2 className="font-semibold">Actividad operativa</h2><p className="text-sm text-muted-foreground">Métricas del periodo, separadas de la actividad de hoy.</p></div>
                        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                            <Card className="p-4">
                                <div className="flex items-center gap-2 text-sm text-muted-foreground"><CalendarCheck2 className="size-4" /> Citas de hoy</div>
                                <p className="mt-2 text-xl font-semibold">{formatNumber(overview.todaysAppointments)}</p>
                                <p className="mt-1 text-xs text-muted-foreground">Pendientes, confirmadas y completadas; no incluye canceladas.</p>
                            </Card>
                            <Card className="p-4">
                                <div className="flex items-center gap-2 text-sm text-muted-foreground"><XCircle className="size-4" /> Tasa de cancelación</div>
                                <p className="mt-2 text-xl font-semibold">{formatRate(overview.cancellationRate.current)}</p>
                                <p className={`mt-1 text-xs ${overview.cancellationRate.change < 0 ? "text-emerald-600 dark:text-emerald-400" : overview.cancellationRate.change > 0 ? "text-destructive" : "text-muted-foreground"}`}>
                                    {overview.cancellationRate.change > 0 ? "+" : ""}{percentFormat.format(overview.cancellationRate.change)} pp vs. periodo anterior
                                </p>
                            </Card>
                            <Card className="p-4">
                                <div className="flex items-center gap-2 text-sm text-muted-foreground"><CalendarCheck2 className="size-4" /> Programadas</div>
                                <p className="mt-2 text-xl font-semibold">{formatNumber(overview.scheduledAppointments.current)}</p>
                                <p className="mt-1 text-xs text-muted-foreground">Citas reservadas que aún no están confirmadas.</p>
                            </Card>
                            <Card className="p-4">
                                <div className="flex items-center gap-2 text-sm text-muted-foreground"><CalendarCheck2 className="size-4" /> Confirmadas</div>
                                <p className="mt-2 text-xl font-semibold">{formatNumber(overview.confirmedAppointments.current)}</p>
                                <p className="mt-1 text-xs text-muted-foreground">Citas con estado confirmado.</p>
                            </Card>
                            <Card className="p-4">
                                <div className="flex items-center gap-2 text-sm text-muted-foreground"><Activity className="size-4" /> Finalización</div>
                                <p className="mt-2 text-xl font-semibold">{formatRate(overview.completionRate.current)}</p>
                                <p className="mt-1 text-xs text-muted-foreground">Citas completadas entre todas las citas del periodo.</p>
                            </Card>
                        </div>
                    </section>

                    <div className="grid min-w-0 gap-4 sm:gap-6">
                        <Card className="min-w-0 w-full">
                            <CardHeader>
                                <div className="flex flex-wrap items-start justify-between gap-3">
                                    <div className="space-y-1">
                                        <CardTitle>Rendimiento del negocio</CardTitle>
                                        <CardDescription>
                                            {trendMode === "appointments" ? "Citas por estado en cada intervalo."
                                                : trendMode === "clients" ? "Clientes nuevos y recurrentes por intervalo."
                                                    : "Monto asociado a citas completadas; no equivale a dinero cobrado."}
                                        </CardDescription>
                                    </div>
                                    <select value={trendMode} onChange={(event) => setTrendMode(event.target.value)} className="h-9 max-w-full rounded-md border border-input bg-background px-3 text-sm" aria-label="Métrica para la tendencia">
                                        <option value="appointments">Citas</option>
                                        <option value="clients">Clientes</option>
                                        <option value="recordedValue">Ingresos estimados</option>
                                    </select>
                                </div>
                            </CardHeader>
                            <CardContent>
                                {trendMode === "recordedValue" && (
                                    <p className="mb-3 rounded-md border border-amber-500/20 bg-amber-500/5 p-3 text-xs text-muted-foreground">
                                        Estimación basada en citas completadas. No representa ingresos cobrados ni pagos confirmados en Aera.
                                    </p>
                                )}
                                <TrendChart key={trendMode} rows={analytics.appointmentsOverTime} interval={filters.interval} mode={trendMode} />
                            </CardContent>
                        </Card>
                    </div>

                    <div className="grid min-w-0 gap-4 sm:gap-6">
                        <ServicePanel services={analytics.topServices} />
                    </div>

                    <div className="grid min-w-0 gap-4 sm:gap-6 xl:grid-cols-2">
                        <ClientsPanel
                            clients={analytics.clients}
                            inactiveDays={filters.inactiveDays || 45}
                            onInactiveDaysChange={(inactiveDays) => setFilters((current) => ({ ...current, inactiveDays }))}
                        />
                        <DemandHeatmap demand={analytics.demand} />
                    </div>

                    <OpportunityPanel overview={overview} clients={analytics.clients} demand={analytics.demand} services={analytics.topServices} filters={filters} />

                    <Card>
                        <CardHeader>
                            <CardTitle>Rendimiento del equipo</CardTitle>
                            <CardDescription>Citas, cancelaciones y ocupación por profesional. Ingresos y ticket no disponibles sin pagos confirmados.</CardDescription>
                        </CardHeader>
                        <CardContent>
                            {employees.length === 0 ? <p className="py-10 text-center text-sm text-muted-foreground">No hay profesionales para mostrar.</p> : (
                                <>
                                    <div className="space-y-3 md:hidden">
                                        {employees.map((employee) => (
                                            <details key={employee.userId} className="rounded-lg border p-4">
                                                <summary className="cursor-pointer list-none">
                                                    <span className="flex items-center justify-between gap-3">
                                                        <span className="truncate font-semibold">{employee.userName}</span>
                                                        <span className="shrink-0 text-xs text-muted-foreground">{formatNumber(employee.assignedAppointments)} citas</span>
                                                    </span>
                                                </summary>
                                                <div className="mt-4">
                                                    <dl className="mb-4 grid grid-cols-2 gap-x-3 gap-y-3 text-sm">
                                                        <div><dt className="text-xs text-muted-foreground">Completadas</dt><dd className="font-medium">{formatNumber(employee.completedAppointments)}</dd></div>
                                                        <div><dt className="text-xs text-muted-foreground">Cancelación</dt><dd className="font-medium">{formatRate(employee.cancellationRate)}</dd></div>
                                                        <div><dt className="text-xs text-muted-foreground">Ocupación</dt><dd className="font-medium">{employee.occupancyRate === null ? "Sin horario" : formatRate(employee.occupancyRate)}</dd></div>
                                                        <div><dt className="text-xs text-muted-foreground">Servicios</dt><dd className="font-medium">{formatNumber(employee.servicesPerformed)}</dd></div>
                                                        <div className="col-span-2"><dt className="text-xs text-muted-foreground">Ingresos / ticket</dt><dd className="font-medium">No disponible sin pagos confirmados</dd></div>
                                                    </dl>
                                                    <EmployeeDetails employee={employee} />
                                                </div>
                                            </details>
                                        ))}
                                    </div>
                                    <div className="hidden overflow-x-auto md:block">
                                        <table className="w-full min-w-[1120px] text-sm">
                                            <thead>
                                                <tr className="border-b text-xs uppercase tracking-wide text-muted-foreground">
                                                    <SortableHeader label="Profesional" sortKey="userName" currentSort={employeeSort} onSort={changeSort} />
                                                    <SortableHeader label="Citas" sortKey="assignedAppointments" currentSort={employeeSort} onSort={changeSort} />
                                                    <SortableHeader label="Completadas" sortKey="completedAppointments" currentSort={employeeSort} onSort={changeSort} />
                                                    <SortableHeader label="Servicios" sortKey="servicesPerformed" currentSort={employeeSort} onSort={changeSort} />
                                                    <th className="pb-3 pr-4 text-left font-medium">Ingresos</th>
                                                    <th className="pb-3 pr-4 text-left font-medium">Ticket promedio</th>
                                                    <SortableHeader label="Cancelación" sortKey="cancellationRate" currentSort={employeeSort} onSort={changeSort} />
                                                    <SortableHeader label="Finalización" sortKey="completionRate" currentSort={employeeSort} onSort={changeSort} />
                                                    <SortableHeader label="Ocupación" sortKey="occupancyRate" currentSort={employeeSort} onSort={changeSort} />
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {employees.map((employee) => (
                                                    <FragmentRow
                                                        key={employee.userId}
                                                        employee={employee}
                                                        expanded={expandedEmployeeId === employee.userId}
                                                        onToggle={() => setExpandedEmployeeId((current) => current === employee.userId ? null : employee.userId)}
                                                    />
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

function FragmentRow({ employee, expanded, onToggle }) {
    return (
        <>
            <tr className="border-b last:border-0">
                <td className="py-4 pr-4">
                    <button type="button" onClick={onToggle} aria-expanded={expanded} className="inline-flex items-center gap-2 text-left font-medium hover:underline">
                        <ChevronDown className={`size-4 transition-transform ${expanded ? "rotate-180" : ""}`} aria-hidden="true" />
                        {employee.userName}
                    </button>
                </td>
                <td className="py-4 pr-4">{formatNumber(employee.assignedAppointments)}</td>
                <td className="py-4 pr-4">{formatNumber(employee.completedAppointments)}</td>
                <td className="py-4 pr-4">{formatNumber(employee.servicesPerformed)}</td>
                <td className="py-4 pr-4 text-muted-foreground">No disponible</td>
                <td className="py-4 pr-4 text-muted-foreground">No disponible</td>
                <td className="py-4 pr-4">{formatRate(employee.cancellationRate)}</td>
                <td className="py-4 pr-4">{formatRate(employee.completionRate)}</td>
                <td className="py-4">{employee.occupancyRate === null ? <span className="text-muted-foreground">Sin horario</span> : <span>{formatRate(employee.occupancyRate)} <span className="text-xs text-muted-foreground">({formatMinutes(employee.occupiedMinutes)})</span></span>}</td>
            </tr>
            {expanded && <tr><td colSpan={9} className="pb-4"><EmployeeDetails employee={employee} /></td></tr>}
        </>
    )
}

export default function AnalyticsDashboard() {
    return (
        <AnalyticsProvider>
            <AnalyticsContent />
        </AnalyticsProvider>
    )
}
