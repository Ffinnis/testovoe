import { Skeleton } from "@/components/ui/skeleton"

export function BalanceSkeleton() {
  return (
    <div className="flex flex-col items-center gap-4 pt-4">
      {/* Address */}
      <Skeleton className="h-5 w-40" />
      {/* Balance */}
      <Skeleton className="h-10 w-48" />
      {/* Action buttons */}
      <div className="flex gap-4">
        <Skeleton className="h-10 w-28 rounded-md" />
        <Skeleton className="h-10 w-28 rounded-md" />
      </div>
    </div>
  )
}

export function TransactionsSkeleton() {
  return (
    <div className="flex flex-col gap-3 pt-6">
      {/* Tab bar */}
      <Skeleton className="h-9 w-full rounded-md" />
      {/* Transaction rows */}
      {Array.from({ length: 5 }).map((_, i) => (
        <div key={i} className="flex items-center gap-3 py-2">
          <Skeleton className="size-9 rounded-full" />
          <div className="flex flex-1 flex-col gap-1.5">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-3 w-20" />
          </div>
          <Skeleton className="h-4 w-16" />
        </div>
      ))}
    </div>
  )
}

export function DashboardSkeleton() {
  return (
    <div className="flex flex-col gap-2 p-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Skeleton className="size-8 rounded-full" />
          <Skeleton className="h-5 w-20" />
        </div>
        <Skeleton className="size-8 rounded-md" />
      </div>
      <BalanceSkeleton />
      <TransactionsSkeleton />
    </div>
  )
}
