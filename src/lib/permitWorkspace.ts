import type { DisciplineType, ProjectDemoItem, SupplementCheckItem } from "@/types";

export const WORKSPACE_STORAGE_KEY = "seumnote_workspace_projects_v1";
export const WORKSPACE_DEMO_KEY = "seumnote_workspace_is_demo_v1";
export const MAX_WORKSPACE_BACKUP_BYTES = 5 * 1024 * 1024;

export const DISCIPLINE_OPTIONS: DisciplineType[] = [
  "건축",
  "구조",
  "토목",
  "소방",
  "에너지",
  "설비",
];

export const STAGE_LABELS: Record<"permit" | "construction" | "completion", string> = {
  permit: "건축허가·심의",
  construction: "착공신고",
  completion: "사용승인(준공)",
};

export const STATUS_LABELS: Record<SupplementCheckItem["status"], string> = {
  completed: "조치완료",
  reviewing: "검토중",
  pending: "보완대기",
};

export const PERMIT_STAGE_TEMPLATES: Record<
  "permit" | "construction" | "completion",
  Array<Omit<SupplementCheckItem, "id" | "status" | "updatedAt">>
> = {
  permit: [
    {
      discipline: "구조",
      title: "구조안전확인서 및 기초 지내력 검토서 제출",
      targetRole: "구조 협력사",
      format: "PDF (서명·날인본)",
    },
    {
      discipline: "소방",
      title: "소방시설 착공동의서 및 피난계단 유효너비 상세도",
      targetRole: "소방 설계사",
      format: "DWG / PDF",
    },
    {
      discipline: "에너지",
      title: "에너지절약계획서(EPI) 이행검토서 및 단열재 성적서",
      targetRole: "에너지 컨설팅",
      format: "HWP / PDF",
    },
  ],
  construction: [
    {
      discipline: "토목",
      title: "지반조사보고서 및 흙막이 구조계산서 제출",
      targetRole: "토목 협력사",
      format: "PDF (공인성적서)",
    },
    {
      discipline: "건축",
      title: "공사감리계약서 및 감리원 지정신고서 날인본",
      targetRole: "시공사·감리단",
      format: "PDF (직인날인)",
    },
    {
      discipline: "설비",
      title: "비산먼지·특정공사 사전신고필증 사본",
      targetRole: "시공사 현장소장",
      format: "PDF / JPG",
    },
  ],
  completion: [
    {
      discipline: "설비",
      title: "절수설비 시험성적서 및 세대별 설치 사진대지",
      targetRole: "설비 협력사",
      format: "PDF / JPG",
    },
    {
      discipline: "건축",
      title: "단열재 납품확인서 및 시험성적서 일괄",
      targetRole: "시공사·자재업체",
      format: "PDF",
    },
    {
      discipline: "소방",
      title: "소방시설 완공검사필증 및 사진대지",
      targetRole: "소방 감리단",
      format: "PDF",
    },
  ],
};

export function makeItemId(prefix = "item"): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export function formatLocalYmd(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function addDaysYmd(baseDate: Date, offsetDays: number): string {
  const d = new Date(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate() + offsetDays);
  return formatLocalYmd(d);
}

export function calculateDDay(
  dueDate: string,
  now: Date = new Date()
): { label: string; diffDays: number; urgency: "overdue" | "urgent" | "soon" | "normal" } {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(dueDate || "").trim());
  if (!match) {
    return { label: "기한 미정", diffDays: 999, urgency: "normal" };
  }
  const target = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diffDays = Math.round((target.getTime() - today.getTime()) / (24 * 60 * 60 * 1000));

  if (diffDays === 0) return { label: "D-Day", diffDays: 0, urgency: "urgent" };
  if (diffDays < 0) {
    return { label: `D+${Math.abs(diffDays)}`, diffDays, urgency: "overdue" };
  }
  if (diffDays <= 3) return { label: `D-${diffDays}`, diffDays, urgency: "urgent" };
  if (diffDays <= 7) return { label: `D-${diffDays}`, diffDays, urgency: "soon" };
  return { label: `D-${diffDays}`, diffDays, urgency: "normal" };
}

export function createTemplateCheckItems(
  stage: "permit" | "construction" | "completion"
): SupplementCheckItem[] {
  const nowIso = new Date().toISOString();
  return PERMIT_STAGE_TEMPLATES[stage].map((tpl, idx) => ({
    ...tpl,
    id: `tpl-${stage}-${idx + 1}-${Date.now().toString(36)}`,
    status: "pending" as const,
    updatedAt: nowIso,
  }));
}

export function buildInitialDemoProjects(baseDate: Date = new Date()): ProjectDemoItem[] {
  const duePermit = addDaysYmd(baseDate, 7);
  const dueConst = addDaysYmd(baseDate, 3);
  const dueComp = addDaysYmd(baseDate, -1);

  return [
    {
      id: "PRJ-2026-081",
      title: "서초구 방배동 근린생활시설 신축",
      client: "정우개발(주) (대표 이정우)",
      department: "서초구청 건축과 (2차 보완 통보)",
      docNumber: "서초-건축-2026-8812호",
      architectOffice: "(주)세움종합건축사사무소",
      stage: "permit",
      stageLabel: STAGE_LABELS.permit,
      dueDate: duePermit,
      dDay: calculateDDay(duePermit, baseDate).label,
      status: "in_review",
      requestedFiles: [
        "구조안전 및 내진설계 확인서 (지내력 계산서 포함)",
        "소방시설 착공동의서 및 피난계단 상세도",
        "에너지절약계획서(EPI) 부문별 이행검토서",
      ],
      checkItems: [
        {
          id: "chk-081-1",
          discipline: "구조",
          title: "지하 1층 구조안전확인서 및 지내력 계산서",
          targetRole: "(주)한국구조안전기술",
          format: "PDF (서명/날인본)",
          status: "completed",
          fileName: "방배근생_구조안전확인서_지내력v2.pdf",
          version: "v2",
          actionNote: "지내력 계산서(v2) 반영 완료 (도서 p.14~28 첨부 / 직인날인본)",
        },
        {
          id: "chk-081-2",
          discipline: "소방",
          title: "옥상 피난계단 유효너비 1.2m 확보 상세도",
          targetRole: "한빛소방엔지니어링",
          format: "DWG / PDF",
          status: "reviewing",
          fileName: "A-301_계단단면상세_수정본.dwg",
          version: "v1",
          actionNote: "A-301 계단상세도 유효너비 1,200mm 표기 확인 중",
        },
        {
          id: "chk-081-3",
          discipline: "에너지",
          title: "건축물 에너지절약계획서(EPI) 열관류율 성적서",
          targetRole: "녹색에너지컨설팅",
          format: "HWP / PDF",
          status: "pending",
          actionNote: "협력사 단열재 시험성적서 제출 대기",
        },
      ],
      submittedFilesCount: 2,
    },
    {
      id: "PRJ-2026-079",
      title: "성남시 판교 단독주택 착공신고 보완",
      client: "건축주 김민수",
      department: "분당구청 건축허가팀 (1차 보완)",
      docNumber: "분당-허가-2026-4103호",
      architectOffice: "(주)세움종합건축사사무소",
      stage: "construction",
      stageLabel: STAGE_LABELS.construction,
      dueDate: dueConst,
      dDay: calculateDDay(dueConst, baseDate).label,
      status: "pending",
      requestedFiles: [
        "지하굴착 심의 협의내역 및 흙막이 도면",
        "공사감리계약서 및 현장관리인 배치확인서",
      ],
      checkItems: [
        {
          id: "chk-079-1",
          discipline: "토목",
          title: "토질주상도(지반조사보고서) 및 흙막이 계산서",
          targetRole: "삼우지반토목설계",
          format: "PDF (공인성적서)",
          status: "pending",
          actionNote: "보링 조사 결과 포함 최종본 요청 완료",
        },
        {
          id: "chk-079-2",
          discipline: "건축",
          title: "공사감리계약서 및 감리원 지정신고서",
          targetRole: "시공사 (주)예손건설",
          format: "PDF (직인날인)",
          status: "pending",
          actionNote: "건축주·감리자 직인 날인본 대기",
        },
      ],
      submittedFilesCount: 0,
    },
    {
      id: "PRJ-2026-072",
      title: "마포구 연남동 다가구주택 사용승인(준공)",
      client: "건축주 박서연",
      department: "마포구청 주거환경과 (준공 현장조사)",
      docNumber: "마포-주거-2026-1927호",
      architectOffice: "(주)세움종합건축사사무소",
      stage: "completion",
      stageLabel: STAGE_LABELS.completion,
      dueDate: dueComp,
      dDay: calculateDDay(dueComp, baseDate).label,
      status: "approved",
      requestedFiles: [
        "절수설비 설치확인서 및 사진",
        "단열재 납품확인서 및 시험성적서",
        "소방시설 완공검사필증",
      ],
      checkItems: [
        {
          id: "chk-072-1",
          discipline: "설비",
          title: "절수설비 시험성적서 및 세대별 설치 사진",
          targetRole: "인테리어/설비 협력사",
          format: "PDF / JPG",
          status: "completed",
          fileName: "연남다가구_절수설비확인서_일괄.pdf",
          version: "v1",
          actionNote: "세대별 절수등급 라벨 사진 및 성적서 첨부 완료",
        },
        {
          id: "chk-072-2",
          discipline: "건축",
          title: "난연 단열재 납품확인서 및 바코드 성적서",
          targetRole: "단열재 자재 납품처",
          format: "PDF",
          status: "completed",
          fileName: "단열재_납품확인서_마포구청제출.pdf",
          version: "v1",
          actionNote: "외벽·지붕 단열재 납품확인서 및 시험성적서 일치 확인",
        },
        {
          id: "chk-072-3",
          discipline: "소방",
          title: "주택용 소방시설 완공 사진대지",
          targetRole: "현장 감리단",
          format: "PDF",
          status: "completed",
          fileName: "소방완공검사_사진대지.pdf",
          version: "v2",
          actionNote: "감지기·소화기 세대별 설치 사진 검측 승인 완료",
        },
      ],
      submittedFilesCount: 3,
    },
  ];
}

export function getProjectProgress(project: ProjectDemoItem): {
  total: number;
  completed: number;
  reviewing: number;
  pending: number;
  percent: number;
} {
  const items = project.checkItems || [];
  const total = items.length;
  const completed = items.filter((i) => i.status === "completed").length;
  const reviewing = items.filter((i) => i.status === "reviewing").length;
  const pending = items.filter((i) => i.status === "pending").length;
  const percent = total > 0 ? Math.round((completed / total) * 100) : 0;
  return { total, completed, reviewing, pending, percent };
}

export function normalizeProject(raw: ProjectDemoItem): ProjectDemoItem {
  const stage =
    raw.stage === "construction" || raw.stage === "completion" ? raw.stage : "permit";
  const checkItems = (Array.isArray(raw.checkItems) ? raw.checkItems : []).map((ci, idx) => ({
    ...ci,
    id: ci.id && String(ci.id).trim() ? String(ci.id) : `chk-${raw.id}-${idx + 1}`,
    discipline: DISCIPLINE_OPTIONS.includes(ci.discipline) ? ci.discipline : "건축",
    status: (ci.status === "completed" || ci.status === "reviewing"
      ? ci.status
      : "pending") as SupplementCheckItem["status"],
  }));
  const submittedFilesCount = checkItems.filter(
    (ci) => ci.status === "completed" || ci.status === "reviewing" || Boolean(ci.fileName)
  ).length;
  const allDone = checkItems.length > 0 && checkItems.every((ci) => ci.status === "completed");
  const anyReview = checkItems.some((ci) => ci.status === "reviewing" || ci.status === "completed");
  const status: ProjectDemoItem["status"] = allDone
    ? "approved"
    : anyReview
    ? "in_review"
    : "pending";

  return {
    ...raw,
    stage,
    stageLabel: STAGE_LABELS[stage],
    dDay: calculateDDay(raw.dueDate).label,
    checkItems,
    requestedFiles: checkItems.map((ci) => ci.title),
    submittedFilesCount,
    status,
  };
}

export function loadWorkspaceState(): { projects: ProjectDemoItem[]; isDemoMode: boolean } {
  if (typeof window === "undefined" || typeof localStorage === "undefined") {
    return { projects: buildInitialDemoProjects(), isDemoMode: true };
  }
  try {
    const rawDemo = localStorage.getItem(WORKSPACE_DEMO_KEY);
    const rawProjects = localStorage.getItem(WORKSPACE_STORAGE_KEY);
    if (rawProjects !== null) {
      const parsed = JSON.parse(rawProjects);
      if (Array.isArray(parsed)) {
        return {
          projects: parsed.map((p) => normalizeProject(p as ProjectDemoItem)),
          isDemoMode: rawDemo !== null ? rawDemo === "true" : false,
        };
      }
    }
  } catch {
    // fallback to demo projects
  }
  return { projects: buildInitialDemoProjects(), isDemoMode: true };
}

export function saveWorkspaceState(projects: ProjectDemoItem[], isDemoMode: boolean): void {
  if (typeof window === "undefined" || typeof localStorage === "undefined") return;
  try {
    localStorage.setItem(WORKSPACE_STORAGE_KEY, JSON.stringify(projects));
    localStorage.setItem(WORKSPACE_DEMO_KEY, String(isDemoMode));
  } catch {
    // ignore storage quota errors gracefully
  }
}

export function makeWorkspaceBackupJson(projects: ProjectDemoItem[]): string {
  return JSON.stringify(
    {
      app: "seumnote",
      version: 1,
      exportedAt: new Date().toISOString(),
      projects,
    },
    null,
    2
  );
}

export function parseWorkspaceBackupJson(raw: string): ProjectDemoItem[] {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error("올바른 JSON 파일이 아닙니다.");
  }

  const candidateList = Array.isArray(parsed)
    ? parsed
    : parsed && typeof parsed === "object" && Array.isArray((parsed as { projects?: unknown }).projects)
    ? (parsed as { projects: unknown[] }).projects
    : null;

  if (!candidateList) {
    throw new Error("세움노트 백업 형식이 아닙니다. (projects 배열 없음)");
  }

  const normalized: ProjectDemoItem[] = [];
  const seenIds = new Set<string>();

  for (const item of candidateList) {
    if (!item || typeof item !== "object") {
      throw new Error("잘못된 프로젝트 항목이 포함되어 있습니다.");
    }
    const obj = item as Partial<ProjectDemoItem>;
    if (!obj.id || !String(obj.id).trim() || !obj.title || !String(obj.title).trim()) {
      throw new Error("프로젝트 ID 또는 공사명이 누락된 항목이 있습니다.");
    }
    if (obj.stage !== "permit" && obj.stage !== "construction" && obj.stage !== "completion") {
      throw new Error(`유효하지 않은 인허가 단계입니다: ${String(obj.stage)}`);
    }
    if (!Array.isArray(obj.checkItems)) {
      throw new Error("체크리스트 배열(checkItems)이 누락된 프로젝트가 있습니다.");
    }
    const id = String(obj.id).trim();
    if (seenIds.has(id)) {
      throw new Error(`중복된 프로젝트 ID가 있습니다: ${id}`);
    }
    seenIds.add(id);

    normalized.push(
      normalizeProject({
        id,
        title: String(obj.title).trim(),
        client: obj.client ? String(obj.client) : "",
        department: obj.department ? String(obj.department) : "관할 지자체 건축과",
        docNumber: obj.docNumber ? String(obj.docNumber) : "",
        architectOffice: obj.architectOffice ? String(obj.architectOffice) : "",
        stage: obj.stage,
        stageLabel: STAGE_LABELS[obj.stage],
        dueDate: obj.dueDate ? String(obj.dueDate) : formatLocalYmd(new Date()),
        dDay: obj.dDay ? String(obj.dDay) : "",
        status: obj.status || "pending",
        requestedFiles: Array.isArray(obj.requestedFiles) ? obj.requestedFiles : [],
        checkItems: obj.checkItems as SupplementCheckItem[],
        submittedFilesCount: obj.submittedFilesCount || 0,
      })
    );
  }

  return normalized;
}

export function escapeHtml(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function escapeCsvText(value: unknown): string {
  const str = String(value ?? "");
  const neutralized = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${neutralized.replace(/"/g, '""')}"`;
}

export function buildPartnerRequestMessage(
  project: ProjectDemoItem,
  opts?: {
    discipline?: string;
    officeName?: string;
    includeOnlyOpen?: boolean;
    includeShareFooter?: boolean;
  }
): string {
  const discipline = opts?.discipline && opts.discipline !== "ALL" ? opts.discipline : null;
  const includeOnlyOpen = opts?.includeOnlyOpen ?? true;
  const officeName = opts?.officeName?.trim() || project.architectOffice?.trim() || "건축사사무소";
  const dDayInfo = calculateDDay(project.dueDate);

  let targetItems = project.checkItems || [];
  if (discipline) {
    targetItems = targetItems.filter((ci) => ci.discipline === discipline);
  }
  if (includeOnlyOpen) {
    const openOnly = targetItems.filter((ci) => ci.status !== "completed");
    if (openOnly.length > 0) targetItems = openOnly;
  }

  const scopeTitle = discipline ? `${discipline} 공종` : "보완 서류";
  const lines = [
    `[${officeName} · 인허가 보완 서류 요청]`,
    `━━━━━━━━━━━━━━━━━━`,
    `• 공사명: ${project.title}`,
    `• 인허가 단계: ${project.stageLabel}`,
    `• 허가관청: ${project.department}${project.docNumber ? ` (${project.docNumber})` : ""}`,
    `• 제출 마감: ${project.dueDate} (${dDayInfo.label})`,
    `━━━━━━━━━━━━━━━━━━`,
    `[요청 ${scopeTitle} 목록 (${targetItems.length}건)]`,
  ];

  if (targetItems.length === 0) {
    lines.push(`• 현재 요청할 보완 항목이 없습니다.`);
  } else {
    targetItems.forEach((item, idx) => {
      const statusText = STATUS_LABELS[item.status];
      lines.push(
        `${idx + 1}. [${item.discipline}] ${item.title}\n   - 담당: ${item.targetRole} / 형식: ${item.format} / 상태: ${statusText}`
      );
    });
  }

  lines.push(`━━━━━━━━━━━━━━━━━━`);
  lines.push(`마감 기한 내 회신 부탁드립니다. 감사합니다!`);
  if (opts?.includeShareFooter !== false) {
    lines.push(`※ 인허가 보완 관리 · 세움노트 (https://seumnote.vercel.app/#demo)`);
  }

  return lines.join("\n");
}

export function buildProjectChecklistCsv(project: ProjectDemoItem): string {
  const header = "No,공종,보완 요구사항,담당 협력사,요청 포맷,진행 상태,첨부 파일명,버전,조치 내용";
  const items = project.checkItems || [];
  const rows = items.map((item, idx) =>
    [
      idx + 1,
      escapeCsvText(item.discipline),
      escapeCsvText(item.title),
      escapeCsvText(item.targetRole),
      escapeCsvText(item.format),
      escapeCsvText(STATUS_LABELS[item.status]),
      escapeCsvText(item.fileName || ""),
      escapeCsvText(item.version || ""),
      escapeCsvText(item.actionNote || ""),
    ].join(",")
  );

  const progress = getProjectProgress(project);
  const footer = [
    escapeCsvText("합계"),
    escapeCsvText(project.stageLabel),
    escapeCsvText(`${project.title} (완료 ${progress.completed}/${progress.total}건 · ${progress.percent}%)`),
    escapeCsvText(project.department),
    escapeCsvText(`마감 ${project.dueDate}`),
    escapeCsvText(calculateDDay(project.dueDate).label),
    "",
    "",
    escapeCsvText(project.docNumber || ""),
  ].join(",");

  return `\uFEFF${[header, ...rows, footer].join("\r\n")}`;
}

export function downloadProjectChecklistCsv(project: ProjectDemoItem): boolean {
  try {
    const csv = buildProjectChecklistCsv(project);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    const safeTitle = String(project.title || "프로젝트")
      .replace(/[\\/:*?"<>|\s]+/g, "_")
      .slice(0, 28);
    link.href = url;
    link.download = `세움노트_보완체크리스트_${safeTitle}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    return true;
  } catch {
    return false;
  }
}

export function buildSeumterResponseHtml(project: ProjectDemoItem, officeName?: string): string {
  const progress = getProjectProgress(project);
  const office = officeName?.trim() || project.architectOffice?.trim() || "건축사사무소";
  const todayLabel = new Date().toLocaleDateString("ko-KR", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  const rowsHtml =
    project.checkItems.length === 0
      ? `<tr><td colspan="5" style="text-align:center;color:#64748b;padding:24px;">등록된 보완 요구사항 항목이 없습니다.</td></tr>`
      : project.checkItems
          .map((item, idx) => {
            const noteParts = [
              item.actionNote?.trim() || "",
              item.fileName
                ? `첨부: ${item.fileName}${item.version ? ` (${item.version})` : ""}`
                : "",
            ].filter(Boolean);
            const actionText = noteParts.length > 0 ? noteParts.join(" / ") : "조치 내용 미입력";
            const statusColor =
              item.status === "completed"
                ? "#047857"
                : item.status === "reviewing"
                ? "#1d4ed8"
                : "#b45309";
            const badgeBg =
              item.discipline === "소방"
                ? "#ffe4e6;color:#9f1239"
                : item.discipline === "에너지"
                ? "#d1fae5;color:#065f46"
                : item.discipline === "토목"
                ? "#fef3c7;color:#92400e"
                : "#dbeafe;color:#1e40af";

            return `<tr>
              <td style="text-align:center;font-weight:700;">${idx + 1}</td>
              <td style="text-align:center;"><span class="badge" style="background:${badgeBg};">${escapeHtml(
                item.discipline
              )}</span></td>
              <td>${escapeHtml(item.title)}<div class="meta-sub">담당: ${escapeHtml(
                item.targetRole
              )} · 형식: ${escapeHtml(item.format)}</div></td>
              <td>${escapeHtml(actionText)}</td>
              <td style="text-align:center;font-weight:700;color:${statusColor};">${escapeHtml(
                STATUS_LABELS[item.status]
              )}</td>
            </tr>`;
          })
          .join("\n");

  return `<!DOCTYPE html>
<html lang="ko">
<head>
  <meta charset="UTF-8" />
  <title>세움터 제출용 보완요구사항 대비 조치내역서 - ${escapeHtml(project.title)}</title>
  <style>
    * { box-sizing: border-box; }
    body { margin: 0; padding: 28px; font-family: -apple-system, BlinkMacSystemFont, "Malgun Gothic", sans-serif; color: #0f172a; line-height: 1.5; background: #f8fafc; }
    .toolbar { max-width: 210mm; margin: 0 auto 14px; display: flex; justify-content: space-between; align-items: center; background: #0f172a; color: #fff; padding: 12px 18px; border-radius: 10px; font-size: 12px; }
    .toolbar button { background: #2563eb; color: #fff; border: 0; padding: 8px 16px; border-radius: 8px; font-weight: 700; cursor: pointer; }
    .sheet { max-width: 210mm; margin: 0 auto; background: #fff; padding: 28px 30px; border: 1px solid #e2e8f0; }
    .header { text-align: center; border-bottom: 2px solid #0f172a; padding-bottom: 14px; margin-bottom: 20px; }
    .sub { font-size: 11px; color: #64748b; margin-bottom: 4px; }
    h1 { font-size: 20px; font-weight: 900; margin: 0; letter-spacing: 1px; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 18px; font-size: 11.5px; }
    th, td { border: 1px solid #475569; padding: 8px 10px; vertical-align: top; }
    th { background: #f1f5f9; font-weight: 700; }
    .badge { display: inline-block; padding: 2px 7px; border-radius: 4px; font-weight: 700; font-size: 10.5px; }
    .meta-sub { margin-top: 3px; font-size: 10px; color: #64748b; }
    .summary { font-size: 11.5px; text-align: right; color: #334155; margin-bottom: 18px; font-weight: 700; }
    .footer { margin-top: 28px; padding-top: 14px; border-top: 1px solid #cbd5e1; text-align: right; font-size: 11.5px; }
    .brand { margin-top: 18px; text-align: center; font-size: 10px; color: #64748b; }
    @media print {
      body { background: #fff; padding: 0; }
      .toolbar { display: none !important; }
      .sheet { border: none; max-width: none; padding: 10mm 12mm; }
      @page { size: A4 portrait; margin: 8mm; }
    }
  </style>
</head>
<body>
  <div class="toolbar">
    <div><strong>세움터 제출용 A4 보완조치내역서</strong> — ${escapeHtml(project.title)}</div>
    <button type="button" onclick="window.print()">인쇄 / PDF 저장</button>
  </div>
  <div class="sheet">
    <div class="header">
      <div class="sub">[건축법 시행규칙 별지 서식 호환 / 세움터 건축행정시스템 제출용]</div>
      <h1>건축 인허가 보완요구사항 대비 조치내역서</h1>
    </div>

    <table>
      <tr>
        <th style="width:130px;">공사명 (대지위치)</th>
        <td style="font-weight:700;">${escapeHtml(project.title)}</td>
        <th style="width:100px;">인허가 단계</th>
        <td style="width:130px;">${escapeHtml(project.stageLabel)}</td>
      </tr>
      <tr>
        <th>허가관청 / 공문번호</th>
        <td>${escapeHtml(project.department)}${project.docNumber ? ` / ${escapeHtml(project.docNumber)}` : ""}</td>
        <th>보완 마감일</th>
        <td>${escapeHtml(project.dueDate)} (${escapeHtml(calculateDDay(project.dueDate).label)})</td>
      </tr>
      <tr>
        <th>건축주 / 설계사무소</th>
        <td>${escapeHtml(project.client || "-")} / ${escapeHtml(office)}</td>
        <th>작성일자</th>
        <td>${escapeHtml(todayLabel)}</td>
      </tr>
    </table>

    <table>
      <thead>
        <tr>
          <th style="width:36px;text-align:center;">No</th>
          <th style="width:68px;text-align:center;">공종</th>
          <th style="width:36%;">지자체 보완 요구 지시사항</th>
          <th>조치 내용 및 첨부 도서명</th>
          <th style="width:72px;text-align:center;">조치 결과</th>
        </tr>
      </thead>
      <tbody>
        ${rowsHtml}
      </tbody>
    </table>

    <div class="summary">
      총 ${progress.total}건 중 조치완료 ${progress.completed}건 · 검토중 ${progress.reviewing}건 · 보완대기 ${progress.pending}건 (완료율 ${progress.percent}%)
    </div>

    <div class="footer">
      <div>상기와 같이 인허가 보완요구사항에 대한 조치내역서 및 관련 도서를 제출합니다.</div>
      <div style="margin-top:10px;font-weight:800;">제출자(설계사무소): ${escapeHtml(office)} (인/서명)</div>
    </div>

    <div class="brand">작성 도구: 세움노트 (SeumNote) · https://seumnote.vercel.app</div>
  </div>
</body>
</html>`;
}

export function openSeumterResponsePrintWindow(
  project: ProjectDemoItem,
  officeName?: string
): boolean {
  const win = window.open("", "_blank", "width=880,height=1050");
  if (!win) {
    return false;
  }
  const html = buildSeumterResponseHtml(project, officeName);
  win.document.open();
  win.document.write(html);
  win.document.close();
  return true;
}
