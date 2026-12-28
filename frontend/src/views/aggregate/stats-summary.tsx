import { t, useI18n } from "@/i18n"
import { Skeleton } from "@/components/ui/skeleton"
import { cn } from "@/lib/utils"
import { displayAggName, formatInteger } from "./stats-format"
import { getStatsField, type StatsFieldKey } from "./stats-fields"
import type { model } from "../../../wailsjs/go/models"

/** 每个字段在总览里最多展示多少个值，其余折叠成「+N」 */
const MAX_CHIPS = 8

export type StatsSummaryProps = {
  fields: StatsFieldKey[]
  result?: model.StatsFofaResult | null
  selected: StatsFieldKey | null
  onSelect: (key: StatsFieldKey) => void
  loading?: boolean
}

/**
 * 字段分布总览：左侧「字段 → Top 值 chips」的键值表（参考 FOFA 主机页的键值 + chips 风格），
 * 点击某一行在右侧查看该字段的完整分布。
 */
export function StatsSummary({ fields, result, selected, onSelect, loading = false }: StatsSummaryProps) {
  const { t } = useI18n()

  return (
    <div className="flex min-h-0 flex-col overflow-hidden rounded-xl border bg-card">
      <div className="flex shrink-0 items-center justify-between gap-3 border-b px-3.5 py-2.5">
        <h3 className="text-[13px] font-semibold">{t("字段分布")}</h3>
        <span className="text-[11px] text-muted-foreground">{t("点击字段查看完整分布")}</span>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto max-h-[420px] @4xl:max-h-none">
        {loading ? (
          <div className="space-y-2 p-3.5">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="grid grid-cols-[88px_minmax(0,1fr)] gap-3">
                <Skeleton className="h-4 w-14" />
                <Skeleton className="h-5 w-2/3" />
              </div>
            ))}
          </div>
        ) : (
          fields.map((key) => {
            const field = getStatsField(key)
            const rows = result?.aggs?.[key] ?? []
            const distinct = result?.distinct?.[key]
            const shown = rows.slice(0, MAX_CHIPS)
            const isActive = selected === key
            return (
              <button
                key={key}
                type="button"
                onClick={() => onSelect(key)}
                aria-pressed={isActive}
                className={cn(
                  "grid w-full grid-cols-[88px_minmax(0,1fr)] items-start gap-3 border-b border-border/60 px-3.5 py-2.5 text-left transition-colors last:border-b-0",
                  isActive ? "bg-primary/5" : "hover:bg-muted/40",
                )}
              >
                <span className="pt-0.5 text-xs text-muted-foreground">{t(field.label)}</span>
                <span className="flex min-w-0 flex-wrap items-center gap-1.5">
                  {rows.length === 0 ? (
                    <span className="text-xs text-muted-foreground/50">—</span>
                  ) : (
                    <>
                      {shown.map((row, i) => (
                        <span
                          key={`${row.name}-${i}`}
                          className="inline-flex max-w-full items-center gap-1.5 rounded-md border border-border bg-background px-2 py-0.5 text-xs"
                        >
                          <span className="max-w-[240px] truncate" title={displayAggName(row.name)}>
                            {displayAggName(row.name)}
                          </span>
                          <span className="font-mono text-[11px] tabular-nums text-muted-foreground">
                            {formatInteger(row.count)}
                          </span>
                        </span>
                      ))}
                      {rows.length > shown.length && (
                        <span className="inline-flex items-center rounded-md border border-dashed px-2 py-0.5 text-[11px] text-muted-foreground">
                          +{rows.length - shown.length}
                        </span>
                      )}
                    </>
                  )}
                  {typeof distinct === "number" && (
                    <span className="ml-auto shrink-0 pl-2 text-[11px] tabular-nums text-muted-foreground/70">
                      {t("唯一 {n}", { n: formatInteger(distinct) })}
                    </span>
                  )}
                </span>
              </button>
            )
          })
        )}
      </div>
    </div>
  )
}
