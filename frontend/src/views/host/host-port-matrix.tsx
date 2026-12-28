import { useMemo, useRef, useState } from "react"
import { ArrowDown, ArrowUp, ChevronDown, ChevronRight, Copy, Search } from "lucide-react"

import { Button } from "@/components/ui/button"
import { useI18n } from "@/i18n"
import { cn } from "@/lib/utils"
import type { model } from "../../../wailsjs/go/models"
import { PortDrawer } from "./port-drawer"
import { copyText, levelLabel } from "./port-presentation"
import { defaultPortView, distinct, highestLevel, portCategories, visiblePorts, type PortSort, type PortView } from "./port-rows"

type MatrixProps = {
  result: model.HostResult
  view: PortView
  onChange: (view: PortView) => void
  onSwitchToDetail: () => void
}

function HostIdentity({ result }: { result: model.HostResult }) {
  const { t } = useI18n()
  const ip = result.ip?.trim() || result.host?.trim()
  const location = [result.country_code?.toUpperCase(), result.country_name].filter(Boolean).join(" ")
  const org = [result.asn ? `AS${result.asn}` : "", result.org?.trim()].filter(Boolean).join(" ")
  const place = [location, org].filter(Boolean).join(" · ")

  return (
    <div className="min-w-0">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 tabular-nums">
        <div className="flex min-w-0 items-center gap-1.5">
          <h2 className="truncate text-lg leading-tight font-semibold tracking-tight">{ip || "—"}</h2>
          {ip && (
            <Button variant="ghost" size="icon-xs" className="text-muted-foreground" title={t("复制 IP")}
              aria-label={t("复制 IP")} onClick={() => void copyText(ip)}>
              <Copy className="size-3.5" />
            </Button>
          )}
        </div>
        <div className="flex flex-wrap items-baseline gap-x-2 text-xs text-muted-foreground">
          <span>{t("主机更新时间")} <span className="font-medium text-foreground/85">{result.update_time?.trim() || "—"}</span></span>
          <span className="whitespace-nowrap">·&ensp;{t("用时 {n} ms", { n: result.elapsed_ms })}</span>
        </div>
      </div>
      {place && <div className="mt-0.5 truncate text-[13px] text-muted-foreground" title={place}>{place}</div>}
    </div>
  )
}

function Summary({ result, onSwitchToDetail }: Pick<MatrixProps, "result" | "onSwitchToDetail">) {
  const { t } = useI18n()
  const ports = [...(result.port ?? [])].sort((a, b) => a - b)
  const groups: [string, string[]][] = [
    [t("协议"), result.protocol ?? []],
    [t("产品"), result.product ?? []],
    [t("分类"), result.category ?? []],
  ]

  return (
    <section className="min-h-0 flex-1 overflow-auto border-t px-(--host-pad) py-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-semibold">{t("开放端口")} <span className="ml-1 text-muted-foreground">{ports.length}</span></h3>
          <p className="mt-1 text-[13px] text-muted-foreground">{t("切换到详情可查看端口对应的产品。")}</p>
        </div>
        <Button onClick={onSwitchToDetail}>{t("查看详情")}<ChevronRight /></Button>
      </div>
      <div className="my-5 flex flex-wrap gap-2">
        {ports.map((port) => (
          <Button key={port} variant="secondary" title={t("复制 IP:端口")}
            className="rounded-md px-4 tabular-nums" onClick={() => void copyText(`${result.ip || result.host}:${port}`)}>
            {port}
          </Button>
        ))}
        {!ports.length && <span className="text-muted-foreground">{t("没有端口数据")}</span>}
      </div>
      <dl>
        {groups.map(([label, values]) => (
          <div key={label} className="grid gap-2 border-t py-4 leading-7 @lg:grid-cols-[120px_minmax(0,1fr)]">
            <dt className="font-medium">{label} <span className="ml-1 text-muted-foreground">{values.length}</span></dt>
            <dd className="wrap-anywhere">{values.join(" · ") || "—"}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

function PortTable({ rows, result, view, onChange }: Omit<MatrixProps, "onSwitchToDetail"> & { rows: model.HostPort[] }) {
  const { t } = useI18n()
  const [index, setIndex] = useState(-1)
  const table = useRef<HTMLTableElement>(null)
  const ip = result.ip || result.host
  const { sort } = view

  function sortHeader(key: PortSort["key"], label: string, className?: string) {
    const active = sort.key === key
    const Arrow = sort.ascending ? ArrowUp : ArrowDown
    return (
      <th className={className} aria-sort={active ? (sort.ascending ? "ascending" : "descending") : "none"}>
        <button type="button" className="inline-flex items-center gap-1 hover:text-foreground"
          onClick={() => onChange({ ...view, sort: { key, ascending: !active || !sort.ascending } })}>
          {label}{active && <Arrow className="size-3.5" />}
        </button>
      </th>
    )
  }

  function rowAt(i: number) {
    return table.current?.tBodies[0]?.rows[i]
  }

  function dismiss() {
    const button = rowAt(index)?.querySelector("button")
    setIndex(-1)
    requestAnimationFrame(() => button?.focus({ preventScroll: true }))
  }

  return (
    <>
      <div className="min-h-0 flex-1 scroll-pt-9 overflow-auto px-(--host-pad) [scrollbar-width:thin]">
        <table ref={table} className="w-full table-fixed border-separate border-spacing-0 text-left text-[13px] tabular-nums">
          <colgroup>
            <col className="w-[72px] @3xl:w-[10%]" />
            <col className="w-[100px] @3xl:w-[14%]" />
            <col />
            <col className="hidden w-[27%] @3xl:table-column" />
            <col className="hidden w-[106px] @xl:table-column @5xl:w-[12%]" />
            <col className="w-7 @xl:w-[68px]" />
          </colgroup>
          <thead className="sticky top-0 z-10 bg-muted text-[13px] text-muted-foreground">
            <tr className="h-9 [&>th]:px-2 [&>th]:font-medium">
              {sortHeader("port", t("端口"), "rounded-l-md")}
              {sortHeader("protocol", t("协议"))}
              <th>{t("产品")}</th>
              <th className="hidden @3xl:table-cell">{t("分类")}</th>
              {sortHeader("level", t("最高层级"), "hidden @xl:table-cell")}
              <th className="rounded-r-md" aria-label={t("操作")} />
            </tr>
          </thead>
          <tbody>
            {rows.map((row, i) => {
              const names = distinct((row.products ?? []).map((product) => product.product ?? "")).join(" · ")
              const categories = portCategories(row).join(" · ")
              return (
                <tr
                  key={`${row.port}-${row.protocol}-${i}`}
                  className={cn(
                    "group h-[clamp(40px,calc((100dvh-288px)/12),56px)] cursor-pointer hover:bg-muted/60 [&>td]:border-b [&>td]:border-border/70 [&>td]:px-2 [&>td]:py-1",
                    i === index && "bg-blue-500/10",
                  )}
                  onClick={() => setIndex(i)}
                >
                  <td>
                    <button type="button" aria-haspopup="dialog" aria-expanded={index === i}
                      aria-label={t("查看端口 {port} 详情", { port: row.port })}
                      className={cn("font-semibold", index === i && "text-blue-700 dark:text-blue-300")}>
                      {row.port}
                    </button>
                  </td>
                  <td title={row.protocol} className="truncate uppercase">{row.protocol || "—"}</td>
                  <td title={names} className="truncate">{names || <span className="text-muted-foreground">{t("未识别")}</span>}</td>
                  <td title={categories} className="hidden truncate text-[13px] text-muted-foreground @3xl:table-cell">{categories || "—"}</td>
                  <td className="hidden text-[13px] text-muted-foreground @xl:table-cell">{levelLabel(highestLevel(row))}</td>
                  <td>
                    <div className="flex items-center justify-end gap-1 text-muted-foreground">
                      <Button variant="ghost" size="icon-sm" title={t("复制 IP:端口")} aria-label={t("复制 IP:端口")}
                        className="invisible hidden group-focus-within:visible group-hover:visible @xl:inline-flex"
                        onClick={(event) => {
                          event.stopPropagation()
                          void copyText(`${ip}:${row.port}`)
                        }}>
                        <Copy className="size-3.5" />
                      </Button>
                      <ChevronRight className="size-3.5 shrink-0" />
                    </div>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
        {!rows.length && (
          <div className="flex flex-col items-center gap-3 py-12 text-muted-foreground">
            {result.ports?.length ? (
              <>
                {t("没有匹配结果")}
                <Button variant="outline" onClick={() => onChange(defaultPortView())}>{t("清除筛选")}</Button>
              </>
            ) : t("没有端口详情数据")}
          </div>
        )}
      </div>
      <PortDrawer
        rows={rows}
        index={index}
        ip={ip}
        updateTime={result.update_time}
        onIndexChange={(next) => {
          setIndex(next)
          rowAt(next)?.scrollIntoView({ block: "nearest" })
        }}
        onDismiss={dismiss}
      />
    </>
  )
}

export function HostPortMatrix({ result, view, onChange, onSwitchToDetail }: MatrixProps) {
  const { t } = useI18n()
  const categories = useMemo(() => distinct((result.ports ?? []).flatMap(portCategories)), [result])
  const rows = useMemo(() => visiblePorts(result.ports ?? [], view), [result, view])
  const protocols = distinct(rows.map((row) => row.protocol ?? ""))
  const products = distinct(rows.flatMap((row) => (row.products ?? []).map((p) => p.product ?? "")))

  return (
    <div className="flex min-h-0 flex-1 flex-col [--host-pad:16px] @3xl:[--host-pad:24px] @5xl:[--host-pad:32px]">
      <div className="flex shrink-0 flex-col gap-x-4 gap-y-2 px-(--host-pad) py-2.5 @2xl:flex-row @2xl:items-center @2xl:justify-between">
        <HostIdentity result={result} />
        {result.detail && (
          <div className="flex shrink-0 items-center gap-2 text-[13px]">
            <label className="flex h-8 min-w-0 flex-1 items-center gap-2 rounded-md border px-2.5 focus-within:border-ring @2xl:w-52">
              <Search className="size-3.5 shrink-0 text-muted-foreground" />
              <input type="search" aria-label={t("搜索端口、协议或产品")} placeholder={t("搜索端口、协议或产品")}
                className="min-w-0 flex-1 bg-transparent outline-none placeholder:text-muted-foreground"
                value={view.search} onChange={(e) => onChange({ ...view, search: e.target.value })} />
            </label>
            <label className="relative flex h-8 max-w-40 items-center gap-2 rounded-md border px-2.5 focus-within:border-ring">
              <span className="truncate">{view.category || t("全部分类")}</span>
              <ChevronDown className="size-3.5 shrink-0 text-muted-foreground" />
              <select className="absolute inset-0 w-full cursor-pointer opacity-0" aria-label={t("按分类筛选")}
                value={view.category} onChange={(e) => onChange({ ...view, category: e.target.value })}>
                <option value="">{t("全部分类")}</option>
                {categories.map((category) => <option key={category} value={category}>{category}</option>)}
              </select>
            </label>
          </div>
        )}
      </div>
      {result.detail ? (
        <>
          <PortTable result={result} rows={rows} view={view} onChange={onChange} />
          <div className="flex shrink-0 flex-wrap gap-x-3 border-t px-(--host-pad) py-2.5 text-xs text-muted-foreground tabular-nums">
            <span>{t("共 {n} 个端口", { n: rows.length })}</span>
            <span>·</span><span>{t("{n} 种协议", { n: protocols.length })}</span>
            <span>·</span><span>{t("{n} 个产品", { n: products.length })}</span>
          </div>
        </>
      ) : <Summary result={result} onSwitchToDetail={onSwitchToDetail} />}
    </div>
  )
}
