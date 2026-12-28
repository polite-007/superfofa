import { useCallback, useEffect, useState } from "react"
import { toast } from "sonner"
import { AlertCircle, Plus, RotateCw, X } from "lucide-react"
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { QueryHost } from "../../../wailsjs/go/app/App"
import { tBackend, useI18n } from "@/i18n"
import { model } from "../../../wailsjs/go/models"
import { HostSearchBox, isIPv4String } from "./search-box"
import { HostHistoryList } from "./history-list"
import { useHostHistory } from "./use-host-history"
import { HostPortMatrix } from "./host-port-matrix"
import { HostToolbar } from "./host-toolbar"
import { defaultPortView, type PortView } from "./port-rows"

type Tab = { id: string; seq: number } // 标题渲染时按当前语言生成

// 序号按现有标签的最大值 +1（不用模块级计数器：StrictMode 下初始化会执行两次，首个标签会变成 2）
function createTab(maxSeq = 0): Tab {
  const seq = maxSeq + 1
  return { id: `host-tab-${seq}-${Date.now()}`, seq }
}

const MAX_TABS = 5

type TabHostState = {
  host: string
  detail: boolean
  result: model.HostResult | null
  loading: boolean
  error: string | null
  submitted: boolean
  view: PortView
}

function initialTabState(): TabHostState {
  return {
    host: "",
    // 默认详情模式：直接拿到端口级协议 / 产品 / 层级，普通模式只返回汇总列表
    detail: true,
    result: null,
    loading: false,
    error: null,
    submitted: false,
    view: defaultPortView(),
  }
}

export function HostView() {
  const { t: tr } = useI18n()
  const [tabs, setTabs] = useState<Tab[]>(() => [createTab(0)])
  const [activeId, setActiveId] = useState(() => tabs[0]?.id ?? "")
  const [states, setStates] = useState<Record<string, TabHostState>>(() => ({
    [tabs[0].id]: initialTabState(),
  }))

  const hostHistory = useHostHistory()
  const { history, add, remove, clear } = hostHistory
  const active = states[activeId]

  const patch = useCallback((id: string, p: Partial<TabHostState>) => {
    setStates((prev) => ({ ...prev, [id]: { ...prev[id], ...p } }))
  }, [])

  function openNewTab(): Tab | null {
    if (tabs.length >= MAX_TABS) {
      toast.warning(tr("最多同时存在 {n} 个主机标签", { n: MAX_TABS }))
      return null
    }
    const t = createTab(Math.max(0, ...tabs.map((x) => x.seq ?? 0)))
    setTabs((prev) => [...prev, t])
    setStates((prev) => ({ ...prev, [t.id]: initialTabState() }))
    setActiveId(t.id)
    return t
  }

  function addTab() {
    openNewTab()
  }

  function closeTab(id: string) {
    setTabs((prev) => {
      if (prev.length <= 1) return prev
      const idx = prev.findIndex((t) => t.id === id)
      const next = prev.filter((t) => t.id !== id)
      if (activeId === id) {
        const fallback = next[Math.min(idx, next.length - 1)]
        setActiveId(fallback.id)
      }
      return next
    })
    setStates((prev) => {
      const next = { ...prev }
      delete next[id]
      return next
    })
  }

  const runQuery = useCallback(
    async (id: string, over?: Partial<TabHostState>) => {
      // 新建 tab 首次查询时 states[id] 可能尚未注入，回退到初始状态
      const cur = states[id] ?? initialTabState()
      const next = { ...cur, ...over }
      const host = next.host.trim()
      if (!host) {
        toast.warning(tr("请输入 IPv4 地址"))
        return
      }
      if (!isIPv4String(host)) {
        toast.error(tr("请输入合法的 IPv4 地址"))
        return
      }
      // 启动新查询：清掉旧 result，让骨架正确显示（切换普通/详情时旧数据结构不兼容）
      patch(id, { ...over, loading: true, error: null, result: null, view: defaultPortView() })
      try {
        const res = await QueryHost({ host, detail: next.detail })
        patch(id, { loading: false, result: res, error: null, submitted: true })
      } catch (e) {
        const msg = e instanceof Error ? e.message : String(e)
        patch(id, { loading: false, error: msg })
        if (msg.includes("没有可用的 FOFA 账号")) {
          toast.error(tr("没有可用的 FOFA 账号"), {
            description: tr("已跳转到配置页，请添加并检测账号"),
          })
          window.dispatchEvent(new CustomEvent("superfofa:open-config"))
        } else {
          toast.error(tr("查询失败"), { description: msg })
        }
      }
    },
    [states, patch],
  )

  function handleSearch(id: string, value?: string) {
    const cur = states[id]
    if (!cur || cur.loading) return
    const host = (value ?? cur.host).trim()
    if (!host) {
      toast.warning(tr("请输入 IPv4 地址"))
      return
    }
    if (!isIPv4String(host)) {
      toast.error(tr("请输入合法的 IPv4 地址"))
      return
    }
    add(host)
    runQuery(id, { host, submitted: true })
  }

  function handleDetailChange(id: string, detail: boolean) {
    const cur = states[id]
    if (!cur || cur.detail === detail) return
    // 只在已提交（有结果或正在请求）时才重新请求；否则只切换标记
    if (cur.submitted) {
      runQuery(id, { detail })
    } else {
      patch(id, { detail })
    }
  }

  // 监听来自 query 页的 ip 跳转事件：新开一个 tab 承接，不占用已有标签
  useEffect(() => {
    const handler = (e: Event) => {
      const ce = e as CustomEvent<{ ip?: string }>
      const ip = ce.detail?.ip?.trim()
      if (!ip || !isIPv4String(ip)) return
      const t = openNewTab()
      if (!t) return
      add(ip)
      runQuery(t.id, { host: ip, submitted: true })
    }
    window.addEventListener("superfofa:open-host", handler)
    return () => window.removeEventListener("superfofa:open-host", handler)
  }, [states, add, patch, runQuery])

  return (
    <Tabs
      value={activeId}
      onValueChange={setActiveId}
      className="@container flex h-full min-w-0 flex-col gap-0"
    >
      <div className="flex min-h-12 shrink-0 items-center gap-1 border-b px-3 @3xl:px-4 @5xl:px-6">
        <TabsList variant="line" className="min-w-0 justify-start overflow-x-auto overflow-y-hidden bg-transparent p-0 [scrollbar-width:none] group-data-horizontal/tabs:h-12">
          {tabs.map((t) => (
            <TabsTrigger
              key={t.id}
              value={t.id}
              title={states[t.id]?.host}
              className="group relative h-10 flex-none gap-1.5 rounded-md px-2.5 pr-6 text-[13px]"
            >
              <span className="max-w-28 truncate">{tr("主机 {n}", { n: t.seq ?? tabs.indexOf(t) + 1 })}</span>
              {tabs.length > 1 && (
                <span
                  role="button"
                  tabIndex={0}
                  aria-label={tr("关闭标签")}
                  onClick={(e) => {
                    e.stopPropagation()
                    closeTab(t.id)
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault()
                      e.stopPropagation()
                      closeTab(t.id)
                    }
                  }}
                  className="absolute right-1 top-1/2 flex size-4 -translate-y-1/2 items-center justify-center rounded-sm text-muted-foreground hover:bg-muted hover:text-foreground"
                >
                  <X className="size-3" />
                </span>
              )}
            </TabsTrigger>
          ))}
        </TabsList>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={tr("新建主机查询")}
          title={tr("新建主机标签")}
          onClick={addTab}
          className="h-7 w-7"
        >
          <Plus />
        </Button>
        {active?.submitted && (
          <HostToolbar
            key={activeId}
            host={active.host}
            detail={active.detail}
            loading={active.loading}
            history={hostHistory}
            onQuery={(host) => handleSearch(activeId, host)}
            onModeChange={(detail) => handleDetailChange(activeId, detail)}
            onRefresh={() => runQuery(activeId)}
          />
        )}
      </div>

      {tabs.map((t) => {
        const st = states[t.id] ?? initialTabState()
        return (
          <TabsContent
            key={t.id}
            value={t.id}
            className="@container flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden"
          >
            {st.submitted ? (
              <>
                {st.loading && (
                  <div className="space-y-4 overflow-hidden p-6" aria-busy="true">
                    <Skeleton className="h-7 w-48" />
                    <Skeleton className="mb-7 h-4 w-72" />
                    {Array.from({ length: 10 }, (_, i) => <Skeleton key={i} className="h-7 w-full" />)}
                  </div>
                )}
                {st.error && (
                  <div role="alert" className="m-5 flex items-center gap-3 rounded-lg border p-3 text-sm text-destructive">
                    <AlertCircle className="size-4 shrink-0" />
                    <span className="min-w-0 flex-1 wrap-anywhere">{tBackend(st.error)}</span>
                    <Button variant="ghost" size="sm" onClick={() => runQuery(t.id)}>
                      <RotateCw />{tr("重试")}
                    </Button>
                  </div>
                )}
                {st.result && (
                  <HostPortMatrix
                    result={st.result}
                    view={st.view}
                    onChange={(view) => patch(t.id, { view })}
                    onSwitchToDetail={() => handleDetailChange(t.id, true)}
                  />
                )}
              </>
            ) : (
              // 空态
              <div className="flex flex-1 flex-col items-center justify-start gap-8 overflow-auto p-6 pt-[30vh]">
                <div className="flex w-full max-w-2xl flex-col items-center gap-3">
                  <h2 className="text-lg font-semibold">{tr("主机画像查询")}</h2>
                  <p className="text-sm text-muted-foreground">
                    {tr("输入 IPv4 地址查看主机的协议、端口、产品画像")}
                  </p>
                  <HostSearchBox
                    value={st.host}
                    onChange={(v) => patch(t.id, { host: v })}
                    onSearch={() => handleSearch(t.id)}
                    searching={st.loading}
                    autoFocus
                  />
                </div>
                <HostHistoryList
                  history={history}
                  onPick={(host) => handleSearch(t.id, host)}
                  onRemove={remove}
                  onClear={clear}
                />
              </div>
            )}
          </TabsContent>
        )
      })}
    </Tabs>
  )
}
