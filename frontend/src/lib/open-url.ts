import { toast } from "sonner"
import { BrowserOpenURL } from "../../wailsjs/runtime/runtime"
import { isSafeExternalUrl } from "./asset-url"
import { t } from "@/i18n"

/**
 * 统一的外部链接出口：所有 BrowserOpenURL 调用都必须经过这里。
 *
 * 兜底校验：非法地址（非 http/https、重复 scheme、空 host 等）会被拦截并提示，
 * 即使某处业务代码又拼出 https://https://... 也不会再带到浏览器。
 * 返回是否成功打开。
 */
export function openExternalUrl(raw: string): boolean {
  const url = raw.trim()
  if (!isSafeExternalUrl(url)) {
    console.error("[superfofa] Blocked invalid link:", raw)
    toast.error(t("链接无效，已阻止打开"), { description: url || t("（空地址）") })
    return false
  }
  BrowserOpenURL(url)
  return true
}
