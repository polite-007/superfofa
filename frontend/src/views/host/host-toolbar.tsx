import { useEffect, useRef, useState } from "react"
import { RotateCw, Search } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { useI18n } from "@/i18n"
import { cn } from "@/lib/utils"
import { HostSearchBox, isIPv4String } from "./search-box"
import { HostHistoryList } from "./history-list"
import type { useHostHistory } from "./use-host-history"

type Props = {
  host: string
  detail: boolean
  loading: boolean
  history: ReturnType<typeof useHostHistory>
  onQuery: (host: string) => void
  onModeChange: (detail: boolean) => void
  onRefresh: () => void
}

export function HostToolbar({ host, detail, loading, history, onQuery, onModeChange, onRefresh }: Props) {
  const { t } = useI18n()
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState(host)
  const trigger = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    function handleShortcut(event: KeyboardEvent) {
      if (!(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== "k") return
      if (!trigger.current?.getClientRects().length || document.querySelector('[role="dialog"]')) return
      event.preventDefault()
      trigger.current.click()
    }
    window.addEventListener("keydown", handleShortcut)
    return () => window.removeEventListener("keydown", handleShortcut)
  }, [])

  function submit(value: string) {
    if (isIPv4String(value)) setOpen(false)
    onQuery(value)
  }

  return (
    <div className="ml-auto flex shrink-0 items-center gap-2">
      <Dialog open={open} onOpenChange={(next) => {
        if (next) setDraft(host)
        setOpen(next)
      }}>
        <DialogTrigger asChild>
          <Button ref={trigger} variant="outline" size="icon" disabled={loading} aria-label={t("查询 IPv4 地址")}
            className="gap-2 rounded-md font-normal text-muted-foreground @2xl:w-48 @2xl:justify-start @2xl:px-2.5 @2xl:text-[13px]">
            <Search className="size-3.5" />
            <span className="hidden @2xl:block">{t("查询 IPv4 地址")}</span>
            <kbd className="ml-auto hidden font-sans text-[11px] @2xl:block">{navigator.platform.includes("Mac") ? "⌘ K" : "Ctrl K"}</kbd>
          </Button>
        </DialogTrigger>
        <DialogContent className="max-h-[90vh] overflow-y-auto p-5 sm:max-w-md" aria-describedby={undefined}>
          <DialogTitle>{t("主机画像查询")}</DialogTitle>
          <HostSearchBox value={draft} onChange={setDraft} onSearch={() => submit(draft)} size="sm" />
          <HostHistoryList history={history.history} onPick={submit} onClear={history.clear} onRemove={history.remove} />
        </DialogContent>
      </Dialog>
      <div className="flex gap-0.5 rounded-md bg-muted p-0.5 text-xs">
        {[false, true].map((detailed) => (
          <button
            key={String(detailed)}
            type="button"
            disabled={loading}
            aria-pressed={detail === detailed}
            className={cn(
              "h-7 min-w-12 rounded px-2 transition-colors disabled:opacity-60",
              detail === detailed ? "bg-background font-medium shadow-xs" : "text-muted-foreground hover:text-foreground",
            )}
            title={detailed ? t("该接口 detail=true 响应缓慢，常超时，请耐心等待。") : t("普通画像")}
            onClick={() => onModeChange(detailed)}
          >
            {detailed ? t("详情") : t("普通")}
          </button>
        ))}
      </div>
      <Button variant="ghost" size="icon" title={t("刷新")} aria-label={t("刷新")} disabled={loading} onClick={onRefresh}>
        <RotateCw className={loading ? "size-4 animate-spin" : "size-4"} />
      </Button>
    </div>
  )
}
