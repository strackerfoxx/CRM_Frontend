"use client"

import api from "@/lib/api"
import { createContext, useCallback, useEffect, useMemo, useState } from "react"
import { useUser } from "@/hooks/useUser"

const AnalyticsContext = createContext(null)

function toLocalDateInput(date) {
    const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60000)
    return localDate.toISOString().slice(0, 10)
}

function getDefaultFilters() {
    const end = new Date()
    const start = new Date(end)
    start.setDate(start.getDate() - 29)

    return {
        startDate: toLocalDateInput(start),
        endDate: toLocalDateInput(end),
        interval: "day",
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC",
    }
}

const AnalyticsProvider = ({ children }) => {
    const { token, isLoaded } = useUser()
    const [filters, setFilters] = useState(getDefaultFilters)
    const [analytics, setAnalytics] = useState(null)
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState("")
    const [requestId, setRequestId] = useState(0)

    useEffect(() => {
        if (!isLoaded || !token) return

        const controller = new AbortController()
        const loadAnalytics = async () => {
            setLoading(true)
            setError("")
            setAnalytics(null)

            const params = {
                startDate: filters.startDate,
                endDate: filters.endDate,
                timezone: filters.timezone,
            }

            try {
                const [overview, appointmentsOverTime, topServices, employees] = await Promise.all([
                    api.get("/analytics/overview", { params, signal: controller.signal }),
                    api.get("/analytics/appointments-over-time", {
                        params: { ...params, interval: filters.interval },
                        signal: controller.signal,
                    }),
                    api.get("/analytics/top-services", {
                        params: { ...params, limit: 5 },
                        signal: controller.signal,
                    }),
                    api.get("/analytics/employees", { params, signal: controller.signal }),
                ])

                setAnalytics({
                    overview: overview.data,
                    appointmentsOverTime: appointmentsOverTime.data,
                    topServices: topServices.data,
                    employees: employees.data,
                })
            } catch (requestError) {
                if (controller.signal.aborted) return
                setError(
                    requestError.response?.data?.error
                    || requestError.message
                    || "No fue posible cargar las estadísticas."
                )
            } finally {
                if (!controller.signal.aborted) setLoading(false)
            }
        }

        loadAnalytics()
        return () => controller.abort()
    }, [filters, isLoaded, requestId, token])

    const retry = useCallback(() => setRequestId((current) => current + 1), [])
    const value = useMemo(
        () => ({ analytics, error, filters, loading, retry, setFilters }),
        [analytics, error, filters, loading, retry]
    )

    return (
        <AnalyticsContext.Provider value={value}>
            {children}
        </AnalyticsContext.Provider>
    )
}

export default AnalyticsContext
export { AnalyticsProvider }
