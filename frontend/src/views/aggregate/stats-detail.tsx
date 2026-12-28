import { useState } from "react"
import { ChevronDown, CopyIcon } from "lucide-react"
import { toast } from "sonner"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"
import { t, useI18n } from "@/i18n"
import { displayAggName, formatInteger, formatPercent, percentWidth } from "./stats-format"
import type { StatsFieldDef } from "./stats-fields"
import type { model } from "../../../wailsjs/go/models"

export type StatsDetailProps = {
  field: StatsFieldDef
  rows?: model.StatsAggItem[]
  returned?: number
  distinct?: number
  total?: number
  loading?: boolean
}

async function copyValue(value: string) {
  try {
    await navigator.clipboard.writeText(value)
    toast.success(t("已复制"))
  } catch {
    toast.error(t("复制失败"))
  }
}

/** 右侧：单个字段的完整分布（Top N 条，带占比条、复制、国家下钻） */
export function StatsDetail({ field, rows = [], returned, distinct, total = 0, loading = false }: StatsDetailProps) {
  const { t } = useI18n()
  const [expanded, setExpanded] = useState<Set<number>>(new Set())
  const hasRows = rows.length > 0

  function toggleRow(index: number) {
    setExpanded((prev) => {
      const next = new Set(prev)
      if (next.has(index)) next.delete(index)
      else next.add(index)
      return next
    })
  }

  return (
    <div className="flex min-h-0 flex-col overflow-hidden rounded-xl border bg-card">
      <div className="flex shrink-0 items-center gap-2 border-b px-3.5 py-2.5">
        <h3 className="truncate text-[13px] font-semibold">{t(field.label)}</h3>
        <Badge variant="outline" className="shrink-0 px-1.5 font-mono text-[10px]">
          {field.key}
        </Badge>
        <span className="ml-auto shrink-0 text-[11px] tabular-nums text-muted-foreground">
          {t("{n} 个值 · 唯一 {m}", { n: formatInteger(returned ?? rows.length), m: formatInteger(distinct) })}
        </span>
      </div>

      {loading ? (
        <div className="flex-1 space-y-1.5 overflow-hidden p-2">
          {Array.from({ length: 10 }).map((_, index) => (
            <Skeleton key={index} className="h-7 w-full" />
          ))}
        </div>
      ) : !hasRows ? (
        <div className="flex min-h-[160px] flex-1 items-center justify-center text-xs text-muted-foreground">
          {t("暂无聚合数据")}
        </div>
      ) : (
        <div className="min-h-0 flex-1 overflow-y-auto max-h-[520px] @4xl:max-h-none">
          <TooltipProvider>
            {rows.map((row, index) => {
              const name = row.name ?? ""
              const displayName = displayAggName(name)
              const percent = formatPercent(row.count, total)
              const width = percentWidth(row.count, total)
              const canCopy = name !== ""
              const isLast = index === rows.length - 1
              const regions = row.regions ?? []
              const hasRegions = regions.length > 0
              const isOpen = expanded.has(index)

              return (
                <div key={`${name}-${index}`} className="relative">
                  <div
                    className={cn(
                      "group/row relative flex h-8 items-center gap-2 px-3.5",
                      !isLast && "border-b border-border/60",
                    )}
                  >
                    {total > 0 && row.count > 0 && (
                      <div
                        className="absolute inset-y-0 left-0 bg-primary/10 group-hover/row:bg-primary/15"
                        style={{ width: `${width}%` }}
                      />
                    )}
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <span
                          className={cn(
                            "relative min-w-0 flex-1 truncate text-xs font-medium",
                            name === "" && "text-muted-foreground",
                          )}
                        >
                          {displayName}
                        </span>
                      </TooltipTrigger>
                      <TooltipContent className="max-w-[420px] break-all">{displayName}</TooltipContent>
                    </Tooltip>
                    <span className="relative shrink-0 font-mono text-[11.5px] tabular-nums text-foreground/80">
                      {formatInteger(row.count)}
                    </span>
                    <span className="relative w-12 shrink-0 text-right text-[11px] tabular-nums text-muted-foreground">
                      {percent ?? ""}
                    </span>
                    {canCopy && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-xs"
                        className="relative size-5 shrink-0 opacity-0 group-hover/row:opacity-100"
                        onClick={() => void copyValue(name)}
                        aria-label={t("复制{label}", { label: displayName })}
                      >
                        <CopyIcon className="size-3" />
                      </Button>
                    )}
                    {hasRegions ? (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-xs"
                        onClick={() => toggleRow(index)}
                        className="relative size-5 shrink-0 text-muted-foreground hover:bg-muted hover:text-foreground"
                        aria-label={isOpen ? t("收起下钻") : t("展开下钻")}
                      >
                        <ChevronDown className={cn("size-3.5 transition-transform", isOpen && "rotate-180")} />
                      </Button>
                    ) : (
                      <span className="size-5 shrink-0" aria-hidden />
                    )}
                  </div>
                  {hasRegions && isOpen && (
                    <div className="border-b border-border/60 bg-muted/30 py-1">
                      {regions.map((r, ri) => (
                        <div key={`${r.name}-${ri}`} className="flex h-6 items-center gap-2 px-3.5 pl-7 text-[11.5px]">
                          <span className="min-w-0 flex-1 truncate text-muted-foreground">{r.name || "-"}</span>
                          <span className="shrink-0 tabular-nums text-muted-foreground">{formatInteger(r.count)}</span>
                          <span className="w-12 shrink-0 text-right tabular-nums text-muted-foreground/70">
                            {formatPercent(r.count, total) ?? ""}
                          </span>
                          <span className="size-5 shrink-0" aria-hidden />
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )
            })}
          </TooltipProvider>
        </div>
      )}
    </div>
  )
}
