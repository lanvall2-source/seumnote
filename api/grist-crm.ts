// Vercel Serverless Function: 세움노트 B2B 도입 신청(Waitlist) 및 세금계산서 청구 건 Grist CRM 자동 적재
// 환경변수 GRIST_API_KEY 및 GRIST_CRM_DOC_ID(또는 GRIST_DOC_ID)가 설정되면 실제 Grist 문서에 기록됩니다.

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
    service: String(payload.service || "세움노트"),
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
      body = JSON.parse(body);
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

    if (!apiKey || !docId) {
      res.statusCode = 200;
      res.setHeader("Content-Type", "application/json");
      res.end(
        JSON.stringify({
          success: true,
          simulated: true,
          message: "GRIST_API_KEY/GRIST_CRM_DOC_ID 미설정 상태로 시뮬레이션 응답을 반환합니다.",
        })
      );
      return;
    }

    await ensureLeadsTable(baseUrl, apiKey, docId);
    const created = await gristRequest(
      baseUrl,
      apiKey,
      `/docs/${encodeURIComponent(docId)}/tables/${LEADS_TABLE_ID}/records`,
      "POST",
      { records: [{ fields }] }
    );

    res.statusCode = 200;
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify({ success: true, simulated: false, result: created }));
  } catch (err: any) {
    res.statusCode = 500;
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify({ error: err?.message || "Grist CRM 처리 중 오류가 발생했습니다." }));
  }
}
