import { useContext } from "react"
import AnalyticsContext from "@/app/context/AnalyticsProvider"

export function useAnalytics() {
    return useContext(AnalyticsContext)
}
