import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { describe, test } from "node:test"
import { selectReleaseNotes } from "./release-notes.ts"

function releaseNotes(version: string) {
  return readFileSync(new URL(`../../../../release-notes/${version}.md`, import.meta.url), "utf8")
}

describe("selectReleaseNotes", () => {
  for (const version of ["2.2", "2.3", "2.4", "2.5"]) {
    test(`v${version} 按语言保留完整 Markdown，去掉重复的版本标题`, () => {
      const notes = releaseNotes(version).replace(/\r\n/g, "\n").trim()
      const zh = selectReleaseNotes(notes, "zh")
      const en = selectReleaseNotes(notes, "en")

      assert.match(zh, /^## \p{Script=Han}/u)
      assert.match(en, /^## [A-Z]/)
      assert.equal(`# super-fofa v${version}\n\n${zh}\n\n---\n\n${en}`, notes)
      assert.equal(selectReleaseNotes(notes.replace(/\n/g, "\r\n"), "en"), en)
    })
  }

  test("单语、分隔线不明确及其他项目的日志原样保留", () => {
    const bilingual = releaseNotes("2.3")
    for (const notes of [
      "",
      releaseNotes("2.1"),
      bilingual.replace("super-fofa", "other"),
      bilingual.replace("皮肤与立绘", "Skins"),
      bilingual.replace("Skins and portraits", "皮肤与立绘"),
      bilingual + "\n\n---\n\n## Notes\n\n- Additional details",
      "# super-fofa v2.3\n\n## 更新\n\n- 一项\n\n---\n\n## Updates\n",
    ]) {
      assert.equal(selectReleaseNotes(notes, "zh"), notes)
      assert.equal(selectReleaseNotes(notes, "en"), notes)
    }
  })
})
