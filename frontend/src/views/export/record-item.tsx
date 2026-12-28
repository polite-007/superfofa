import { t, tBackend, useI18n } from "@/i18n"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion"
import { ExportFileCard } from "./export-file-card"
import type { ExportTask } from "./types"

function statusLabel(status: ExportTask["status"]) {
  switch (status) {
    case "pending":
      return t("等待中")
    case "running":
      return t("执行中")
    case "paused":
      return t("已暂停")
    case "failed":
      return t("失败")
    case "completed":
      return t("已完成")
    default:
      return status
  }
}

function timeRangeLabel(task: ExportTask) {
  const range = task.time_range
  if (!range) return "-"
  if (range.start || range.end) return `${range.start || "-"} ~ ${range.end || "-"}`
  if (range.preset === "custom") return t("自定义")
  const monthMatch = /^month-(\d+)$/.exec(range.preset || "")
  if (monthMatch) return t("最近 {n} 个月", { n: monthMatch[1] })
  return t("默认一年内")
}

function formatBeijingTime(value: string) {
  if (!value) return "-"
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  const parts = new Intl.DateTimeFormat("zh-CN", {
    timeZone: "Asia/Shanghai",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).formatToParts(date)
  const part = (type: Intl.DateTimeFormatPartTypes) => parts.find((item) => item.type === type)?.value ?? ""
  return `${part("year")}-${part("month")}-${part("day")} ${part("hour")}:${part("minute")}:${part("second")}`
}

export function RecordItem({
  task,
  onDelete,
  onContinue,
  onClone,
}: {
  task: ExportTask
  onDelete: (taskId: string) => Promise<void>
  onContinue: (taskId: string) => Promise<void>
  onClone: (taskId: string) => Promise<void>
}) {
  const { t } = useI18n()
  return (
    <AccordionItem value={task.id} className="rounded-lg border border-border px-4">
      <AccordionTrigger className="py-3 hover:no-underline">
        <div className="flex min-w-0 flex-1 flex-col text-left">
          <div className="flex items-center justify-between gap-3">
            <span className="truncate text-sm font-medium">{task.name}</span>
            <Badge variant={task.status === "failed" ? "destructive" : "outline"}>{statusLabel(task.status)}</Badge>
          </div>
          <div className="mt-1 text-xs text-muted-foreground">
            {t("来源：{source} · 类型：{type} · 进度：{done}/{total} · 创建于：{time}", { source: task.source, type: task.input_type, done: task.completed_items, total: task.total_items, time: formatBeijingTime(task.created_at) })}
          </div>
        </div>
      </AccordionTrigger>
      <AccordionContent className="space-y-3 pb-3 text-sm">
        <div className="space-y-2 rounded-md border border-border bg-muted/30 p-3">
          <div className="text-xs font-medium text-muted-foreground">{t("任务输入（预检内容）")}</div>
          <div className="text-xs">
            <span className="text-muted-foreground">{t("输入文本：")}</span>
            <div className="mt-1 line-clamp-3 whitespace-pre-wrap break-all rounded bg-background px-2 py-1.5 font-mono text-[11px] leading-relaxed">
              {task.query_text || task.raw_input || "-"}
            </div>
          </div>
          {task.source === "file" && task.source_file_name && (
            <div className="text-xs">
              <span className="text-muted-foreground">{t("来源文件：")}</span>
              <span className="ml-1">{task.source_file_name}</span>
            </div>
          )}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs text-muted-foreground">{t("字段（{n}）：", { n: (task.fields ?? []).length })}</span>
            {(task.fields ?? []).length === 0 ? (
              <span className="text-xs text-muted-foreground">-</span>
            ) : (
              (task.fields ?? []).map((f) => (
                <Badge key={f.key} variant="outline" className="text-[10px]">{t(f.label)}</Badge>
              ))
            )}
          </div>
        </div>
        <div>{t("时间范围：{range}", { range: timeRangeLabel(task) })}</div>
        <div>{t("当前执行：第 {item} 项，第 {page} 页", { item: task.current_item_index || 0, page: task.current_item_page || 0 })}</div>
        <div>{t("累计导出：{n}", { n: task.exported_rows || 0 })}</div>
        <div>{t("原因：{msg}", { msg: task.message ? tBackend(task.message) : "-" })}</div>
        <ExportFileCard path={task.output_path} />
        <div className="flex flex-wrap gap-2">
          {task.status === "paused" && <Button variant="outline" size="sm" onClick={() => void onContinue(task.id)}>{t("继续")}</Button>}
          {task.status === "failed" && (
            <Button variant="outline" size="sm" onClick={() => window.dispatchEvent(new CustomEvent("superfofa:open-config"))}>
              {t("前往配置")}
            </Button>
          )}
          <Button variant="outline" size="sm" onClick={() => void onClone(task.id)}>{t("复制为新任务")}</Button>
          <Button variant="outline" size="sm" onClick={() => void onDelete(task.id)}>{t("删除记录")}</Button>
        </div>
      </AccordionContent>
    </AccordionItem>
  )
}
