import assert from "node:assert/strict"
import { test } from "node:test"
import type { model } from "../../../wailsjs/go/models"
import { defaultPortView, highestLevel, portCategories, visiblePorts } from "./port-rows.ts"

const sample = [
  { port: 443, protocol: "https", products: [
    { product: "Nginx", category: "Web 服务器", level: 3 },
    { product: "Vue.js", category: "开发框架", level: 4 },
    { product: "Nginx", category: " Web 服务器 ", level: 3 },
  ] },
  { port: 22, protocol: "ssh", products: [] },
  { port: 80, protocol: "HTTP", products: [{ product: "Nginx", category: "Web 服务器", level: 3 }] },
] as model.HostPort[]

test("数字排序不改变来源顺序，未识别的端口仍然可见", () => {
  assert.deepEqual(visiblePorts(sample, defaultPortView()).map((r) => r.port), [22, 80, 443])
  assert.deepEqual(sample.map((r) => r.port), [443, 22, 80])
  assert.equal(highestLevel(sample[1]), 0)
})

test("按当前分类和关键词联合过滤，协议及产品名忽略大小写", () => {
  const view = { ...defaultPortView(), category: "Web 服务器" }
  assert.deepEqual(portCategories(sample[0]), ["Web 服务器", "开发框架"])
  for (const search of ["  VUE ", "HTTPS", "开发框架", "44"]) {
    assert.deepEqual(visiblePorts(sample, { ...view, search }), [sample[0]])
  }
  assert.deepEqual(visiblePorts(sample, { ...view, search: "ssh" }), [])
  assert.deepEqual(visiblePorts([], view), [])
})

test("表格与抽屉共用最高层级、协议及端口的排序", () => {
  const view = defaultPortView()
  for (const key of ["port", "level"] as const) {
    const rows = visiblePorts(sample, { ...view, sort: { key, ascending: false } })
    assert.deepEqual(rows.map((r) => r.port), [443, 80, 22])
  }
  const rows = visiblePorts(sample, { ...view, sort: { key: "protocol", ascending: true } })
  assert.deepEqual(rows.map((r) => r.port), [80, 443, 22])
})
