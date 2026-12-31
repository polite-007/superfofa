import { useI18n } from "@/i18n"
import { useState, type Dispatch, type SetStateAction } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { keysToColumns } from "@/views/query/columns"
import type { ExportDraftForm } from "./types"
import { TaskNameInput } from "./task-name-input"
import { InputSourceSelector } from "./input-source-selector"
import { InputEditor } from "./input-editor"
import { TimeRangePicker } from "./time-range-picker"
import { ExportFieldPickerDialog } from "./export-field-picker-dialog"
import { PrecheckConfirmDialog } from "./precheck-confirm-dialog"

function columnKeysToExportFields(keys: string[]) {
  return keysToColumns(keys).flatMap((column) =>
    column.fields.map((field) => ({
      key: `${column.key}:${field}`,
      label: column.label,
      fofa_field: field,
    })),
  )
}

export function NewExportTab({
  draft,
  setDraft,
  fieldCount,
  precheckPreview,
  precheckDialogOpen,
  setPrecheckDialogOpen,
  submitting,
  onRequestCreateTask,
  onConfirmCreateTask,
}: {
  draft: ExportDraftForm
  setDraft: Dispatch<SetStateAction<ExportDraftForm>>
  fieldCount: number
  precheckPreview: { totalLines: number; validItems: number; duplicateItems: number; invalidItems: number; invalidExamples: string[]; estimatedTotal: number; estimatedItems: number; estimateTruncated: boolean; totalReused: boolean; estimateError: string } | null
  precheckDialogOpen: boolean
  setPrecheckDialogOpen: (open: boolean) => void
  submitting: boolean
  onRequestCreateTask: () => Promise<void>
  onConfirmCreateTask: () => Promise<void>
}) {
  const { t } = useI18n()
  const [fieldPickerOpen, setFieldPickerOpen] = useState(false)
  const patch = (next: Partial<ExportDraftForm>) => {
    setDraft((prev) => ({ ...prev, ...next }))
  }

  return (
    <Card className="flex h-full min-h-0 flex-col">
      <CardHeader className="shrink-0">
        <CardTitle>{t("新建导出")}</CardTitle>
        <CardDescription>{t("创建批量导出任务，当前已选择 {n} 个导出字段。", { n: fieldCount })}</CardDescription>
      </CardHeader>
      <CardContent className="min-h-0 flex-1 space-y-4 overflow-auto">
        <TaskNameInput value={draft.taskName} onChange={(taskName) => patch({ taskName })} />
        <InputSourceSelector draft={draft} onChange={patch} />
        <InputEditor draft={draft} onChange={patch} />
        <TimeRangePicker value={draft.timeRange} onChange={(timeRange) => patch({ timeRange })} />
        <div className="flex items-center justify-between rounded-md border border-border px-3 py-2">
          <div>
            <p className="text-sm font-medium">{t("导出字段")}</p>
            <p className="text-xs text-muted-foreground">{t("当前已选择 {n} 个字段", { n: fieldCount })}</p>
          </div>
          <Button variant="outline" size="sm" onClick={() => setFieldPickerOpen(true)}>
            {t("选择字段")}
          </Button>
        </div>
        <ExportFieldPickerDialog
          open={fieldPickerOpen}
          onOpenChange={setFieldPickerOpen}
          selectedKeys={draft.fieldColumnKeys}
          onApply={(fieldColumnKeys) => patch({ fieldColumnKeys, fields: columnKeysToExportFields(fieldColumnKeys) })}
        />
        <PrecheckConfirmDialog
          open={precheckDialogOpen}
          onOpenChange={setPrecheckDialogOpen}
          preview={precheckPreview}
          submitting={submitting}
          onConfirm={() => void onConfirmCreateTask()}
        />
        <div className="flex items-center justify-end gap-2">
          <Button onClick={() => void onRequestCreateTask()} disabled={submitting}>
            {submitting ? t("检查中...") : t("创建任务")}
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
