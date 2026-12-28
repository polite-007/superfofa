import { t, tBackend, useI18n } from "@/i18n"
import * as React from "react"
import { AlertCircle, CheckCircle2, Download, RefreshCw } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Badge } from "@/components/ui/badge"
import { EventsOn } from "../../../wailsjs/runtime/runtime"
import { openExternalUrl } from "@/lib/open-url"
import {
  CancelUpdate,
  CheckUpdate,
  GetUpdateState,
  InstallAndRestart,
  StartUpdate,
} from "../../../wailsjs/go/app/App"
import { app } from "../../../wailsjs/go/models"
import { Markdown } from "./markdown"
import { selectReleaseNotes } from "./release-notes"

type Phase = app.UpdateState["phase"]

const idleState = new app.UpdateState({ phase: "idle" })

function isBusy(phase: Phase) {
  return ["checking", "downloading", "verifying", "extracting", "installing"].includes(phase)
}

function hasUpdateBadge(phase: Phase) {
  return ["available", "ready"].includes(phase)
}

function formatBytes(bytes?: number) {
  const value = bytes ?? 0
  if (value < 1024) return `${value} B`
  if (value < 1024 * 1024) return `${(value / 1024).toFixed(1)} KB`
  return `${(value / 1024 / 1024).toFixed(1)} MB`
}

function progressText(state: app.UpdateState) {
  if (state.total && state.total > 0 && state.percent != null) {
    return `${state.percent.toFixed(1)}%（${formatBytes(state.downloaded)} / ${formatBytes(state.total)}）`
  }
  return t("已下载 {size}", { size: formatBytes(state.downloaded) })
}

export function CheckUpdateButton() {
  const { t, lang } = useI18n()
  const [state, setState] = React.useState<app.UpdateState>(idleState)
  const [open, setOpen] = React.useState(false)
  const toastVersions = React.useRef(new Set<string>())

  const applyState = React.useCallback((next: app.UpdateState) => {
    const normalized = app.UpdateState.createFrom(next)
    setState(normalized)
    if (normalized.auto_toast && normalized.info?.latest_version && !toastVersions.current.has(normalized.info.latest_version)) {
      toastVersions.current.add(normalized.info.latest_version)
      toast.info(t("发现新版本"), {
        description: t("最新版本 {version}，点击右上角更新图标查看", { version: normalized.info.latest_version }),
      })
    }
    if (normalized.phase === "ready" || normalized.phase === "installing") {
      setOpen(true)
    }
  }, [])

  React.useEffect(() => {
    const off = EventsOn("update:state", (payload: app.UpdateState) => {
      applyState(payload)
    })
    GetUpdateState().then(applyState).catch(() => {})
    return () => {
      off?.()
    }
  }, [applyState])

  const handleCheck = async () => {
    if (isBusy(state.phase) || hasUpdateBadge(state.phase) || state.phase === "error") {
      setOpen(true)
      return
    }
    await runCheck()
  }

  const runCheck = async () => {
    setState(app.UpdateState.createFrom({ phase: "checking", info: state.info }))
    try {
      const res = await CheckUpdate()
      if (!res.has_update) {
        setState(idleState)
        setOpen(false)
        toast.success(t("当前已是最新版本"), {
          description: t("版本 {version}", { version: res.current_version }),
        })
      } else {
        const next = app.UpdateState.createFrom({
          phase: "available",
          info: res,
          manual_only_reason: res.manual_only_reason,
        })
        setState(next)
        if (!open) setOpen(true)
      }
    } catch (e) {
      const message = String(e)
      setState(app.UpdateState.createFrom({ phase: "error", message, info: state.info }))
      if (!open) setOpen(true)
    }
  }

  const handleStartUpdate = async () => {
    try {
      const next = await StartUpdate()
      applyState(next)
    } catch (e) {
      toast.error(t("启动更新失败"), { description: tBackend(String(e)) })
      try {
        const next = await GetUpdateState()
        applyState(next)
      } catch {
        setState(app.UpdateState.createFrom({ phase: "error", message: String(e), info: state.info }))
      }
    }
  }

  const handleCancel = async () => {
    try {
      await CancelUpdate()
    } catch (e) {
      toast.error(t("取消更新失败"), { description: String(e) })
    }
  }

  const handleInstall = async () => {
    try {
      await InstallAndRestart()
    } catch (e) {
      toast.error(t("安装更新失败"), { description: String(e) })
    }
  }

  const handleManualDownload = () => {
    const url = state.info?.download_url || state.info?.release_url
    if (url) openExternalUrl(url)
  }

  const preventClose = state.phase === "ready" || state.phase === "installing"
  const loading = isBusy(state.phase)
  const title = state.phase === "available"
    ? t("发现新版本")
    : state.phase === "ready"
      ? t("更新准备就绪")
      : state.phase === "downloading"
        ? t("正在下载更新")
        : t("检查更新")

  return (
    <>
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label={title}
        title={title}
        onClick={handleCheck}
        disabled={state.phase === "checking"}
        className={`wails-drag-none relative ${hasUpdateBadge(state.phase) ? "text-primary" : ""}`}
      >
        <RefreshCw className={loading ? "animate-spin" : undefined} />
        {hasUpdateBadge(state.phase) && (
          <span className="absolute right-1 top-1 h-1.5 w-1.5 rounded-full bg-destructive" />
        )}
      </Button>

      <Dialog
        open={open}
        onOpenChange={(next) => {
          if (preventClose && !next) return
          setOpen(next)
        }}
      >
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-md" showCloseButton={!preventClose}>
          <DialogHeader>
            <div className="flex items-center gap-2">
              <DialogTitle>{dialogTitle(state)}</DialogTitle>
              {state.info?.latest_version && (
                <Badge variant="secondary" className="text-[10px]">
                  {state.info.latest_version}
                </Badge>
              )}
            </div>
            <DialogDescription>{dialogDescription(state)}</DialogDescription>
          </DialogHeader>

          {state.info?.release_notes && ["available", "checking", "error"].includes(state.phase) && (
            <div className="min-w-0 max-h-[40vh] overflow-y-auto rounded-lg border border-border bg-muted/30 p-3 text-[13px] leading-6 wrap-anywhere">
              <Markdown>{selectReleaseNotes(state.info.release_notes, lang)}</Markdown>
            </div>
          )}

          {state.phase === "available" && state.info?.manual_only_reason && (
            <div className="flex gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-700 dark:text-amber-300">
              <AlertCircle aria-hidden className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{tBackend(state.info.manual_only_reason)}</span>
            </div>
          )}

          {state.phase === "downloading" && (
            <div className="space-y-2">
              <div className="h-2 overflow-hidden rounded-full bg-muted">
                {state.percent != null ? (
                  <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${Math.min(100, state.percent)}%` }} />
                ) : (
                  <div className="h-full w-1/3 animate-pulse rounded-full bg-primary" />
                )}
              </div>
              <p className="text-xs text-muted-foreground">{progressText(state)}</p>
            </div>
          )}

          {["verifying", "extracting"].includes(state.phase) && (
            <div className="flex items-center gap-2 rounded-lg border border-border bg-muted/30 p-3 text-xs text-muted-foreground">
              <RefreshCw className="h-4 w-4 animate-spin" />
              <span>{state.message ? tBackend(state.message) : t("正在准备更新")}</span>
            </div>
          )}

          {state.phase === "ready" && (
            <div className="flex gap-2 rounded-lg border border-primary/30 bg-primary/10 p-3 text-xs text-primary">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{t("更新已准备就绪，应用需要重启以完成安装。")}</span>
            </div>
          )}

          {state.phase === "error" && state.message && (
            <div className="flex gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-xs wrap-anywhere text-destructive">
              <AlertCircle aria-hidden className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{tBackend(state.message)}</span>
            </div>
          )}

          <DialogFooter className="gap-2 sm:gap-2">
            {state.phase === "checking" && (
              <Button disabled><RefreshCw className="animate-spin" />{t("检查中...")}</Button>
            )}
            {state.phase === "downloading" && (
              <Button variant="outline" onClick={handleCancel}>{t("取消下载")}</Button>
            )}
            {state.phase === "available" && (
              <>
                <Button variant="outline" onClick={() => setOpen(false)}>{t("关闭")}</Button>
                {state.info?.auto_install_available ? (
                  <Button onClick={handleStartUpdate}>
                    <Download className="h-4 w-4" />
                    {t("立即更新")}
                  </Button>
                ) : (
                  <>
                    <Button variant="outline" onClick={runCheck}>{t("重新检查")}</Button>
                    <Button onClick={handleManualDownload}>{t("前往下载")}</Button>
                  </>
                )}
              </>
            )}
            {state.phase === "ready" && (
              <Button onClick={handleInstall}>{t("重启并安装")}</Button>
            )}
            {state.phase === "installing" && (
              <Button disabled>{t("正在重启...")}</Button>
            )}
            {state.phase === "error" && (
              <>
                <Button variant="outline" onClick={() => setOpen(false)}>{t("关闭")}</Button>
                {state.info?.release_url && <Button variant="outline" onClick={handleManualDownload}>{t("前往下载")}</Button>}
                <Button onClick={state.info?.auto_install_available ? handleStartUpdate : runCheck}>{t("重试")}</Button>
              </>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}

function dialogTitle(state: app.UpdateState) {
  switch (state.phase) {
    case "downloading": return t("正在下载更新")
    case "verifying": return t("正在校验更新")
    case "extracting": return t("正在解压更新")
    case "ready": return t("更新准备就绪")
    case "installing": return t("正在安装更新")
    case "error": return state.info?.auto_install_available ? t("更新失败") : t("检查更新失败")
    default: return state.info?.has_update ? t("发现新版本") : t("检查更新")
  }
}

function dialogDescription(state: app.UpdateState) {
  const info = state.info
  if (!info) return t("检查 super-fofa 是否有新版本。")
  if (state.phase === "ready") return t("当前 {current}，最新 {latest}", { current: info.current_version, latest: info.latest_version })
  if (state.phase === "installing") return t("应用即将关闭并重启。")
  if (state.phase === "error") return t("更新过程中出现问题，可以重试或手动下载。")
  return t("当前 {current}，最新 {latest}", { current: info.current_version, latest: info.latest_version })
}
