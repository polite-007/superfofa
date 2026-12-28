export const SKINS = [
  { id: "default", name: "默认" },
  { id: "asuka", name: "明日香" },
  { id: "rei", name: "绫波丽" },
] as const

export type Skin = (typeof SKINS)[number]["id"]
export type Portrait = { id: number; random: boolean }

export function resolveSkin(value: string | null): Skin {
  return SKINS.find((skin) => skin.id === value)?.id ?? "default"
}

// 只在启动时抽取，保存本次显示的编号，下次从其余立绘中等概率选择。
export function restorePortrait(saved: string | null, count: number, random = Math.random): Portrait {
  const initial = { id: 1, random: false }
  if (!saved) return initial
  try {
    const value = JSON.parse(saved)
    if (!Number.isInteger(value?.id) || value.id < 1 || value.id > count) return initial
    if (value.random !== true || count < 2) return { id: value.id, random: false }
    const draw = 1 + Math.floor(random() * (count - 1))
    return { id: draw >= value.id ? draw + 1 : draw, random: true }
  } catch {
    return initial
  }
}
