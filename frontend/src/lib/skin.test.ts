import assert from "node:assert/strict"
import { test } from "node:test"
import { resolveSkin, restorePortrait, SKINS } from "./skin.ts"

test("只保留默认、明日香和绫波丽，已移除或无效的皮肤回到默认", () => {
  assert.deepEqual(SKINS.map(({ id }) => id), ["default", "asuka", "rei"])
  for (const { id } of SKINS) assert.equal(resolveSkin(id), id)
  for (const saved of ["unit00", "spiderman", "unknown", null]) {
    assert.equal(resolveSkin(saved), "default")
  }
})

test("无效的立绘设置回到第一张，固定模式不抽取", () => {
  for (const value of [null, "{", "null", "{}", '{"id":0}', '{"id":1.5}', '{"id":5}', '{"id":"2"}']) {
    assert.deepEqual(restorePortrait(value, 4), { id: 1, random: false })
  }
  const fixed = { id: 3, random: false }
  assert.deepEqual(restorePortrait(JSON.stringify(fixed), 4), fixed)
  assert.deepEqual(restorePortrait('{"id":2,"random":"false"}', 4), { id: 2, random: false })
})

test("随机模式可选中上次以外的每张立绘，保留随机设置", () => {
  const ids = [1, 2, 3, 4]
  for (const id of ids) {
    const saved = JSON.stringify({ id, random: true })
    const choices = [0, 0.5, 0.9999].map((draw) => restorePortrait(saved, ids.length, () => draw))
    assert.deepEqual(choices, ids.filter((n) => n !== id).map((n) => ({ id: n, random: true })))
  }
})
