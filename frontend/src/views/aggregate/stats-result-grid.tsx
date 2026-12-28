import { useEffect, useState } from "react"
import type { model } from "../../../wailsjs/go/models"
import { getStatsField, type StatsFieldKey } from "./stats-fields"
import { StatsSummary } from "./stats-summary"
import { StatsDetail } from "./stats-detail"

export type StatsResultGridProps = {
  fields: StatsFieldKey[]
  result?: model.StatsFofaResult | null
  loading?: boolean
}

/**
 * 统计结果：左侧字段分布总览（键值 + chips），右侧为当前选中字段的完整分布。
 * 宽布局左右并排；窄布局上下堆叠、页面滚动。
 */
export function StatsResultGrid({ fields, result, loading = false }: StatsResultGridProps) {
  const [selected, setSelected] = useState<StatsFieldKey | null>(fields[0] ?? null)

  // 字段列表变化（增删 / 重置）时，保证选中项仍然有效
  useEffect(() => {
    if (!selected || !fields.includes(selected)) setSelected(fields[0] ?? null)
  }, [fields, selected])

  const current = selected && fields.includes(selected) ? selected : fields[0]
  const field = current ? getStatsField(current) : null

  return (
    <div className="grid min-h-0 flex-1 grid-cols-1 content-start items-start gap-3 @4xl:content-stretch @4xl:items-stretch @4xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
      <StatsSummary
        fields={fields}
        result={result}
        selected={current ?? null}
        onSelect={setSelected}
        loading={loading}
      />
      {field && (
        <StatsDetail
          field={field}
          rows={result?.aggs?.[field.key] ?? []}
          returned={result?.returned?.[field.key]}
          distinct={result?.distinct?.[field.key]}
          total={result?.total}
          loading={loading}
        />
      )}
    </div>
  )
}
