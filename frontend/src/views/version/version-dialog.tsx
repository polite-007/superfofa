import { useI18n } from "@/i18n"
import * as React from "react"
import { BookText } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Badge } from "@/components/ui/badge"
import { CHANGELOG } from "./changelog"
import { Markdown } from "./markdown"

export function VersionDialog() {
  const [open, setOpen] = React.useState(false)
  const { t, lang } = useI18n()
  const latest = CHANGELOG[0]

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={t("版本更新日志")}
          title={t("版本更新日志")}
          className="wails-drag-none"
        >
          <BookText />
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <div className="flex items-center gap-2">
            <DialogTitle>{t("更新日志")}</DialogTitle>
            <Badge variant="secondary" className="text-[10px]">
              {t("最新 {version}", { version: latest.version })}
            </Badge>
          </div>
          <DialogDescription>{t("每个版本的功能与改动记录")}</DialogDescription>
        </DialogHeader>

        <div className="max-h-[60vh] overflow-y-auto pr-3">
          <div className="space-y-6">
            {CHANGELOG.map((entry) => (
              <section
                key={entry.version}
                className="rounded-lg border border-border bg-muted/30 p-4"
              >
                <div className="mb-2 flex items-center gap-2">
                  <span className="text-sm font-semibold text-foreground">
                    {entry.version}
                  </span>
                  <span className="text-[11px] text-muted-foreground">
                    {entry.date}
                  </span>
                </div>
                <Markdown>{lang === "en" ? entry.markdownEn : entry.markdown}</Markdown>
              </section>
            ))}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
