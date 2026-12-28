import type { model } from "../../../wailsjs/go/models"

export type PortSort = {
  key: "port" | "protocol" | "level"
  ascending: boolean
}

export type PortView = {
  search: string
  category: string
  sort: PortSort
}

export function defaultPortView(): PortView {
  return { search: "", category: "", sort: { key: "port", ascending: true } }
}

export function distinct(values: string[]): string[] {
  return [...new Set(values.map((v) => v.trim()).filter(Boolean))]
}

export function portCategories(row: model.HostPort): string[] {
  return distinct((row.products ?? []).map((item) => item.category ?? ""))
}

export function highestLevel(row: model.HostPort): number {
  return (row.products ?? []).reduce((max, product) => Math.max(max, product.level || 0), 0)
}

export function visiblePorts(ports: model.HostPort[], view: PortView): model.HostPort[] {
  const { category, sort } = view
  const term = view.search.trim().toLowerCase()
  const rows = ports.filter((row) => {
    if (category && !portCategories(row).includes(category)) return false
    if (!term) return true
    return [String(row.port), row.protocol, ...(row.products ?? []).flatMap((p) => [p.product, p.category])]
      .some((value) => value?.toLowerCase().includes(term))
  })

  return rows.sort((a, b) => {
    let delta: number
    switch (sort.key) {
      case "protocol":
        delta = (a.protocol ?? "").localeCompare(b.protocol ?? "", "en", { sensitivity: "base" })
        break
      case "level":
        delta = highestLevel(a) - highestLevel(b)
        break
      default:
        delta = a.port - b.port
    }
    return (sort.ascending ? delta : -delta) || a.port - b.port
  })
}
