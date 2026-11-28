import api from "@/lib/api"

export async function fetchAnalyticsData(filters, signal) {
    const params = {
        startDate: filters.startDate,
        endDate: filters.endDate,
        timezone: filters.timezone,
    }

    const [overview, appointmentsOverTime, topServices, employees, clients, demand] = await Promise.all([
        api.get("/analytics/overview", { params, signal }),
        api.get("/analytics/appointments-over-time", {
            params: { ...params, interval: filters.interval },
            signal,
        }),
        api.get("/analytics/top-services", {
            params: { ...params, limit: 50, sortBy: "popularity" },
            signal,
        }),
        api.get("/analytics/employees", { params, signal }),
        api.get("/analytics/clients", {
            params: { ...params, limit: 10, inactiveDays: filters.inactiveDays || 45, segment: "all" },
            signal,
        }),
        api.get("/analytics/demand", { params, signal }),
    ])

    return {
        overview: overview.data,
        appointmentsOverTime: appointmentsOverTime.data,
        topServices: topServices.data,
        employees: employees.data,
        clients: clients.data,
        demand: demand.data,
    }
}
