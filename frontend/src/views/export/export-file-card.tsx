import { t, useI18n } from "@/i18n"
import { useEffect, useRef, useState } from "react"
import {
  ArrowUpRight,
  Check,
  Copy,
  FileClock,
  FileSpreadsheet,
  FolderOpen,
  Loader2,
} from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { useSystemPlatform } from "@/hooks/use-system-platform"
import { OpenExportFile, OpenExportInFileManager } from "../../../wailsjs/go/app/App"

type PendingAction = "open" | "reveal" | null

function revealLabel(platform: string) {
  if (platform === "darwin") return t("在访达中显示")
  if (platform === "windows") return t("在资源管理器中显示")
  return t("打开所在文件夹")
}

function splitFilePath(path: string) {
  const lastSeparator = Math.max(path.lastIndexOf("/"), path.lastIndexOf("\\"))
  if (lastSeparator < 0) return { dir: "", name: path }
  return {
    dir: path.slice(0, lastSeparator),
    name: path.slice(lastSeparator + 1),
  }
}

// 把用户主目录缩写成 ~ / …，让较长的导出路径在卡片里更易读。
function compactDir(dir: string) {
  return dir
    .replace(/^(\/Users|\/home)\/[^/]+/, "~")
    .replace(/^([A-Za-z]:\\Users)\\[^\\]+/, "$1\\…")
}

function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : String(error)
}

export function ExportFileCard({ path }: { path: string }) {
  const { t } = useI18n()
  const platform = useSystemPlatform()
  const [pending, setPending] = useState<PendingAction>(null)
  const [copied, setCopied] = useState(false)
  const copyTimer = useRef<number | null>(null)

  useEffect(() => {
    return () => {
      if (copyTimer.current !== null) window.clearTimeout(copyTimer.current)
    }
  }, [])

  if (!path) {
    return (
      <div className="flex items-center gap-3 rounded-xl border border-dashed border-border/80 bg-muted/20 px-3 py-2.5">
        <span className="grid size-9 shrink-0 place-items-center rounded-lg border border-border/70 bg-background/60 text-muted-foreground">
          <FileClock className="size-4" />
        </span>
        <div className="min-w-0">
          <div className="text-xs font-medium text-foreground/70">{t("暂无导出文件")}</div>
          <div className="mt-0.5 text-[11px] text-muted-foreground">{t("导出完成后可在此直接打开")}</div>
        </div>
      </div>
    )
  }

  const { dir, name } = splitFilePath(path)

  const runAction = async (action: Exclude<PendingAction, null>, run: () => Promise<void>, failMessage: string) => {
    setPending(action)
    try {
      await run()
    } catch (error) {
      toastError(failMessage, error)
    } finally {
      setPending(null)
    }
  }

  const copyPath = async () => {
    try {
      await navigator.clipboard.writeText(path)
      setCopied(true)
      if (copyTimer.current !== null) window.clearTimeout(copyTimer.current)
      copyTimer.current = window.setTimeout(() => setCopied(false), 1500)
    } catch (error) {
      toastError(t("复制路径失败"), error)
    }
  }

  return (
    <div className="group/file flex items-center gap-3 rounded-xl border border-border bg-gradient-to-br from-muted/50 via-background to-background p-2.5 pr-2 transition-[border-color,box-shadow] hover:border-emerald-500/35 hover:shadow-sm">
      <span className="grid size-11 shrink-0 place-items-center rounded-lg bg-emerald-500/10 text-emerald-600 ring-1 ring-emerald-500/15 dark:text-emerald-400">
        <FileSpreadsheet className="size-5" />
      </span>

      <div className="min-w-0 flex-1">
        <div className="flex min-w-0 items-center gap-2">
          <button
            type="button"
            onClick={() => void runAction("open", () => OpenExportFile(path), t(t("打开文件失败")))}
            title={t("打开 {name}", { name })}
            className="min-w-0 truncate text-left text-[13px] font-medium leading-5 hover:underline hover:underline-offset-2"
          >
            {name}
          </button>
          <span className="shrink-0 rounded bg-emerald-500/10 px-1.5 py-px text-[9px] font-semibold tracking-wider text-emerald-600 uppercase dark:text-emerald-400">
            xlsx
          </span>
        </div>
        <button
          type="button"
          disabled={pending !== null}
          onClick={() => void runAction("reveal", () => OpenExportInFileManager(path), t(t("打开所在文件夹失败")))}
          title={revealLabel(platform)}
          className="mt-0.5 flex min-w-0 items-center gap-1 text-[11px] leading-4 text-muted-foreground transition-colors hover:text-foreground"
        >
          <FolderOpen className="size-3 shrink-0 opacity-60" />
          <span className="truncate font-mono">{compactDir(dir)}</span>
        </button>
      </div>

      <div className="flex shrink-0 items-center gap-0.5 opacity-70 transition-opacity group-hover/file:opacity-100">
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={revealLabel(platform)}
              disabled={pending !== null}
              onClick={() => void runAction("reveal", () => OpenExportInFileManager(path), t("打开所在文件夹失败"))}
            >
              {pending === "reveal" ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <FolderOpen className="size-3.5" />
              )}
            </Button>
          </TooltipTrigger>
          <TooltipContent side="bottom">{revealLabel(platform)}</TooltipContent>
        </Tooltip>

        <Tooltip>
          <TooltipTrigger asChild>
            <Button variant="ghost" size="icon-sm" aria-label={t("复制文件路径")} onClick={() => void copyPath()}>
              {copied ? <Check className="size-3.5 text-emerald-600 dark:text-emerald-400" /> : <Copy className="size-3.5" />}
            </Button>
          </TooltipTrigger>
          <TooltipContent side="bottom">{copied ? t("已复制") : t("复制文件路径")}</TooltipContent>
        </Tooltip>

        <Button
          size="icon-sm"
          variant="ghost"
          aria-label={t("打开文件")}
          title={t("打开文件")}
          disabled={pending !== null}
          onClick={() => void runAction("open", () => OpenExportFile(path), t("打开文件失败"))}
          className="ml-0.5 rounded-full bg-foreground/[0.06] transition-colors hover:bg-primary hover:text-primary-foreground"
        >
          {pending === "open" ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <ArrowUpRight className="size-4" />
          )}
        </Button>
      </div>
    </div>
  )
}

function toastError(message: string, error: unknown) {
  toast.error(message, { description: errorMessage(error) })
}
