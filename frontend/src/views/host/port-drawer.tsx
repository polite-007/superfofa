import { ChevronLeft, ChevronRight, Copy, ExternalLink, X } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet"
import { useI18n } from "@/i18n"
import { buildAssetUrl } from "@/lib/asset-url"
import { openExternalUrl } from "@/lib/open-url"
import type { model } from "../../../wailsjs/go/models"
import { copyText, levelLabel } from "./port-presentation"
import { highestLevel } from "./port-rows"

type PortDrawerProps = {
  rows: model.HostPort[]
  index: number
  ip: string
  updateTime: string
  onIndexChange: (index: number) => void
  onDismiss: () => void
}

export function PortDrawer({ rows, index, ip, updateTime, onIndexChange, onDismiss }: PortDrawerProps) {
  const { t } = useI18n()
  const row = rows[index]

  function move(delta: number) {
    const next = index + delta
    if (rows[next]) onIndexChange(next)
  }

  return (
    <Sheet open={Boolean(row)} onOpenChange={(open) => { if (!open) onDismiss() }}>
      <SheetContent
        side="right"
        overlayClassName="supports-backdrop-filter:backdrop-blur-none"
        showCloseButton={false}
        className="gap-0 [--inset:clamp(18px,2vw,28px)] data-[side=right]:w-[min(100vw-24px,clamp(388px,35vw,480px))] data-[side=right]:sm:max-w-none"
        onCloseAutoFocus={(event) => event.preventDefault()}
        onKeyDown={(event) => {
          if (event.altKey || event.metaKey || event.ctrlKey || event.shiftKey) return
          if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return
          event.preventDefault()
          move(event.key === "ArrowDown" ? 1 : -1)
        }}
      >
        <div className="flex h-[54px] shrink-0 items-center justify-between border-b px-(--inset)">
          <SheetTitle className="text-sm font-semibold">{t("端口详情")}</SheetTitle>
          <SheetClose asChild>
            <Button variant="ghost" size="icon-sm" className="-mr-1.5 text-muted-foreground" aria-label={t("关闭")}>
              <X className="size-[18px]" />
            </Button>
          </SheetClose>
        </div>
        {row && (
          <>
            <PortDetails key={index} row={row} ip={ip} updateTime={updateTime} />
            <div className="flex h-14 shrink-0 items-center justify-between border-t px-(--inset)">
              <Button variant="ghost" className="-ml-2 text-[13px]" disabled={index === 0} onClick={() => move(-1)}>
                <ChevronLeft className="size-3.5" />
                {t("上一个")}
              </Button>
              <span className="text-xs text-muted-foreground tabular-nums">{index + 1} / {rows.length}</span>
              <Button variant="ghost" className="-mr-2 text-[13px]" disabled={index === rows.length - 1} onClick={() => move(1)}>
                {t("下一个")}
                <ChevronRight className="size-3.5" />
              </Button>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  )
}

function PortDetails({ row, ip, updateTime }: { row: model.HostPort; ip: string; updateTime: string }) {
  const { t } = useI18n()
  const protocol = row.protocol?.trim() ?? ""
  const web = /^https?$/i.test(protocol)
  const address = `${ip}:${row.port}`
  const url = web ? buildAssetUrl({ host: ip, protocol, port: String(row.port) }) : ""
  const products = row.products ?? []
  const highest = highestLevel(row)

  return (
    <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-(--inset) py-6">
      <div className="flex items-center gap-2" aria-live="polite" aria-atomic="true">
        <strong className="text-lg leading-tight font-semibold tracking-tight tabular-nums">{row.port}</strong>
        <span className="text-sm font-medium break-all uppercase">{protocol || "—"}</span>
      </div>
      <SheetDescription className="mt-1 text-[13px] break-all">{url || address}</SheetDescription>
      <p className="mt-2 text-[13px] text-muted-foreground">
        {t("主机更新时间")} <span className="text-foreground tabular-nums">{updateTime?.trim() || "—"}</span>
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        <Button variant="outline" className="text-[13px]" onClick={() => void copyText(address)}>
          <Copy className="size-3.5" />
          {t("复制 IP:端口")}
        </Button>
        {url && (
          <Button className="text-[13px]" onClick={() => openExternalUrl(url)}>
            <ExternalLink className="size-3.5" />
            {t("打开站点")}
          </Button>
        )}
      </div>
      <div className="mt-5 flex flex-wrap items-center gap-3 text-[13px] text-muted-foreground">
        <span>{web ? t("网站资产") : t("协议资产")}</span>
        {highest > 0 && <span className="border-l pl-3">{t("最高层级")}　{levelLabel(highest)}</span>}
      </div>
      <h3 className="mt-6 border-t pt-6 text-sm font-semibold">
        {t("产品指纹")} <span className="ml-1 text-[13px] font-normal text-muted-foreground">{products.length}</span>
      </h3>
      {products.length === 0 ? (
        <p className="mt-4 text-[13px] text-muted-foreground">{t("FOFA 未匹配到该端口的指纹")}</p>
      ) : (
        <ul className="mt-2 divide-y">
          {products.map((product, i) => (
            <li key={i} className="flex items-center justify-between gap-3 py-3">
              <div className="min-w-0 wrap-anywhere">
                <div className="text-[13px] font-medium">{product.product || "—"}</div>
                <div className="mt-0.5 text-[13px] text-muted-foreground">{product.category || "—"}</div>
              </div>
              <span className="shrink-0 text-right text-[13px] text-muted-foreground">
                {levelLabel(product.level)}
                {product.sort_hard_code === 1 && <span className="block">{t("硬件")}</span>}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
