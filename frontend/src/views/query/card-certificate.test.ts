import assert from "node:assert/strict"
import { describe, test } from "node:test"
import { cardCertificate, CERTIFICATE_FIELDS } from "./card-certificate.ts"

describe("cardCertificate", () => {
  test("证书字段同时提供完整原文、组织、序列号和有效期", () => {
    const raw = "Version: v3\n  Signature Algorithm: ECDSA-SHA384\n"
    const serial = "0015960104438759204984615940580581101287"
    const sample: Record<string, string> = {
      cert: raw,
      "cert.issuer.cn": "Example CA",
      "cert.issuer.org": "Example Trust",
      "cert.subject.cn": "example.org",
      "cert.subject.org": "Example Inc.",
      "cert.sn": serial,
      "cert.not_before": "2026-12-27 02:40:01",
      "cert.not_after": "2027-02-25 01:39:59",
    }
    const row = Object.fromEntries(CERTIFICATE_FIELDS.map((field) => [field, sample[field]]))
    const { raw: text, details } = cardCertificate(row, ["cert"])
    assert.equal(text, raw)
    assert.deepEqual(details, [
      { label: "颁发者", value: "Example CA · Example Trust" },
      { label: "持有者", value: "example.org · Example Inc." },
      { label: "证书序列号", value: serial },
      { label: "有效期", value: "2026-12-27 02:40:01 ~ 2027-02-25 01:39:59" },
    ])
  })

  test("仅有证书原文时不依赖摘要字段", () => {
    const cert = "  Version: v3\nIssuer:\n  Organization: Example\n"
    const result = cardCertificate({ cert }, ["cert"])
    assert.equal(result.raw, cert)
    assert.deepEqual(result.details, [])
  })

  test("没有原文时仍显示可用信息，区分起止时间", () => {
    const result = cardCertificate({
      cert: "  ",
      "cert.issuer.org": "Example Trust",
      "cert.subject.cn": "example.org",
      "cert.not_after": "2027-02-25",
    }, ["cert"])
    assert.equal(result.raw, "")
    assert.deepEqual(result.details, [
      { label: "颁发者", value: "Example Trust" },
      { label: "持有者", value: "example.org" },
      { label: "到期时间", value: "2027-02-25" },
    ])
    assert.deepEqual(cardCertificate({ "cert.not_before": "2026-12-27" }, ["cert"]).details,
      [{ label: "生效时间", value: "2026-12-27" }])
  })

  test("列表额外请求的证书、TLS 和 JARM 不影响各自的卡片开关", () => {
    const row = { cert: "Version: v3", "cert.sn": "123", jarm: "demo", "tls.version": "TLS 1.3" }
    assert.deepEqual(cardCertificate(row, ["tls.version", "jarm"]), {
      raw: "", details: [], tls: "TLS 1.3", jarm: "demo",
    })
    const cert = cardCertificate(row, ["cert"])
    assert.equal(cert.tls, "")
    assert.equal(cert.jarm, "")
  })
})
