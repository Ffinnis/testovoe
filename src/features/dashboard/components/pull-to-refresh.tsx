"use client"

import { useRef, useCallback, type ReactNode } from "react"
import { Loader2 } from "lucide-react"

const THRESHOLD = 64
const MAX_PULL = 96
const RESISTANCE = 0.4

interface PullToRefreshProps {
  onRefresh: () => Promise<void> | void
  isRefreshing: boolean
  children: ReactNode
}

export function PullToRefresh({
  onRefresh,
  isRefreshing,
  children,
}: PullToRefreshProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const indicatorRef = useRef<HTMLDivElement>(null)
  const startY = useRef(0)
  const pulling = useRef(false)

  const setIndicatorTransform = (pullDistance: number) => {
    const el = indicatorRef.current
    if (!el) return
    const clamped = Math.min(pullDistance, MAX_PULL)
    el.style.transform = `translateY(${clamped - 40}px)`
    el.style.opacity = String(Math.min(pullDistance / THRESHOLD, 1))
  }

  const resetIndicator = () => {
    const el = indicatorRef.current
    if (!el) return
    el.style.transition = "transform 0.3s ease, opacity 0.2s ease"
    el.style.transform = "translateY(-40px)"
    el.style.opacity = "0"
    setTimeout(() => {
      if (el) el.style.transition = ""
    }, 300)
  }

  const handleTouchStart = useCallback(
    (e: React.TouchEvent) => {
      if (isRefreshing) return
      const container = containerRef.current
      if (!container) return

      const isAtTop =
        container.scrollTop <= 0 &&
        window.scrollY <= 0 &&
        document.documentElement.scrollTop <= 0

      if (isAtTop) {
        startY.current = e.touches[0].clientY
        pulling.current = true
      }
    },
    [isRefreshing],
  )

  const handleTouchMove = useCallback(
    (e: React.TouchEvent) => {
      if (!pulling.current || isRefreshing) return
      const deltaY = (e.touches[0].clientY - startY.current) * RESISTANCE
      if (deltaY <= 0) {
        setIndicatorTransform(0)
        return
      }
      setIndicatorTransform(deltaY)
    },
    [isRefreshing],
  )

  const handleTouchEnd = useCallback(() => {
    if (!pulling.current) return
    pulling.current = false

    const el = indicatorRef.current
    if (!el) return

    const currentTranslate = parseFloat(
      el.style.transform.replace("translateY(", "").replace("px)", ""),
    )
    const pullDistance = currentTranslate + 40

    if (pullDistance >= THRESHOLD) {
      onRefresh()
    }
    resetIndicator()
  }, [onRefresh])

  return (
    <div
      ref={containerRef}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      className="relative"
    >
      <div
        ref={indicatorRef}
        className="pointer-events-none absolute inset-x-0 top-0 z-10 flex justify-center"
        style={{ transform: "translateY(-40px)", opacity: 0 }}
      >
        <div className="flex size-8 items-center justify-center rounded-full bg-muted shadow-sm">
          <Loader2
            className={`size-4 text-muted-foreground ${isRefreshing ? "animate-spin" : ""}`}
          />
        </div>
      </div>
      {children}
    </div>
  )
}
