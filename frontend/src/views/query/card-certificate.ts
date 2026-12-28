export const CERTIFICATE_FIELDS = [
  "cert",
  "cert.issuer.cn", "cert.issuer.org",
  "cert.subject.cn", "cert.subject.org",
  "cert.sn", "cert.not_before", "cert.not_after",
]

export function cardCertificate(row: Record<string, string>, fields: string[]) {
  // 列表和卡片共用查询结果，列表选中的证书字段不能覆盖卡片的显示设置。
  const tls = fields.includes("tls.version") ? (row["tls.version"] ?? "").trim() : ""
  const jarm = fields.includes("jarm") ? (row.jarm ?? "").trim() : ""
  const details: { label: string; value: string }[] = []
  if (!fields.includes("cert")) return { tls, jarm, details, raw: "" }

  const name = (cn?: string, org?: string) =>
    [cn?.trim(), org?.trim()].filter(Boolean).join(" · ")
  const issuer = name(row["cert.issuer.cn"], row["cert.issuer.org"])
  const subject = name(row["cert.subject.cn"], row["cert.subject.org"])
  const serial = row["cert.sn"]?.trim()
  const from = row["cert.not_before"]?.trim()
  const to = row["cert.not_after"]?.trim()
  if (issuer) details.push({ label: "颁发者", value: issuer })
  if (subject) details.push({ label: "持有者", value: subject })
  if (serial) details.push({ label: "证书序列号", value: serial })
  if (from && to) details.push({ label: "有效期", value: `${from} ~ ${to}` })
  else if (from) details.push({ label: "生效时间", value: from })
  else if (to) details.push({ label: "到期时间", value: to })

  // 保留证书原文的缩进、换行和长数字，展示和复制使用相同的内容。
  const raw = row.cert?.trim() ? row.cert : ""
  return { tls, jarm, details, raw }
}
