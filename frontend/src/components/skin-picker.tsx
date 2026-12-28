import { type CSSProperties, useLayoutEffect, useRef, useState } from "react"
import { Check, Palette, X } from "lucide-react"
import { Popover, RadioGroup, Switch } from "radix-ui"
import { Button } from "@/components/ui/button"
import { useI18n } from "@/i18n"
import { resolveSkin, restorePortrait, SKINS, type Portrait } from "@/lib/skin"
import asukaSchool from "@/assets/skins/asuka-1.webp"
import asukaPilot from "@/assets/skins/asuka-2.webp"
import asukaSummer from "@/assets/skins/asuka-3.webp"
import asukaJacket from "@/assets/skins/asuka-4.webp"
import reiSchool from "@/assets/skins/rei-1.webp"
import reiPilot from "@/assets/skins/rei-2.webp"
import reiSummer from "@/assets/skins/rei-3.webp"
import reiReading from "@/assets/skins/rei-4.webp"

const PORTRAITS = {
  asuka: [
    { name: "校服", src: asukaSchool },
    { name: "驾驶服", src: asukaPilot },
    { name: "黄裙", src: asukaSummer },
    { name: "红外套", src: asukaJacket },
  ],
  rei: [
    { name: "校服", src: reiSchool },
    { name: "驾驶服", src: reiPilot },
    { name: "白裙", src: reiSummer },
    { name: "长发", src: reiReading },
  ],
} as const

type Character = keyof typeof PORTRAITS
const STORAGE_KEY = "superfofa.skin"

function readSetting(key: string) {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

function initialPortrait(character: Character) {
  return restorePortrait(readSetting(`${STORAGE_KEY}.${character}`), PORTRAITS[character].length)
}

function portraitArt(character: Character, portrait: Portrait) {
  return `url("${PORTRAITS[character][portrait.id - 1].src}")`
}

function PortraitPicker({ character, portrait, onChange }: {
  character: Character
  portrait: Portrait
  onChange: (next: Portrait) => void
}) {
  const { t } = useI18n()
  return (
    <div className="portrait-picker mt-3 border-t pt-3">
      <div className="mb-2.5 flex items-center justify-between">
        <h3 className="text-xs font-semibold">{t("更换立绘")}</h3>
        <label className="flex cursor-pointer items-center gap-2 text-xs text-muted-foreground">
          {t("启动时随机")}
          <Switch.Root
            aria-label={t("启动时随机")}
            checked={portrait.random}
            onCheckedChange={(random) => onChange({ ...portrait, random })}
            className="flex h-4 w-7 cursor-pointer items-center rounded-full bg-muted-foreground/40 p-0.5 outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-popover data-[state=checked]:bg-primary"
          >
            <Switch.Thumb className="size-3 rounded-full bg-white shadow-sm motion-safe:transition-transform data-[state=checked]:translate-x-3 dark:data-[state=checked]:bg-primary-foreground" />
          </Switch.Root>
        </label>
      </div>
      <RadioGroup.Root
        aria-label={t("更换立绘")}
        value={String(portrait.id)}
        orientation="horizontal"
        className="grid grid-cols-4 gap-1.5"
      >
        {PORTRAITS[character].map(({ name, src }, index) => (
          <RadioGroup.Item
            key={src}
            value={String(index + 1)}
            // 点击当前选中的立绘也能退出随机模式。
            onClick={() => onChange({ id: index + 1, random: false })}
            className="relative flex min-w-0 cursor-pointer flex-col items-center gap-1 rounded-lg border bg-muted/50 py-1.5 text-[11px] text-muted-foreground outline-none hover:border-primary/60 focus-visible:ring-2 focus-visible:ring-ring data-[state=checked]:border-primary data-[state=checked]:bg-accent data-[state=checked]:text-accent-foreground"
          >
            <img src={src} alt="" draggable={false} className="h-16 w-full object-contain" />
            {t(name)}
            <RadioGroup.Indicator className="absolute top-1 right-1 rounded-full bg-primary p-0.5 text-primary-foreground">
              <Check className="size-2.5" strokeWidth={3} />
            </RadioGroup.Indicator>
          </RadioGroup.Item>
        ))}
      </RadioGroup.Root>
    </div>
  )
}

export function SkinPicker() {
  const { t } = useI18n()
  const [skin, setSkin] = useState(() => resolveSkin(readSetting(STORAGE_KEY)))
  const [portraits, setPortraits] = useState(() => ({
    asuka: initialPortrait("asuka"),
    rei: initialPortrait("rei"),
  }))
  const selectedItem = useRef<HTMLButtonElement>(null)

  // 标题栏和侧栏共用根节点的皮肤。立绘与明暗模式、查询状态互相独立。
  useLayoutEffect(() => {
    const root = document.documentElement
    if (skin === "default") {
      delete root.dataset.skin
      root.style.removeProperty("--skin-art")
    } else {
      root.dataset.skin = skin
      root.style.setProperty("--skin-art", portraitArt(skin, portraits[skin]))
    }
    try {
      localStorage.setItem(STORAGE_KEY, skin)
      localStorage.setItem(`${STORAGE_KEY}.asuka`, JSON.stringify(portraits.asuka))
      localStorage.setItem(`${STORAGE_KEY}.rei`, JSON.stringify(portraits.rei))
    } catch {
      // 无法持久化时仍允许在当前窗口切换。
    }
  }, [skin, portraits])

  return (
    <Popover.Root>
      <Popover.Trigger asChild>
        <Button
          variant="ghost"
          size="icon-sm"
          className="wails-drag-none"
          title={t("选择皮肤")}
          aria-label={t("选择皮肤")}
        >
          <Palette />
        </Button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          align="end"
          sideOffset={6}
          collisionPadding={8}
          onOpenAutoFocus={(event) => {
            if (!selectedItem.current) return
            event.preventDefault()
            selectedItem.current.focus({ preventScroll: true })
          }}
          aria-label={t("选择皮肤")}
          className="wails-drag-none z-50 max-h-[var(--radix-popover-content-available-height)] w-80 max-w-[calc(100vw-1rem)] overflow-y-auto rounded-xl border bg-popover p-3 text-popover-foreground shadow-lg"
        >
          <div className="mb-2.5 flex items-center justify-between">
            <h2 className="text-sm font-semibold">{t("选择皮肤")}</h2>
            <Popover.Close asChild>
              <Button variant="ghost" size="icon-xs" aria-label={t("关闭")}><X /></Button>
            </Popover.Close>
          </div>
          <RadioGroup.Root
            aria-label={t("选择皮肤")}
            className="grid grid-cols-3 gap-2"
            value={skin}
            onValueChange={(value) => setSkin(resolveSkin(value))}
            orientation="horizontal"
          >
            {SKINS.map(({ id, name }) => (
              <RadioGroup.Item
                key={id}
                ref={skin === id ? selectedItem : undefined}
                value={id}
                className="min-w-0 cursor-pointer overflow-hidden rounded-lg border bg-card text-card-foreground outline-none hover:border-primary/60 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-popover data-[state=checked]:border-primary"
              >
                <span
                  aria-hidden="true"
                  className="skin-preview"
                  data-preview={id}
                  style={id !== "default"
                    ? { "--skin-art": portraitArt(id, portraits[id]) } as CSSProperties
                    : undefined}
                />
                <span className="flex min-h-7 items-center justify-between gap-1 px-2.5 text-xs font-medium">
                  {t(name)}
                  <RadioGroup.Indicator className="shrink-0">
                    <Check className="size-3.5 text-primary" strokeWidth={2.5} />
                  </RadioGroup.Indicator>
                </span>
              </RadioGroup.Item>
            ))}
          </RadioGroup.Root>
          {skin !== "default" && (
            <PortraitPicker
              character={skin}
              portrait={portraits[skin]}
              onChange={(next) => setPortraits((prev) => ({ ...prev, [skin]: next }))}
            />
          )}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  )
}
