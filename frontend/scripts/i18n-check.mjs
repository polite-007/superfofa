// i18n 完整性检查：src 下所有中文字面量必须出现在英文词典（src/i18n/en.ts）里，
// 否则英文界面会回退成中文。直接写 t("...") 的 key、以及 t(label) 这类动态 key 的数据源都能覆盖到。
//
// 用法：node scripts/i18n-check.mjs   （有漏翻则 exit 1）
import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"

const srcDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../src")
const enPath = path.join(srcDir, "i18n/en.ts")

// ---- 词典 ----
const dict = new Set()
for (const m of fs.readFileSync(enPath, "utf8").matchAll(/^\s*"((?:\\.|[^"\\])*)":\s*"/gm)) {
  dict.add(JSON.parse('"' + m[1] + '"'))
}

// ---- 整文件忽略：双语内容 / 纯数据（自带英文）/ 测试 / 词典本身 ----
const IGNORE_FILES = [
  /src[\\/]i18n[\\/](en|index)\.ts$/,
  /views[\\/]version[\\/]changelog\.ts$/,
  /lib[\\/]country-codes\.ts$/,
  /\.test\.ts$/,
]

// ---- 允许保持中文的字面量（数据、示例、仅中文分支的格式化）----
const ALLOW = new Set([
  "亿", "万", // 热搜数字缩写，仅中文分支
  "未知卡片字段：", // 开发期错误信息
  'category="服务"', 'body="网络空间测绘"', 'icp="京ICP证030173号"', 'country="中国"', 'region="浙江"', // FOFA 查询示例
  "长城宽带 - 官方门户", "中国", "北京", "中国联通", "Web 服务器", // 卡片设置预览的中文示例数据
])
const ALLOW_PREFIX = ["HTTP/1.1 ", "<!DOCTYPE html>"] // 预览用的示例响应

const HAN = /[一-龥]/

function unescape(raw) {
  return raw.replace(/\\(.)/g, (_, c) => ({ n: "\n", t: "\t", r: "\r" }[c] ?? c))
}

/** 返回 { literals: [{value, line}], stray: [{line, text}] } */
function scan(source) {
  const literals = []
  const stray = []
  const codeLines = [[]]
  let i = 0
  let line = 1
  let str = null
  let buf = ""
  let bufLine = 1
  let lastSig = null
  while (i < source.length) {
    const c = source[i]
    const n = source[i + 1]
    if (c === "\n") {
      line++
      codeLines.push([])
      i++
      continue
    }
    if (!str) {
      // 正则字面量：前面是 ( , = : [ ! & | ? { ; 或行首 时，/ 开启正则而不是除法
      if (c === "/" && n !== "/" && n !== "*" && /[(,=:[!&|?{;\n]/.test(lastSig ?? "\n")) {
        let inClass = false
        i++
        while (i < source.length && (source[i] !== "/" || inClass)) {
          if (source[i] === "\\") i++
          else if (source[i] === "[") inClass = true
          else if (source[i] === "]") inClass = false
          i++
        }
        i++
        while (i < source.length && /[a-z]/i.test(source[i])) i++
        lastSig = '"' // 正则也是“值”，后面的 / 按除法/JSX 处理
        continue
      }
      if (c === "/" && n === "/") {
        while (i < source.length && source[i] !== "\n") i++
        continue
      }
      if (c === "/" && n === "*") {
        i += 2
        while (i < source.length && !(source[i] === "*" && source[i + 1] === "/")) {
          if (source[i] === "\n") { line++; codeLines.push([]) }
          i++
        }
        i += 2
        continue
      }
      if (c === '"' || c === "'" || c === "`") {
        str = c
        buf = ""
        bufLine = line
        i++
        continue
      }
      codeLines[codeLines.length - 1].push(c)
      if (!/\s/.test(c)) lastSig = c
      i++
      continue
    }
    if (c === "\\") {
      buf += source.slice(i, i + 2)
      i += 2
      continue
    }
    if (str === "`" && c === "$" && n === "{") {
      let depth = 1
      i += 2
      while (i < source.length && depth > 0) {
        if (source[i] === "{") depth++
        else if (source[i] === "}") depth--
        if (source[i] === "\n") { line++; codeLines.push([]) }
        i++
      }
      if (HAN.test(buf)) literals.push({ value: buf, line: bufLine })
      buf = ""
      bufLine = line
      continue
    }
    if (c === str) {
      if (HAN.test(buf)) literals.push({ value: buf, line: bufLine })
      str = null
      lastSig = '"' // 字符串结束视作“值”，避免把 JSX 的 /> 误判成正则
      i++
      continue
    }
    buf += c
    i++
  }
  codeLines.forEach((chars, idx) => {
    const text = chars.join("")
    if (!HAN.test(text)) return
    // 正则字面量里的中文（如 /权限|permission/）属于后端消息匹配，不算 UI 文案
    if (/\.(test|match)\(|RegExp\(/.test(text)) return
    stray.push({ line: idx + 1, text: text.trim() })
  })
  return { literals, stray }
}

function walk(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name)
    if (entry.isDirectory()) walk(p, out)
    else if (/\.(ts|tsx)$/.test(entry.name)) out.push(p)
  }
  return out
}

const violations = []
for (const file of walk(srcDir)) {
  const rel = path.relative(srcDir, file)
  if (IGNORE_FILES.some((re) => re.test(file) || re.test(rel))) continue
  const { literals, stray } = scan(fs.readFileSync(file, "utf8"))
  for (const { value, line } of literals) {
    const v = unescape(value)
    if (dict.has(v) || ALLOW.has(v) || ALLOW_PREFIX.some((p) => v.startsWith(p))) continue
    violations.push(`${rel}:${line}  词典缺少: ${JSON.stringify(v)}`)
  }
  for (const { line, text } of stray) {
    violations.push(`${rel}:${line}  字符串外出现中文（JSX 文本未包 t()？）: ${text.slice(0, 80)}`)
  }
}

if (violations.length) {
  console.error(`\n[i18n-check] 发现 ${violations.length} 处未翻译文案：\n`)
  for (const v of violations) console.error("  " + v)
  console.error("\n→ 在 src/i18n/en.ts 补词条，或改用 t(\"中文\")；确属数据/示例的加入 scripts/i18n-check.mjs 的 ALLOW。")
  process.exit(1)
}
console.log(`[i18n-check] OK：词典 ${dict.size} 条，src 下中文字面量全部可翻译。`)
