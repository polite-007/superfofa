import { useSyncExternalStore } from "react"
import { EN } from "./en"

export type Lang = "zh" | "en"
export type I18nParams = Record<string, string | number>

const STORAGE_KEY = "superfofa.lang"

const listeners = new Set<() => void>()

function detectLang(): Lang {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (stored === "zh" || stored === "en") return stored
    return navigator.language?.toLowerCase().startsWith("en") ? "en" : "zh"
  } catch {
    return "zh"
  }
}

function applyDocumentLang(next: Lang) {
  try {
    document.documentElement.lang = next === "en" ? "en" : "zh-CN"
  } catch {
    // 非浏览器环境忽略
  }
}

let lang: Lang = detectLang()
applyDocumentLang(lang)

export function getLang(): Lang {
  return lang
}

export function setLang(next: Lang) {
  if (next === lang) return
  lang = next
  try {
    localStorage.setItem(STORAGE_KEY, next)
  } catch {
    // localStorage 不可用时静默降级
  }
  applyDocumentLang(next)
  listeners.forEach((fn) => fn())
}

export function toggleLang() {
  setLang(lang === "zh" ? "en" : "zh")
}

function subscribe(fn: () => void): () => void {
  listeners.add(fn)
  return () => {
    listeners.delete(fn)
  }
}

/**
 * 翻译函数：以中文原文为 key。
 * - 英文词典命中 → 返回英文
 * - 未命中 → 原样返回中文（新增文案漏翻时界面不会空白）
 * - 支持 {name} 插值：t("共 {n} 条", { n: 3 })
 */
export function t(key: string, params?: I18nParams): string {
  let text = lang === "en" ? (EN[key] ?? key) : key
  if (params) {
    text = text.replace(/\{(\w+)\}/g, (match, name: string) =>
      Object.prototype.hasOwnProperty.call(params, name) ? String(params[name]) : match,
    )
  }
  return text
}

/**
 * 翻译 Go 后端返回的状态消息。
 * 后端消息可能带动态数字（如“正在导出第 3 项，第 1 页”），
 * 先按已知模式匹配插值，其余走普通词典；未命中时原样返回中文。
 */
export function tBackend(message: string): string {
  const dynamic = message.match(/^正在导出第 (\d+) 项，第 (\d+) 页$/)
  if (dynamic) {
    return t("正在导出第 {item} 项，第 {page} 页", { item: dynamic[1], page: dynamic[2] })
  }
  return t(message)
}

/** 组件内使用：语言变化时触发重渲染 */
export function useI18n() {
  const current = useSyncExternalStore(subscribe, getLang, getLang)
  return { lang: current, setLang, toggleLang, t }
}
