/**
 * 资产访问 URL 的统一构造与校验（纯函数，无框架依赖，可用 node --test 直接跑）
 *
 * 背景：FOFA 返回的 host 形态不固定，可能是：
 *   - example.com
 *   - 1.2.3.4:8080
 *   - https://1.2.3.4:443          ← 自带 scheme
 *   - http://example.com:8080
 *   - [::1]:8080
 *
 * 历史事故：卡片跳转曾直接 `${scheme}://${host}`，遇到自带 scheme 的 host
 * 会拼出 https://https://1.2.3.4:443（浏览器显示为 https://https//1.2.3.4:443）。
 * 所有对外跳转地址必须经由本模块构造，并经 isSafeExternalUrl / openExternalUrl 校验。
 */

const SCHEME_RE = /^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//

/** host 是否自带 scheme（http://、https://、ftp:// 等） */
export function hasUrlScheme(value: string): boolean {
  return SCHEME_RE.test(value.trim())
}

/** 去掉 host 自带的 scheme，仅保留 host[:port] */
export function stripUrlScheme(value: string): string {
  return value.trim().replace(SCHEME_RE, "")
}

const DEFAULT_PORT: Record<string, string> = { http: "80", https: "443" }

/** 协议默认端口：http→80，https→443；其余协议没有默认端口 */
export function defaultPortOf(scheme: string): string {
  return DEFAULT_PORT[scheme.trim().toLowerCase()] ?? ""
}

/**
 * host 未带端口时按 FOFA 返回的 port 补上；已带端口（含 IPv6）则原样返回。
 * 传入 scheme 时省略该协议的默认端口：展示 / 复制用 `https://a.com` 而不是 `https://a.com:443`，
 * 非默认端口（如 :8080）照常保留。
 */
export function appendPort(host: string, port: string, scheme?: string): string {
  const h = host.trim()
  if (!h) return ""
  const p = port.trim()
  const isDefault = (v: string) => Boolean(scheme) && defaultPortOf(scheme ?? "") === v
  // 已带端口：1.2.3.4:8080、example.com:9999、[::1]:8080（端口前一位不能是冒号，排除裸 IPv6 如 fe80::1）
  const withPort = h.match(/^(.*[^:]):(\d+)$/)
  if (withPort) return isDefault(withPort[2]) ? withPort[1] : h
  if (!p) return h
  return isDefault(p) ? h : `${h}:${p}`
}

export type AssetUrlInput = {
  host?: string
  /** host 为空时回退用 */
  ip?: string
  port?: string
  protocol?: string
}

/**
 * 构造资产访问地址（卡片 / 列表跳转共用，唯一入口）：
 * - host 自带 scheme 时原样使用，绝不重复拼接
 * - 否则用 protocol 推断 scheme（https / http），并按需补 port
 * 返回空串表示无法构造，调用方应禁用跳转。
 */
export function buildAssetUrl(row: AssetUrlInput): string {
  const rawHost = (row.host ?? "").trim() || (row.ip ?? "").trim()
  if (!rawHost) return ""
  // host 自带 scheme 时以 host 为准（https://a.com:443），否则按 protocol 推断（非 https 一律 http）
  const ownScheme = rawHost.match(SCHEME_RE)?.[0].replace(/:\/\//, "").toLowerCase() ?? ""
  const hostPart = ownScheme ? stripUrlScheme(rawHost) : rawHost
  if (!hostPart) return ""
  const scheme = ownScheme || ((row.protocol ?? "").trim().toLowerCase() === "https" ? "https" : "http")
  const target = appendPort(hostPart, row.port ?? "", scheme)
  return target ? `${scheme}://${target}` : ""
}

/** 把 `https://a.com/x` 拆成 [`https://`, `a.com/x`]，用于展示时弱化 scheme；没有 scheme 返回 ["", 原文] */
export function splitUrlScheme(url: string): [string, string] {
  const m = url.match(SCHEME_RE)
  return m ? [m[0], url.slice(m[0].length)] : ["", url]
}

/**
 * 外部跳转地址校验：只放行 http/https，并拦截重复 scheme。
 * 兜底覆盖两种历史畸形地址：
 *   - https://https://1.2.3.4:443   （开头连续两个 scheme）
 *   - https://https//1.2.3.4:443    （URL 解析后 hostname 变成 "https"）
 */
export function isSafeExternalUrl(url: string): boolean {
  const v = url.trim()
  if (!v || /\s/.test(v)) return false
  if (!/^https?:\/\//i.test(v)) return false
  // 开头重复 scheme：https://https://...
  if (/^https?:\/\/[a-z][a-z0-9+.-]*:\/\//i.test(v)) return false
  try {
    const u = new URL(v)
    if (u.protocol !== "http:" && u.protocol !== "https:") return false
    // https://https//x 会被解析成 hostname="https"
    if (/^(https?|ftp|ws|wss)$/i.test(u.hostname)) return false
    return u.hostname.length > 0
  } catch {
    return false
  }
}
