import { describe, it, expect } from "vitest";
import handler, { buildLeadRecordFields } from "../../api/grist-crm";

describe("SeumNote Grist CRM integration", () => {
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

  it("gracefully returns simulated=true when GRIST env vars are unset", async () => {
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
});
