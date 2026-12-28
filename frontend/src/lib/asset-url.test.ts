import assert from "node:assert/strict"
import { describe, test } from "node:test"
import {
  appendPort,
  buildAssetUrl,
  hasUrlScheme,
  isSafeExternalUrl,
  splitUrlScheme,
  stripUrlScheme,
} from "./asset-url.ts"

describe("buildAssetUrl", () => {
  // 回归：线上事故地址 https://https//43.254.157.222:443
  test("host 自带 https scheme 时沿用 host 的 scheme，绝不重复拼接；默认端口省略", () => {
    assert.equal(
      buildAssetUrl({ host: "https://43.254.157.222:443", port: "443", protocol: "https" }),
      "https://43.254.157.222",
    )
    assert.equal(
      buildAssetUrl({ host: "https://43.254.157.222:8443", port: "8443", protocol: "http" }),
      "https://43.254.157.222:8443",
    )
  })

  test("host 自带 http scheme 时原样返回", () => {
    assert.equal(
      buildAssetUrl({ host: "http://example.com:8080", port: "8080", protocol: "http" }),
      "http://example.com:8080",
    )
  })

  test("普通 host 按 protocol 补 scheme", () => {
    assert.equal(buildAssetUrl({ host: "example.com", protocol: "https" }), "https://example.com")
    assert.equal(buildAssetUrl({ host: "example.com", protocol: "HTTP" }), "http://example.com")
    assert.equal(buildAssetUrl({ host: "example.com" }), "http://example.com")
  })

  test("按需补 port，已带端口不重复补", () => {
    assert.equal(buildAssetUrl({ host: "1.2.3.4", port: "8080", protocol: "http" }), "http://1.2.3.4:8080")
    assert.equal(buildAssetUrl({ host: "1.2.3.4:8080", port: "8080", protocol: "http" }), "http://1.2.3.4:8080")
    assert.equal(buildAssetUrl({ host: "example.com:9999", port: "9999", protocol: "http" }), "http://example.com:9999")
  })

  test("省略协议默认端口：http→80、https→443；非默认端口保留", () => {
    assert.equal(buildAssetUrl({ host: "en.fofa.info", port: "80", protocol: "http" }), "http://en.fofa.info")
    assert.equal(buildAssetUrl({ host: "v5static.fofa.info", port: "443", protocol: "https" }), "https://v5static.fofa.info")
    assert.equal(buildAssetUrl({ host: "v5static.fofa.info:443", port: "443", protocol: "https" }), "https://v5static.fofa.info")
    assert.equal(buildAssetUrl({ host: "1.2.3.4", port: "8080", protocol: "http" }), "http://1.2.3.4:8080")
    // 端口与协议不匹配时不能省略
    assert.equal(buildAssetUrl({ host: "1.2.3.4", port: "443", protocol: "http" }), "http://1.2.3.4:443")
    assert.equal(buildAssetUrl({ host: "1.2.3.4", port: "80", protocol: "https" }), "https://1.2.3.4:80")
  })

  test("host 为空时回退 ip", () => {
    assert.equal(buildAssetUrl({ ip: "1.2.3.4", port: "80", protocol: "http" }), "http://1.2.3.4")
  })

  test("splitUrlScheme 拆出 scheme 前缀", () => {
    assert.deepEqual(splitUrlScheme("https://a.com/x"), ["https://", "a.com/x"])
    assert.deepEqual(splitUrlScheme("1.2.3.4:22"), ["", "1.2.3.4:22"])
  })

  test("IPv6 带端口不重复补", () => {
    assert.equal(buildAssetUrl({ host: "[::1]", port: "8080", protocol: "http" }), "http://[::1]:8080")
    assert.equal(buildAssetUrl({ host: "[::1]:8080", port: "8080", protocol: "http" }), "http://[::1]:8080")
  })

  test("空 host / 只有 scheme 时返回空串", () => {
    assert.equal(buildAssetUrl({ host: "", port: "80", protocol: "http" }), "")
    assert.equal(buildAssetUrl({}), "")
    assert.equal(buildAssetUrl({ host: "https://", protocol: "https" }), "")
  })
})

describe("isSafeExternalUrl", () => {
  test("放行正常地址", () => {
    assert.equal(isSafeExternalUrl("https://43.254.157.222:443"), true)
    assert.equal(isSafeExternalUrl("http://example.com:8080/a?b=1"), true)
    assert.equal(isSafeExternalUrl("https://[::1]:443/"), true)
    assert.equal(isSafeExternalUrl("  https://example.com  "), true)
  })

  test("拦截重复 scheme（本次线上事故的两种形态）", () => {
    assert.equal(isSafeExternalUrl("https://https://43.254.157.222:443"), false)
    assert.equal(isSafeExternalUrl("https://https//43.254.157.222:443"), false)
  })

  test("拦截非 http(s)、空地址与畸形地址", () => {
    assert.equal(isSafeExternalUrl("javascript:alert(1)"), false)
    assert.equal(isSafeExternalUrl("file:///etc/passwd"), false)
    assert.equal(isSafeExternalUrl("ftp://example.com"), false)
    assert.equal(isSafeExternalUrl(""), false)
    assert.equal(isSafeExternalUrl("not a url"), false)
    assert.equal(isSafeExternalUrl("https://"), false)
  })
})

describe("辅助函数", () => {
  test("hasUrlScheme / stripUrlScheme", () => {
    assert.equal(hasUrlScheme("https://1.2.3.4"), true)
    assert.equal(hasUrlScheme("HTTP://1.2.3.4"), true)
    assert.equal(hasUrlScheme("1.2.3.4:443"), false)
    assert.equal(stripUrlScheme("https://1.2.3.4:443"), "1.2.3.4:443")
    assert.equal(stripUrlScheme("1.2.3.4:443"), "1.2.3.4:443")
  })

  test("appendPort", () => {
    assert.equal(appendPort("example.com", "8080"), "example.com:8080")
    assert.equal(appendPort("example.com:8080", "8080"), "example.com:8080")
    assert.equal(appendPort("example.com", ""), "example.com")
    assert.equal(appendPort("", "8080"), "")
    // 带 scheme 时省略默认端口
    assert.equal(appendPort("example.com", "443", "https"), "example.com")
    assert.equal(appendPort("example.com:443", "", "https"), "example.com")
    assert.equal(appendPort("example.com", "443", "http"), "example.com:443")
    // 裸 IPv6 不能被当成 host:port
    assert.equal(appendPort("fe80::1", "", "http"), "fe80::1")
    assert.equal(appendPort("[::1]:8080", "", "http"), "[::1]:8080")
  })
})
