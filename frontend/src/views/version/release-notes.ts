// 只识别项目发布日志的「版本标题、中文、分隔线、英文」格式，避免把普通分隔线当成语言边界。
export function selectReleaseNotes(notes: string, lang: "zh" | "en"): string {
  const [title, ...body] = notes.trim().split(/\r?\n/)
  if (!/^# super-fofa v\d+\.\d+(?:\.\d+)?$/.test(title)) return notes

  const parts = body.join("\n").split(/^---[ \t]*$/m)
  if (parts.length !== 2) return notes

  const [zh, en] = parts.map(part => part.trim())
  if (!/^## \p{Script=Han}[^\n]*\n\s*\S/u.test(zh) || !/^## [A-Za-z][^\n]*\n\s*\S/.test(en)) {
    return notes
  }
  return lang === "en" ? en : zh
}
