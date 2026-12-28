// 国家/地区名称 ↔ 代码映射（表格 LocationCell 与查询页聚合面板共用）
// 元素：[中文名, 代码, 英文名]
import { getLang } from "@/i18n"

export const COUNTRY_CODES: Array<[string, string, string]> = [
  ["中国香港", "HK", "Hong Kong"],
  ["中国台湾", "TW", "Taiwan"],
  ["中国澳门", "MO", "Macao"],
  ["中国", "CN", "China"],
  ["美国", "US", "United States"],
  ["日本", "JP", "Japan"],
  ["韩国", "KR", "South Korea"],
  ["朝鲜", "KP", "North Korea"],
  ["德国", "DE", "Germany"],
  ["法国", "FR", "France"],
  ["英国", "GB", "United Kingdom"],
  ["俄罗斯", "RU", "Russia"],
  ["新加坡", "SG", "Singapore"],
  ["印度", "IN", "India"],
  ["加拿大", "CA", "Canada"],
  ["澳大利亚", "AU", "Australia"],
  ["巴西", "BR", "Brazil"],
  ["荷兰", "NL", "Netherlands"],
  ["意大利", "IT", "Italy"],
  ["西班牙", "ES", "Spain"],
  ["葡萄牙", "PT", "Portugal"],
  ["越南", "VN", "Vietnam"],
  ["泰国", "TH", "Thailand"],
  ["马来西亚", "MY", "Malaysia"],
  ["印度尼西亚", "ID", "Indonesia"],
  ["菲律宾", "PH", "Philippines"],
  ["土耳其", "TR", "Turkey"],
  ["阿联酋", "AE", "United Arab Emirates"],
  ["沙特阿拉伯", "SA", "Saudi Arabia"],
  ["以色列", "IL", "Israel"],
  ["伊朗", "IR", "Iran"],
  ["伊拉克", "IQ", "Iraq"],
  ["乌克兰", "UA", "Ukraine"],
  ["波兰", "PL", "Poland"],
  ["瑞典", "SE", "Sweden"],
  ["瑞士", "CH", "Switzerland"],
  ["奥地利", "AT", "Austria"],
  ["比利时", "BE", "Belgium"],
  ["芬兰", "FI", "Finland"],
  ["丹麦", "DK", "Denmark"],
  ["挪威", "NO", "Norway"],
  ["捷克", "CZ", "Czechia"],
  ["罗马尼亚", "RO", "Romania"],
  ["匈牙利", "HU", "Hungary"],
  ["希腊", "GR", "Greece"],
  ["墨西哥", "MX", "Mexico"],
  ["阿根廷", "AR", "Argentina"],
  ["智利", "CL", "Chile"],
  ["哥伦比亚", "CO", "Colombia"],
  ["秘鲁", "PE", "Peru"],
  ["南非", "ZA", "South Africa"],
  ["埃及", "EG", "Egypt"],
  ["尼日利亚", "NG", "Nigeria"],
  ["肯尼亚", "KE", "Kenya"],
  ["摩洛哥", "MA", "Morocco"],
  ["巴基斯坦", "PK", "Pakistan"],
  ["孟加拉国", "BD", "Bangladesh"],
  ["哈萨克斯坦", "KZ", "Kazakhstan"],
  ["蒙古", "MN", "Mongolia"],
]

/** 国家代码（如 CN）→「中国 CN」/ "China CN"；传入已经是名称时原样返回。 */
export function countryLabel(value: string): string {
  const v = value.trim()
  if (!v) return ""
  const upper = v.toUpperCase()
  const match = COUNTRY_CODES.find(([, code]) => code === upper)
  if (!match) return v
  return getLang() === "en" ? `${match[2]} ${match[1]}` : `${match[0]} ${match[1]}`
}

/** 国家代码或名称 → 两字母代码，用于拼接 FOFA 查询条件。 */
export function countryCode(value: string): string {
  const v = value.trim()
  if (!v) return ""
  const upper = v.toUpperCase()
  if (COUNTRY_CODES.some(([, code]) => code === upper)) return upper
  const match = COUNTRY_CODES.find(([name]) => v.includes(name))
  return match ? match[1] : v
}
