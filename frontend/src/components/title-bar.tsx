import { useEffect, useState } from "react"
import { Minus, Maximize2, Minimize2, X, Sun, Moon, Github, Languages } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { useTheme } from "@/hooks/use-theme"
import { SkinPicker } from "@/components/skin-picker"
import { VersionDialog } from "@/views/version/version-dialog"
import { CheckUpdateButton } from "@/views/version/check-update"
import {
  WindowMinimise,
  WindowToggleMaximise,
  EventsOn,
  EventsOff,
} from "../../wailsjs/runtime/runtime"
import { openExternalUrl } from "@/lib/open-url"
import { useI18n } from "@/i18n"
import { RequestQuit } from "../../wailsjs/go/app/App"

const GITHUB_URL = "https://github.com/polite-007/superfofa"

const SLOGANS = [
  "喜欢的话给我点个star吧",
  "网络安全就是国家安全",
  "fofa就是最x的",
  "天才开发工程师陨落",
  "麻烦给我个fofa-key吧"
]

export function TitleBar() {
  const [maximised, setMaximised] = useState(false)
  const [sloganIndex, setSloganIndex] = useState(0)
  const { theme, toggle } = useTheme()
  const { t, toggleLang } = useI18n()

  useEffect(() => {
    // 监听 Wails 窗口最大化/还原事件，同步图标状态
    const onMax = () => setMaximised(true)
    const onUnmax = () => setMaximised(false)
    EventsOn("wails:window:maximised", onMax)
    EventsOn("wails:window:unmaximised", onUnmax)
    return () => {
      EventsOff("wails:window:maximised")
      EventsOff("wails:window:unmaximised")
    }
  }, [])

  return (
    <div
      className="wails-drag flex h-9 shrink-0 items-center justify-between border-b border-border bg-background/80 px-2 backdrop-blur select-none"
      onDoubleClick={() => WindowToggleMaximise()}
    >
      {/* 左侧：标题 + 标语 */}
      <div
        className="flex min-w-0 items-center gap-2 px-2"
        onDoubleClick={(e) => e.stopPropagation()}
      >
        <span className="truncate text-xs font-medium text-foreground/80">
          super-fofa
        </span>
        <Separator orientation="vertical" className="h-7 max-sm:hidden" />
        <Button
          variant="ghost"
          size="sm"
          title={t("点击切换标语")}
          onClick={() => setSloganIndex((i) => (i + 1) % SLOGANS.length)}
          className="wails-drag-none h-7 px-2 text-xs text-foreground/55 hover:text-foreground/80 max-sm:hidden"
        >
          {t(SLOGANS[sloganIndex])}
        </Button>
      </div>

      {/* 右侧：版本日志、语言、皮肤、明暗切换和窗口控制 */}
      <div
        className="flex shrink-0 items-center gap-0.5"
        onDoubleClick={(e) => e.stopPropagation()}
      >
        <CheckUpdateButton />
        <VersionDialog />
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={t("切换语言")}
          title={t("切换语言")}
          onClick={toggleLang}
          className="wails-drag-none"
        >
          <Languages />
        </Button>
        <SkinPicker />
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={t("切换主题")}
          title={theme === "dark" ? t("切换到浅色") : t("切换到深色")}
          onClick={toggle}
          className="wails-drag-none"
        >
          {theme === "dark" ? <Sun /> : <Moon />}
        </Button>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label="GitHub"
          title={t("GitHub 仓库")}
          onClick={() => openExternalUrl(GITHUB_URL)}
          className="wails-drag-none"
        >
          <Github />
        </Button>
        <Separator orientation="vertical" className="mx-2 h-7" />
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={t("最小化")}
          onClick={() => WindowMinimise()}
          className="wails-drag-none"
        >
          <Minus />
        </Button>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={maximised ? t("还原") : t("最大化")}
          onClick={() => WindowToggleMaximise()}
          className="wails-drag-none"
        >
          {maximised ? <Minimize2 /> : <Maximize2 />}
        </Button>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={t("关闭")}
          onClick={() => RequestQuit()}
          className="wails-drag-none hover:bg-destructive hover:text-destructive-foreground"
        >
          <X />
        </Button>
      </div>
    </div>
  )
}
