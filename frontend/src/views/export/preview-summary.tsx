import { useI18n } from "@/i18n"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

type Preview = {
  totalLines: number
  validItems: number
  duplicateItems: number
  invalidItems: number
  invalidExamples: string[]
}

export function PreviewSummary({ preview }: { preview: Preview | null }) {
  const { t } = useI18n()
  if (!preview) return null
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm">{t("预检结果")}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3 text-sm">
        <div className="grid gap-2 md:grid-cols-2">
          <div>{t("总行数：{n}", { n: preview.totalLines })}</div>
          <div>{t("有效条目：{n}", { n: preview.validItems })}</div>
          <div>{t("重复条目：{n}", { n: preview.duplicateItems })}</div>
          <div>{t("无效条目：{n}", { n: preview.invalidItems })}</div>
        </div>
        {preview.invalidExamples.length > 0 && (
          <div className="text-xs text-muted-foreground">{t("无效示例：{examples}", { examples: preview.invalidExamples.join(", ") })}</div>
        )}
      </CardContent>
    </Card>
  )
}
