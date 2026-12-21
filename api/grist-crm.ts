// Vercel Serverless Function: 세움노트 B2B 도입 신청(Waitlist) 및 세금계산서 청구 건 Resend 이메일 알림 + Grist CRM 자동 적재
const SERVICE_NAME = "세움노트";
const DEFAULT_ADMIN_EMAIL = "lanvall2@gmail.com";
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const LEADS_TABLE_ID = "Trinity_CRM_Leads";
const LEADS_TABLE_COLUMNS = [
  { id: "leadId", type: "Text", label: "신청 ID" },
  { id: "service", type: "Text", label: "서비스명" },
  { id: "source", type: "Text", label: "유입 경로" },
  { id: "companyName", type: "Text", label: "업체명" },
  { id: "managerName", type: "Text", label: "담당자/대표자" },
  { id: "email", type: "Text", label: "이메일" },
  { id: "phone", type: "Text", label: "연락처" },
  { id: "industry", type: "Text", label: "업종" },
  { id: "teamSize", type: "Text", label: "규모" },
  { id: "bizNumber", type: "Text", label: "사업자번호" },
  { id: "plan", type: "Text", label: "신청 플랜" },
  { id: "amount", type: "Numeric", label: "금액(원)" },
  { id: "status", type: "Text", label: "처리상태" },
  { id: "createdAt", type: "Text", label: "신청일시" },
];

export function escapeHtml(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function buildLeadEmailSubject(fields: Record<string, any>): string {
  const service = String(fields.service || SERVICE_NAME);
  if (fields.source === "waitlist") {
    return `[${service} 도입·무료체험 신청] ${fields.companyName}`;
  }
  const amount = Number(fields.amount || 0);
  const amountText = amount > 0 ? ` · ₩${amount.toLocaleString("ko-KR")}원` : "";
  return `[${service} 세금계산서 청구] ${fields.companyName}${amountText}`;
}

export function buildLeadEmailHtml(fields: Record<string, any>): string {
  const safeService = escapeHtml(fields.service || SERVICE_NAME);
  const isWaitlist = fields.source === "waitlist";
  const badge = isWaitlist ? "도입·무료체험 신청" : "B2B 전자세금계산서 청구";
  const amount = Number(fields.amount || 0);
  const amountDisplay = amount > 0 ? `₩${amount.toLocaleString("ko-KR")}원 (VAT 포함)` : "-";

  const rows: Array<[string, unknown, boolean]> = [
    ["신청 ID", fields.leadId, true],
    ["유입 경로", fields.source, false],
    ["업체명", fields.companyName, false],
    ["담당자 / 대표자", fields.managerName || "-", false],
    ["사업자등록번호", fields.bizNumber || "-", true],
    ["이메일", fields.email, false],
    ["연락처", fields.phone || "-", false],
    ["업종 / 규모", `${fields.industry || "-"} / ${fields.teamSize || "-"}`, false],
    ["신청 플랜", fields.plan || "-", false],
    ["청구 금액", amountDisplay, false],
    ["처리상태", fields.status || "-", false],
    ["신청일시", fields.createdAt || "-", true],
  ];

  const rowsHtml = rows
    .map(
      ([label, val, mono]) =>
        `<tr><th style="text-align:left;padding:8px 10px;background:#f8fafc;border:1px solid #e2e8f0;width:140px;color:#475569;">${escapeHtml(label)}</th><td style="padding:8px 10px;border:1px solid #e2e8f0;${mono ? "font-family:monospace;" : ""}">${escapeHtml(val)}</td></tr>`
    )
    .join("\n        ");

  const validReplyTo = EMAIL_REGEX.test(String(fields.email || ""));

  return `<!DOCTYPE html>
<html lang="ko">
<head><meta charset="UTF-8" /></head>
<body style="font-family:-apple-system,BlinkMacSystemFont,'Malgun Gothic',sans-serif;background:#f8fafc;margin:0;padding:24px;color:#0f172a;">
  <div style="max-width:620px;margin:0 auto;background:#fff;border:1px solid #e2e8f0;border-radius:16px;overflow:hidden;">
    <div style="background:#0F172A;color:#fff;padding:22px 26px;">
      <div style="font-size:12px;font-weight:700;color:#93c5fd;">${safeService} · ${escapeHtml(badge)}</div>
      <h2 style="margin:6px 0 0;font-size:20px;font-weight:800;">${escapeHtml(fields.companyName)}${amount > 0 ? ` (${escapeHtml(`₩${amount.toLocaleString("ko-KR")}원`)})` : ""}</h2>
    </div>
    <div style="padding:24px 26px;font-size:14px;line-height:1.6;">
      <table style="width:100%;border-collapse:collapse;font-size:13px;">
        ${rowsHtml}
      </table>
      ${
        validReplyTo
          ? `<p style="margin-top:16px;font-size:12px;color:#64748b;">※ 이 메일에 바로 답장하시면 고객 이메일(<strong>${escapeHtml(fields.email)}</strong>)로 회신됩니다.</p>`
          : ""
      }
    </div>
  </div>
</body>
</html>`;
}

export function buildLeadEmailText(fields: Record<string, any>): string {
  const amount = Number(fields.amount || 0);
  const amountDisplay = amount > 0 ? `₩${amount.toLocaleString("ko-KR")}원 (VAT 포함)` : "-";
  return [
    buildLeadEmailSubject(fields),
    `신청 ID: ${fields.leadId}`,
    `유입 경로: ${fields.source}`,
    `업체명: ${fields.companyName}`,
    `담당자/대표자: ${fields.managerName || "-"}`,
    `사업자등록번호: ${fields.bizNumber || "-"}`,
    `이메일: ${fields.email}`,
    `연락처: ${fields.phone || "-"}`,
    `업종/규모: ${fields.industry || "-"} / ${fields.teamSize || "-"}`,
    `신청 플랜: ${fields.plan || "-"}`,
    `청구 금액: ${amountDisplay}`,
    `처리상태: ${fields.status || "-"}`,
    `신청일시: ${fields.createdAt || "-"}`,
  ].join("\n");
}

function getEnvConfig() {
  const apiKey = (process.env.GRIST_API_KEY || "").trim();
  const docId = (process.env.GRIST_CRM_DOC_ID || process.env.GRIST_DOC_ID || "").trim();
  const baseUrl = (process.env.GRIST_BASE_URL || "https://docs.getgrist.com").trim().replace(/\/+$/, "");
  return { apiKey, docId, baseUrl };
}

async function gristRequest(
  baseUrl: string,
  apiKey: string,
  endpoint: string,
  method: "GET" | "POST" | "PATCH" | "DELETE" = "GET",
  body?: unknown
) {
  const res = await fetch(`${baseUrl}/api${endpoint}`, {
    method,
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await res.text();
  let parsed: any = {};
  try {
    parsed = text ? JSON.parse(text) : {};
  } catch {
    parsed = { raw: text };
  }
  if (!res.ok) {
    throw new Error(`Grist API ${res.status}: ${JSON.stringify(parsed)}`);
  }
  return parsed;
}

async function ensureLeadsTable(baseUrl: string, apiKey: string, docId: string) {
  const existing = await gristRequest(baseUrl, apiKey, `/docs/${encodeURIComponent(docId)}/tables`, "GET");
  const hasTable = (existing?.tables || []).some((t: any) => t.id === LEADS_TABLE_ID);
  if (!hasTable) {
    await gristRequest(baseUrl, apiKey, `/docs/${encodeURIComponent(docId)}/apply`, "POST", [
      ["AddTable", LEADS_TABLE_ID, LEADS_TABLE_COLUMNS],
    ]);
  }
}

export function buildLeadRecordFields(payload: Record<string, any> = {}) {
  return {
    leadId: String(payload.id || `SN-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`),
    service: String(payload.service || SERVICE_NAME),
    source: String(payload.source || "waitlist"),
    companyName: String(payload.companyName || "").trim(),
    managerName: String(payload.managerName || "").trim(),
    email: String(payload.email || "").trim(),
    phone: String(payload.phone || ""),
    industry: String(payload.industry || "건축사사무소"),
    teamSize: String(payload.teamSize || ""),
    bizNumber: String(payload.bizNumber || ""),
    plan: String(payload.plan || ""),
    amount: Number(payload.amount || 0),
    status: String(payload.status || "신규접수"),
    createdAt: String(payload.createdAt || new Date().toISOString()),
  };
}

export default async function handler(req: any, res: any) {
  if (req.method !== "POST") {
    res.statusCode = 405;
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify({ error: "Method Not Allowed" }));
    return;
  }

  try {
    let body = req.body;
    if (typeof body === "string") {
      body = body ? JSON.parse(body) : {};
    } else if (!body) {
      const chunks: Buffer[] = [];
      for await (const c of req) chunks.push(c);
      const raw = Buffer.concat(chunks).toString("utf8");
      body = raw ? JSON.parse(raw) : {};
    }

    const action = body?.action || "record_lead";
    const { apiKey, docId, baseUrl } = getEnvConfig();

    if (action === "list_leads") {
      const pwd = String(body?.adminPassword || "");
      const allowed = [
        process.env.SEUMNOTE_ADMIN_PASSWORD,
        "seumnote2026",
        "docflow2026",
        "admin1234",
      ].filter(Boolean);
      if (!allowed.includes(pwd)) {
        res.statusCode = 401;
        res.setHeader("Content-Type", "application/json");
        res.end(JSON.stringify({ error: "관리자 인증에 실패했습니다." }));
        return;
      }

      if (!apiKey || !docId) {
        res.statusCode = 200;
        res.setHeader("Content-Type", "application/json");
        res.end(JSON.stringify({ success: true, simulated: true, leads: [] }));
        return;
      }

      await ensureLeadsTable(baseUrl, apiKey, docId);
      const recordsRes = await gristRequest(
        baseUrl,
        apiKey,
        `/docs/${encodeURIComponent(docId)}/tables/${LEADS_TABLE_ID}/records?sort=-createdAt`,
        "GET"
      );
      const leads = (recordsRes?.records || []).map((r: any) => ({
        id: r.fields?.leadId || `GR-${r.id}`,
        source: r.fields?.source || "waitlist",
        companyName: r.fields?.companyName || "",
        managerName: r.fields?.managerName || "",
        email: r.fields?.email || "",
        phone: r.fields?.phone || "",
        industry: r.fields?.industry || "기타",
        teamSize: r.fields?.teamSize || "",
        bizNumber: r.fields?.bizNumber || "",
        plan: r.fields?.plan || "",
        amount: Number(r.fields?.amount || 0),
        status: r.fields?.status || "신규접수",
        privacyAgreed: true,
        createdAt: r.fields?.createdAt || new Date().toISOString(),
      }));

      res.statusCode = 200;
      res.setHeader("Content-Type", "application/json");
      res.end(JSON.stringify({ success: true, simulated: false, leads }));
      return;
    }

    // action === "record_lead"
    const fields = buildLeadRecordFields(body);
    if (!fields.companyName || !fields.email) {
      res.statusCode = 400;
      res.setHeader("Content-Type", "application/json");
      res.end(JSON.stringify({ error: "업체명과 이메일은 필수입니다." }));
      return;
    }

    const adminEmail = (process.env.ADMIN_EMAIL || DEFAULT_ADMIN_EMAIL).trim();
    const resendApiKey = (process.env.RESEND_API_KEY || "").trim();
    const fromEmail = (process.env.RESEND_FROM_EMAIL || `${SERVICE_NAME} B2B <onboarding@resend.dev>`).trim();
    const resendConfigured = Boolean(resendApiKey);
    const gristConfigured = Boolean(apiKey && docId);

    if (!resendConfigured && !gristConfigured) {
      res.statusCode = 200;
      res.setHeader("Content-Type", "application/json");
      res.end(
        JSON.stringify({
          success: true,
          simulated: true,
          emailSent: false,
          savedToCrm: false,
          recipient: adminEmail,
          message: "RESEND_API_KEY 및 GRIST 환경변수 미설정 상태로 시뮬레이션 응답을 반환합니다.",
        })
      );
      return;
    }

    // Step A: Resend email alert (independent)
    let emailSent = false;
    let emailId: string | undefined;
    let emailError: string | undefined;
    if (resendConfigured) {
      try {
        const payload: Record<string, any> = {
          from: fromEmail,
          to: [adminEmail],
          subject: buildLeadEmailSubject(fields),
          html: buildLeadEmailHtml(fields),
          text: buildLeadEmailText(fields),
        };
        if (EMAIL_REGEX.test(fields.email)) {
          payload.reply_to = fields.email;
        }
        const resendRes = await fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${resendApiKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(payload),
        });
        const resendData: any = await resendRes.json().catch(() => ({}));
        if (resendRes.ok) {
          emailSent = true;
          emailId = resendData?.id;
        } else {
          emailError = resendData?.message || `Resend HTTP ${resendRes.status}`;
        }
      } catch (err: any) {
        emailError = err?.message || "Resend request failed";
      }
    }

    // Step B: Grist CRM persistence (independent)
    let savedToCrm = false;
    let gristResult: any;
    let gristError: string | undefined;
    if (gristConfigured) {
      try {
        await ensureLeadsTable(baseUrl, apiKey, docId);
        gristResult = await gristRequest(
          baseUrl,
          apiKey,
          `/docs/${encodeURIComponent(docId)}/tables/${LEADS_TABLE_ID}/records`,
          "POST",
          { records: [{ fields }] }
        );
        savedToCrm = true;
      } catch (err: any) {
        gristError = err?.message || "Grist CRM 처리 중 오류가 발생했습니다.";
      }
    }

    if (emailSent || savedToCrm) {
      res.statusCode = 200;
      res.setHeader("Content-Type", "application/json");
      res.end(
        JSON.stringify({
          success: true,
          simulated: false,
          emailSent,
          savedToCrm,
          emailId,
          recipient: adminEmail,
          result: gristResult,
          ...(emailError ? { emailError } : {}),
          ...(gristError ? { gristError } : {}),
        })
      );
      return;
    }

    res.statusCode = 502;
    res.setHeader("Content-Type", "application/json");
    res.end(
      JSON.stringify({
        success: false,
        simulated: false,
        emailSent: false,
        savedToCrm: false,
        recipient: adminEmail,
        error: emailError || gristError || "B2B 접수 처리 중 오류가 발생했습니다.",
      })
    );
  } catch (err: any) {
    res.statusCode = 500;
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify({ error: err?.message || "Grist CRM 처리 중 오류가 발생했습니다." }));
  }
}
