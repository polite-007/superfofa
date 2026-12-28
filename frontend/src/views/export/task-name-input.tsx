import { useI18n } from "@/i18n"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

export function TaskNameInput({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const { t } = useI18n()
  const base = value.trim() || t("默认任务名")
  return (
    <div className="space-y-2">
      <Label>{t("任务名称")}</Label>
      <Input value={value} onChange={(event) => onChange(event.target.value)} placeholder={t("留空时使用默认任务名")} />
      <p className="text-xs text-muted-foreground">
        {t("任务名称即导出文件名，完成后自动追加时间戳防覆盖：")}
        <span className="ml-1 font-mono text-foreground">{t("{base}-时间戳.xlsx", { base })}</span>
      </p>
    </div>
  )
}
