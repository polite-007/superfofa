import { toast } from "sonner"
import { t } from "@/i18n"

const LEVELS = ["无", "硬件", "系统", "服务", "支持", "应用"]

export function levelLabel(level: number): string {
  return level > 0 && LEVELS[level] ? t("{level}层", { level: t(LEVELS[level]) }) : "—"
}

export async function copyText(value: string) {
  try {
    await navigator.clipboard.writeText(value)
    toast.success(t("已复制"))
  } catch {
    toast.error(t("复制失败"))
  }
}
