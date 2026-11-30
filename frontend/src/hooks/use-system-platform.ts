import { useEffect, useState } from "react"
import { Environment } from "../../wailsjs/runtime/runtime"

let platformPromise: Promise<string> | null = null

// 缓存一次平台查询，避免每条导出记录都重复请求。
function loadSystemPlatform(): Promise<string> {
  if (!platformPromise) {
    platformPromise = Environment()
      .then((env) => env.platform)
      .catch(() => "")
  }
  return platformPromise
}

export function useSystemPlatform(): string {
  const [platform, setPlatform] = useState("")

  useEffect(() => {
    let active = true
    void loadSystemPlatform().then((value) => {
      if (active) setPlatform(value)
    })
    return () => {
      active = false
    }
  }, [])

  return platform
}
