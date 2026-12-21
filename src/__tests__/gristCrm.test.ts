import { describe, it, expect, afterEach, vi } from "vitest";
import handler, {
  buildLeadRecordFields,
  escapeHtml,
  buildLeadEmailHtml,
  buildLeadEmailSubject,
} from "../../api/grist-crm";

describe("SeumNote Grist CRM integration", () => {
  const origEnv = { ...process.env };
  const origFetch = globalThis.fetch;

  afterEach(() => {
    process.env = { ...origEnv };
    globalThis.fetch = origFetch;
    vi.restoreAllMocks();
  });

  it("normalizes waitlist and tax invoice lead payloads accurately", () => {
    const lead = buildLeadRecordFields({
      id: "SN-TEST-01",
      source: "tax_invoice",
      companyName: " 한울건축사사무소 ",
      managerName: "이건축",
      email: "lee@hanul.kr",
      bizNumber: "123-45-67890",
      plan: "세움노트 Pro 플랜 (yearly)",
      amount: 217800,
      status: "세금계산서발행대기",
    });

    expect(lead.leadId).toBe("SN-TEST-01");
    expect(lead.source).toBe("tax_invoice");
    expect(lead.companyName).toBe("한울건축사사무소");
    expect(lead.amount).toBe(217800);
    expect(lead.status).toBe("세금계산서발행대기");
  });

  it("escapes HTML safely in email templates", () => {
    expect(escapeHtml(`<script>"a"&'b'</script>`)).toBe(
      "&lt;script&gt;&quot;a&quot;&amp;&#39;b&#39;&lt;/script&gt;"
    );
    const html = buildLeadEmailHtml({
      leadId: "SN-1",
      source: "tax_invoice",
      companyName: "<한울건축&설계>",
      email: "lee@hanul.kr",
      amount: 217800,
    });
    expect(html).toContain("&lt;한울건축&amp;설계&gt;");
    expect(html).not.toContain("<한울건축");
  });

  it("gracefully returns simulated=true when GRIST and RESEND env vars are unset", async () => {
    delete process.env.RESEND_API_KEY;
    delete process.env.GRIST_API_KEY;
    delete process.env.GRIST_CRM_DOC_ID;
    delete process.env.GRIST_DOC_ID;

    let statusCode = 0;
    let body = "";
    const req = {
      method: "POST",
      body: {
        action: "record_lead",
        companyName: "테스트건축",
        managerName: "홍길동",
        email: "hong@test.kr",
      },
    };
    const res = {
      statusCode: 200,
      setHeader: () => {},
      end: (chunk: string) => {
        statusCode = res.statusCode;
        body = chunk;
      },
    };

    await handler(req, res);
    const parsed = JSON.parse(body);
    expect(statusCode).toBe(200);
    expect(parsed.success).toBe(true);
    expect(parsed.simulated).toBe(true);
  });

  it("sends Resend email alert to lanvall2@gmail.com with reply_to when RESEND_API_KEY is set", async () => {
    process.env.RESEND_API_KEY = "re_test_key";
    process.env.ADMIN_EMAIL = "lanvall2@gmail.com";
    delete process.env.GRIST_API_KEY;
    delete process.env.GRIST_CRM_DOC_ID;
    delete process.env.GRIST_DOC_ID;

    let sentPayload: Record<string, any> = {};
    globalThis.fetch = (async (_url: any, init?: RequestInit) => {
      sentPayload = JSON.parse(String(init?.body || "{}"));
      return new Response(JSON.stringify({ id: "sn_mail_1" }), { status: 200 });
    }) as typeof fetch;

    let statusCode = 0;
    let body = "";
    const req = {
      method: "POST",
      body: {
        action: "record_lead",
        id: "SN-INV-01",
        source: "tax_invoice",
        companyName: "(주)한울건축",
        managerName: "이건축",
        email: "lee@hanul.kr",
        amount: 217800,
      },
    };
    const res = {
      statusCode: 200,
      setHeader: () => {},
      end: (chunk: string) => {
        statusCode = res.statusCode;
        body = chunk;
      },
    };

    await handler(req, res);
    const parsed = JSON.parse(body);
    expect(statusCode).toBe(200);
    expect(parsed).toMatchObject({
      success: true,
      simulated: false,
      emailSent: true,
      savedToCrm: false,
      recipient: "lanvall2@gmail.com",
    });
    expect(sentPayload.to).toEqual(["lanvall2@gmail.com"]);
    expect(sentPayload.reply_to).toBe("lee@hanul.kr");
    expect(sentPayload.subject).toBe(
      buildLeadEmailSubject({
        service: "세움노트",
        source: "tax_invoice",
        companyName: "(주)한울건축",
        amount: 217800,
      })
    );
  });
});
