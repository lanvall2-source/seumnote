import { describe, it, expect, vi, afterEach } from "vitest";
import handler, {
  escapeHtml,
  validateContactPayload,
  buildContactEmailHtml,
} from "../../api/contact";

function createMockRes() {
  const headers: Record<string, string> = {};
  let bodyText = "";
  return {
    statusCode: 200,
    setHeader(key: string, val: string) {
      headers[key] = val;
    },
    end(chunk = "") {
      bodyText = String(chunk);
    },
    getJson() {
      return bodyText ? JSON.parse(bodyText) : {};
    },
    headers,
  };
}

describe("SeumNote /api/contact", () => {
  const origEnv = { ...process.env };
  const origFetch = globalThis.fetch;

  afterEach(() => {
    process.env = { ...origEnv };
    globalThis.fetch = origFetch;
    vi.restoreAllMocks();
  });

  it("escapes HTML special characters safely", () => {
    expect(escapeHtml(`<img src=x onerror="alert(1)">`)).toBe(
      "&lt;img src=x onerror=&quot;alert(1)&quot;&gt;"
    );
    expect(
      buildContactEmailHtml({
        inquiryId: "SN-1",
        service: "세움노트",
        category: "문의",
        name: "박건축",
        company: "세움건축",
        email: "park@arch.kr",
        phone: "",
        message: "<b>보완</b> 문의",
        pageUrl: "",
        createdAt: "2026-12-18",
      })
    ).toContain("&lt;b&gt;보완&lt;/b&gt; 문의");
  });

  it("validates payload and treats honeypot field as silent ignore", () => {
    expect(validateContactPayload({}).ok).toBe(false);
    expect(validateContactPayload({ name: "박", email: "invalid", message: "문의 테스트" }).ok).toBe(false);
    expect(
      validateContactPayload({
        name: "박",
        email: "park@arch.kr",
        message: "문의 테스트입니다.",
        website: "https://bot.example.com",
      })
    ).toEqual({ ok: true, isSpam: true });
  });

  it("sends Resend email to lanvall2@gmail.com with reply_to when RESEND_API_KEY is configured", async () => {
    process.env.RESEND_API_KEY = "re_test_key";
    process.env.ADMIN_EMAIL = "lanvall2@gmail.com";
    process.env.GRIST_API_KEY = "grist_key";
    process.env.GRIST_CRM_DOC_ID = "doc_123";

    const fetchCalls: Array<{ url: string; init?: RequestInit }> = [];
    globalThis.fetch = (async (url: string | URL | Request, init?: RequestInit) => {
      const u = String(url);
      fetchCalls.push({ url: u, init });
      if (u.includes("api.resend.com")) {
        return new Response(JSON.stringify({ id: "email_sn_1" }), { status: 200 });
      }
      if (u.endsWith("/tables")) {
        return new Response(JSON.stringify({ tables: [{ id: "Trinity_CRM_Inquiries" }] }), { status: 200 });
      }
      return new Response(JSON.stringify({ records: [{ id: 1 }] }), { status: 200 });
    }) as typeof fetch;

    const req = {
      method: "POST",
      body: {
        category: "건축사사무소 단체·요금 문의",
        name: "최소장",
        company: "최건축사사무소",
        email: "choi@arch.kr",
        message: "5인 이상 설계팀 단체 도입 견적 문의합니다.",
      },
    };
    const res = createMockRes();
    await handler(req, res);

    expect(res.statusCode).toBe(200);
    expect(res.getJson()).toMatchObject({
      success: true,
      emailSent: true,
      savedToCrm: true,
      recipient: "lanvall2@gmail.com",
    });

    const resendCall = fetchCalls.find((c) => c.url.includes("api.resend.com"));
    const payload = JSON.parse(String(resendCall?.init?.body));
    expect(payload.to).toEqual(["lanvall2@gmail.com"]);
    expect(payload.reply_to).toBe("choi@arch.kr");
  });

  it("saves to Grist CRM honestly (emailSent: false) when RESEND_API_KEY is missing", async () => {
    delete process.env.RESEND_API_KEY;
    process.env.GRIST_API_KEY = "grist_key";
    process.env.GRIST_CRM_DOC_ID = "doc_123";

    globalThis.fetch = (async (url: string | URL | Request) => {
      const u = String(url);
      if (u.endsWith("/tables")) {
        return new Response(JSON.stringify({ tables: [{ id: "Trinity_CRM_Inquiries" }] }), { status: 200 });
      }
      return new Response(JSON.stringify({ records: [{ id: 2 }] }), { status: 200 });
    }) as typeof fetch;

    const req = {
      method: "POST",
      body: {
        name: "정담당",
        email: "jung@arch.kr",
        message: "사용승인 체크리스트 관련 문의드립니다.",
      },
    };
    const res = createMockRes();
    await handler(req, res);

    expect(res.statusCode).toBe(200);
    expect(res.getJson()).toMatchObject({
      success: true,
      emailSent: false,
      savedToCrm: true,
      reason: "RESEND_API_KEY_NOT_CONFIGURED",
      recipient: "lanvall2@gmail.com",
    });
  });
});
