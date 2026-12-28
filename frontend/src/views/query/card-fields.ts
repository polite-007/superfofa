import { COLUMN_MAP, TIER_LABEL, type Tier } from "./columns"
import { CERTIFICATE_FIELDS } from "./card-certificate"
import { appendPort, buildAssetUrl, splitUrlScheme, stripUrlScheme } from "@/lib/asset-url"

export type CardFieldGroup = "通用" | "网站" | "协议"

export type CardFieldDef = {
  key: string
  label: string
  tier: Tier
  group: CardFieldGroup
  fields: string[]
  render?: (row: Record<string, string>) => string
  mono?: boolean
  /** 长文本代码块（Header / Banner / Body） */
  block?: boolean
  blockTag?: string
}

export type CardTier = Exclude<Tier, "free">

export type CardSettings = {
  tier: CardTier
  fields: string[]
}

/** 卡片身份区固定请求的 FOFA 字段 */
export const CARD_IDENTITY_FIELDS = [
  "ip",
  "port",
  "protocol",
  "host",
  "title",
  "domain",
  "link",
  "status_code",
]

export const MAX_CARD_FIELDS = 12

export const CARD_TIER_ORDER: Record<Tier, number> = {
  free: 0,
  personal: 1,
  professional: 2,
  business: 3,
  enterprise: 4,
}

export const CARD_TIER_OPTIONS: Array<{
  value: CardTier
  label: string
  desc: string
}> = [
  { value: "personal", label: TIER_LABEL.personal, desc: "免费 + 个人字段" },
  { value: "professional", label: TIER_LABEL.professional, desc: "再加专业字段" },
  { value: "business", label: TIER_LABEL.business, desc: "再加商业字段" },
  { value: "enterprise", label: TIER_LABEL.enterprise, desc: "开放全部字段" },
]

export const CARD_TIER_AVAILABLE: Record<CardTier, string> = {
  personal: "免费 / 个人",
  professional: "免费 / 个人 / 专业",
  business: "免费 / 个人 / 专业 / 商业",
  enterprise: "全部字段",
}

export const DEFAULT_CARD_TIER: CardTier = "professional"
export const DEFAULT_CARD_FIELDS = [
  "domain",
  "location",
  "asn_org",
  "os_server",
  "product",
  "cert",
  "tls.version",
  "header",
  "banner",
  "lastupdatetime",
]

function fromColumn(
  key: string,
  group: CardFieldGroup,
  extra: Partial<Pick<CardFieldDef, "block" | "blockTag">> = {},
): CardFieldDef {
  const column = COLUMN_MAP[key]
  if (!column) throw new Error(`未知卡片字段：${key}`)
  return {
    key,
    label: column.label,
    tier: column.tier,
    group,
    fields: column.fields,
    render: column.render,
    mono: column.mono,
    ...extra,
  }
}

const CARD_FIELD_LIST: CardFieldDef[] = [
  // 通用
  fromColumn("domain", "通用"),
  fromColumn("location", "通用"),
  fromColumn("os_server", "通用"),
  fromColumn("asn_org", "通用"),
  fromColumn("lastupdatetime", "通用"),
  // 网站
  fromColumn("header", "网站", { block: true, blockTag: "HEADER" }),
  fromColumn("body", "网站", { block: true, blockTag: "BODY" }),
  { ...fromColumn("cert", "网站"), fields: CERTIFICATE_FIELDS },
  fromColumn("jarm", "网站"),
  fromColumn("tls.version", "网站"),
  fromColumn("tls.ja3s", "网站"),
  fromColumn("header_hash", "网站"),
  fromColumn("cname", "网站"),
  // 协议
  fromColumn("banner", "协议", { block: true, blockTag: "BANNER" }),
  fromColumn("base_protocol", "协议"),
  fromColumn("product", "协议"),
  fromColumn("product_category", "协议"),
  fromColumn("product.version", "协议"),
  fromColumn("banner_hash", "协议"),
  fromColumn("structinfo", "协议"),
]

export const CARD_FIELD_MAP: Record<string, CardFieldDef> = Object.fromEntries(
  CARD_FIELD_LIST.map((field) => [field.key, field]),
)

export const CARD_FIELD_LIST_ALL = CARD_FIELD_LIST

export const CARD_FIELD_GROUPS: CardFieldGroup[] = ["通用", "网站", "协议"]

export function cardFieldsByGroup(group: CardFieldGroup): CardFieldDef[] {
  return CARD_FIELD_LIST.filter((field) => field.group === group)
}

export function isCardFieldSupported(field: CardFieldDef, tier: CardTier): boolean {
  return CARD_TIER_ORDER[field.tier] <= CARD_TIER_ORDER[tier]
}

export function supportedCardFields(tier: CardTier): CardFieldDef[] {
  return CARD_FIELD_LIST.filter((field) => isCardFieldSupported(field, tier))
}

export function isCardTier(value: unknown): value is CardTier {
  return (
    value === "personal" ||
    value === "professional" ||
    value === "business" ||
    value === "enterprise"
  )
}

export function normalizeCardSettings(value: unknown): CardSettings {
  const fallback: CardSettings = {
    tier: DEFAULT_CARD_TIER,
    fields: [...DEFAULT_CARD_FIELDS],
  }
  if (!value || typeof value !== "object") return fallback
  const raw = value as { tier?: unknown; fields?: unknown }
  const tier = isCardTier(raw.tier) ? raw.tier : DEFAULT_CARD_TIER
  const rawFields = Array.isArray(raw.fields)
    ? raw.fields.filter((key): key is string => typeof key === "string")
    : []
  const seen = new Set<string>()
  const fields = rawFields
    .filter((key) => {
      const def = CARD_FIELD_MAP[key]
      if (!def || !isCardFieldSupported(def, tier) || seen.has(key)) return false
      seen.add(key)
      return true
    })
    .slice(0, MAX_CARD_FIELDS)
  if (fields.length === 0) {
    const defaults = DEFAULT_CARD_FIELDS.filter((key) => {
      const def = CARD_FIELD_MAP[key]
      return def && isCardFieldSupported(def, tier)
    })
    return { tier, fields: defaults }
  }
  return { tier, fields }
}

export function cardFieldsToFOFAFields(fields: string[], tier: CardTier): string[] {
  const out: string[] = []
  const seen = new Set<string>()
  for (const key of fields) {
    const def = CARD_FIELD_MAP[key]
    if (!def || !isCardFieldSupported(def, tier)) continue
    for (const field of def.fields) {
      if (seen.has(field)) continue
      seen.add(field)
      out.push(field)
    }
  }
  return out
}

/** 合并多组 FOFA 字段并去重，返回逗号分隔字符串 */
export function unionFields(...groups: string[][]): string {
  const seen = new Set<string>()
  const out: string[] = []
  for (const group of groups) {
    for (const field of group) {
      const trimmed = field.trim()
      if (!trimmed || seen.has(trimmed)) continue
      seen.add(trimmed)
      out.push(trimmed)
    }
  }
  return out.join(",")
}

export function renderCardFieldValue(
  field: CardFieldDef,
  row: Record<string, string>,
): string {
  if (field.render) return field.render(row).trim()
  return (row[field.fields[0]] ?? "").trim()
}

export function isWebAsset(row: Record<string, string>): boolean {
  const protocol = (row.protocol ?? "").trim().toLowerCase()
  if (protocol === "http" || protocol === "https") return true
  return !protocol && Boolean((row.link ?? "").trim())
}

/**
 * 卡片顶部展示的地址：
 * - 网站资产：完整可复制地址（含 scheme，省略协议默认端口），如 https://v5static.fofa.info
 * - 协议资产：host[:port]，不带 scheme，如 1.2.3.4:22
 */
export function cardHostLabel(row: Record<string, string>): string {
  if (isWebAsset(row)) return buildAssetUrl(row)
  const host = (row.host ?? "").trim() || (row.ip ?? "").trim()
  return appendPort(stripUrlScheme(host), (row.port ?? "").trim())
}

/**
 * 卡片标题的展示文本（复制 / 跳转仍用 cardHostLabel 的完整地址）：
 * - https 站点显示 https://a.com，让用户一眼看出是加密站点
 * - http 站点只显示 host，不显示 http://
 * - 协议资产保持 host[:port]
 */
export function cardHostDisplay(row: Record<string, string>): string {
  const label = cardHostLabel(row)
  const [scheme, rest] = splitUrlScheme(label)
  return scheme === "https://" ? label : rest
}

/**
 * 跳转 URL：直接用 host + 协议构造，不依赖 link 字段。
 * 统一经 buildAssetUrl 处理，兼容 FOFA host 自带 scheme（https://1.2.3.4:443）的情况。
 */
export function cardJumpUrl(row: Record<string, string>): string {
  if (!isWebAsset(row)) return ""
  return buildAssetUrl(row)
}

/** v4：无 title 直接显示 "-"，不用 domain/host/ip 替代。 */
export function cardTitle(row: Record<string, string>): string {
  return (row.title ?? "").trim() || "-"
}

export function cardStatusTone(code: string): "ok" | "warn" | "err" | "" {
  const value = code.trim()
  if (!value) return ""
  if (value.startsWith("2")) return "ok"
  if (value.startsWith("3")) return "warn"
  return "err"
}

const CARD_SETTINGS_STORAGE_KEY = "superfofa.query.cardSettings.v4"
const PREVIOUS_DEFAULT_FIELDS = "domain,location,asn_org,os_server,product,cert,jarm,tls.version,header,banner,lastupdatetime"
const VIEW_MODE_STORAGE_KEY = "superfofa.query.viewMode"

export type QueryViewMode = "list" | "card"

export function loadCardSettings(): CardSettings {
  try {
    const raw = localStorage.getItem(CARD_SETTINGS_STORAGE_KEY)
    if (!raw) return normalizeCardSettings(null)
    const settings = normalizeCardSettings(JSON.parse(raw))
    // 仅更新原样保存的旧默认配置，保留用户自选的字段及顺序。
    if (settings.tier === DEFAULT_CARD_TIER && settings.fields.join(",") === PREVIOUS_DEFAULT_FIELDS) {
      return normalizeCardSettings(null)
    }
    return settings
  } catch {
    return normalizeCardSettings(null)
  }
}

export function saveCardSettings(settings: CardSettings) {
  try {
    localStorage.setItem(CARD_SETTINGS_STORAGE_KEY, JSON.stringify(settings))
  } catch {
    // localStorage 不可用时静默降级
  }
}

export function loadViewMode(): QueryViewMode {
  try {
    return localStorage.getItem(VIEW_MODE_STORAGE_KEY) === "card" ? "card" : "list"
  } catch {
    return "list"
  }
}

export function saveViewMode(mode: QueryViewMode) {
  try {
    localStorage.setItem(VIEW_MODE_STORAGE_KEY, mode)
  } catch {
    // localStorage 不可用时静默降级
  }
}
