"use client"

import dynamic from "next/dynamic"
import { DashboardSkeleton } from "./skeletons"

const DashboardContent = dynamic(
  () =>
    import("@/features/dashboard/components/dashboard-content").then(
      (m) => m.DashboardContent,
    ),
  { ssr: false, loading: () => <DashboardSkeleton /> },
)

export default function DashboardPage() {
  return <DashboardContent />
}
