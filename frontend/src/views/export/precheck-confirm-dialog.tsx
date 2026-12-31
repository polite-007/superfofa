import { useI18n } from "@/i18n"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"

type PrecheckPreview = {
  totalLines: number
  validItems: number
  duplicateItems: number
  invalidItems: number
  invalidExamples: string[]
  estimatedTotal: number
  estimatedItems: number
  estimateTruncated: boolean
  totalReused: boolean
  estimateError: string
}

export function PrecheckConfirmDialog({
  open,
  onOpenChange,
  preview,
  submitting,
  onConfirm,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  preview: PrecheckPreview | null
  submitting: boolean
  onConfirm: () => void
}) {
  const { t } = useI18n()
  if (!preview) return null

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{t("确认创建导出任务")}</DialogTitle>
          <DialogDescription>{t("已完成任务预检。确认后将仅使用有效且去重后的条目创建导出任务。")}</DialogDescription>
        </DialogHeader>

        <div className="space-y-3 rounded-md border border-border p-3 text-sm">
          <div className="grid gap-2 md:grid-cols-2">
            <div>{t("总行数：{n}", { n: preview.totalLines })}</div>
            <div>{t("有效条目：{n}", { n: preview.validItems })}</div>
            <div>{t("重复条目：{n}", { n: preview.duplicateItems })}</div>
            <div>{t("无效条目：{n}", { n: preview.invalidItems })}</div>
          </div>
          {preview.estimatedTotal > 0 && (
            <div className="rounded bg-muted/50 px-2 py-1.5 text-sm">
              {t("预计下载数量：{n} 条", { n: preview.estimatedTotal.toLocaleString() })}
              <span className="ml-2 text-xs text-muted-foreground">
                {preview.totalReused
                  ? t("（来自查询页结果总数）")
                  : preview.estimateTruncated
                    ? t("（仅统计前 {n} 条，按当前语法与时间范围实时查询）", { n: preview.estimatedItems })
                    : t("（按当前语法与时间范围实时查询）")}
              </span>
            </div>
          )}
          {preview.estimateTruncated && (
            <div className="rounded border border-amber-500/40 bg-amber-500/10 px-2 py-1.5 text-xs text-amber-700 dark:text-amber-400">
              {t("共 {total} 条有效输入，仅预估了前 {n} 条。任务数据量可能过大，建议拆分为每 {n} 条一批分别导出。", {
                total: preview.validItems,
                n: preview.estimatedItems,
              })}
            </div>
          )}
          {preview.estimateError && (
            <p className="text-xs text-destructive">{t("预计下载数量获取失败：{msg}", { msg: preview.estimateError })}</p>
          )}
          {(preview.duplicateItems > 0 || preview.invalidItems > 0) && (
            <p className="text-xs text-muted-foreground">
              {t("重复条目和无效条目不会下发，实际创建任务数为 {n} 条。", { n: preview.validItems })}
            </p>
          )}
          {preview.invalidExamples.length > 0 && (
            <div className="text-xs text-muted-foreground">{t("无效示例：{examples}", { examples: preview.invalidExamples.join(", ") })}</div>
          )}
        </div>

        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)} disabled={submitting}>
            {t("取消")}
          </Button>
          <Button onClick={onConfirm} disabled={submitting}>
            {submitting ? t("创建中...") : t("确认创建")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
