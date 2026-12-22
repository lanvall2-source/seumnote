import { describe, it, expect } from "vitest";
import {
  buildInitialDemoProjects,
  buildPartnerRequestMessage,
  buildProjectChecklistCsv,
  buildSeumterResponseHtml,
  calculateDDay,
  escapeCsvText,
  makeWorkspaceBackupJson,
  parseWorkspaceBackupJson,
} from "../lib/permitWorkspace";

describe("세움노트 (SeumNote) 실사용 워크스페이스 유틸 테스트", () => {
  it("1. calculateDDay: 미래·당일·기한초과를 정확히 계산한다", () => {
    const base = new Date(2026, 11, 22); // 2026-12-22
    expect(calculateDDay("2026-12-25", base)).toEqual({
      label: "D-3",
      diffDays: 3,
      urgency: "urgent",
    });
    expect(calculateDDay("2026-12-22", base)).toEqual({
      label: "D-Day",
      diffDays: 0,
      urgency: "urgent",
    });
    expect(calculateDDay("2026-12-20", base)).toEqual({
      label: "D+2",
      diffDays: -2,
      urgency: "overdue",
    });
    expect(calculateDDay("2027-01-05", base).urgency).toBe("normal");
  });

  it("2. buildInitialDemoProjects: 현재 날짜 기준 동적 마감일과 고유 항목 ID를 생성한다", () => {
    const base = new Date(2026, 11, 22);
    const projects = buildInitialDemoProjects(base);
    expect(projects).toHaveLength(3);
    expect(projects[0].dueDate).toBe("2026-12-29");
    expect(projects[0].dDay).toBe("D-7");
    expect(projects[0].checkItems.every((ci) => Boolean(ci.id))).toBe(true);
  });

  it("3. buildPartnerRequestMessage: 미완료/공종 필터와 실제 라이브 URL을 사용한다", () => {
    const project = buildInitialDemoProjects(new Date(2026, 11, 22))[0];
    const msgAllOpen = buildPartnerRequestMessage(project, {
      officeName: "테스트건축사",
      includeOnlyOpen: true,
    });
    expect(msgAllOpen).toContain("테스트건축사");
    expect(msgAllOpen).toContain("https://seumnote.vercel.app/#demo");
    expect(msgAllOpen).not.toContain("seumnote.kr");
    expect(msgAllOpen).not.toContain("지하 1층 구조안전확인서"); // completed excluded
    expect(msgAllOpen).toContain("옥상 피난계단 유효너비"); // reviewing included
    expect(msgAllOpen).toContain("에너지절약계획서"); // pending included

    const msgFire = buildPartnerRequestMessage(project, {
      discipline: "소방",
      includeOnlyOpen: false,
    });
    expect(msgFire).toContain("소방 공종");
    expect(msgFire).toContain("옥상 피난계단");
    expect(msgFire).not.toContain("에너지절약계획서");
  });

  it("4. buildProjectChecklistCsv: UTF-8 BOM, 따옴표 이스케이프, 수식 방어, 합계 행을 포함한다", () => {
    const project = buildInitialDemoProjects(new Date(2026, 11, 22))[0];
    project.checkItems[0].actionNote = '=SUM(A1),"확인"';
    expect(escapeCsvText("=CMD()")).toBe(`"'=CMD()"`);

    const csv = buildProjectChecklistCsv(project);
    expect(csv.startsWith("\uFEFF")).toBe(true);
    expect(csv).toContain(`"'=SUM(A1),""확인"""`);
    expect(csv).toContain('"합계"');
    expect(csv).toContain("완료 1/3건");
  });

  it("5. buildSeumterResponseHtml: 실제 항목을 렌더링하고 XSS를 안전하게 이스케이프한다", () => {
    const project = buildInitialDemoProjects(new Date(2026, 11, 22))[0];
    project.title = '테스트"><img src=x onerror=alert(1)>';
    project.checkItems[0].actionNote = "<script>alert(1)</script>조치완료";

    const html = buildSeumterResponseHtml(project, "한빛건축");
    expect(html).not.toContain('"><img src=x onerror=alert(1)>');
    expect(html).toContain("&quot;&gt;&lt;img src=x onerror=alert(1)&gt;");
    expect(html).not.toContain("<script>alert(1)</script>");
    expect(html).toContain("&lt;script&gt;alert(1)&lt;/script&gt;조치완료");
    expect(html).toContain("옥상 피난계단 유효너비 1.2m 확보 상세도");
    expect(html).toContain("한빛건축");
  });

  it("6. 백업 JSON 왕복 복원 및 손상 파일 거부", () => {
    const projects = buildInitialDemoProjects(new Date(2026, 11, 22));
    const json = makeWorkspaceBackupJson(projects);
    const restored = parseWorkspaceBackupJson(json);
    expect(restored).toHaveLength(3);
    expect(restored[0].id).toBe(projects[0].id);

    expect(() => parseWorkspaceBackupJson("{invalid")).toThrow();
    expect(() => parseWorkspaceBackupJson(JSON.stringify({ hello: "world" }))).toThrow();
    expect(() =>
      parseWorkspaceBackupJson(
        JSON.stringify({ projects: [{ id: "1", title: "x", stage: "unknown", checkItems: [] }] })
      )
    ).toThrow();
  });
});
