import React, { useState, useEffect, useMemo, type ChangeEvent } from "react";
import {
  FolderKanban,
  CheckCircle2,
  Clock,
  FileText,
  Link2,
  Copy,
  Download,
  Check,
  MessageCircle,
  ExternalLink,
  Sparkles,
  Plus,
  Pencil,
  Trash2,
  Upload,
  FileSpreadsheet,
  X,
  RotateCcw,
} from "lucide-react";
import { PartnerSubmitModal } from "@/components/PartnerSubmitModal";
import { trackEvent } from "@/lib/ga4";
import {
  DISCIPLINE_OPTIONS,
  MAX_WORKSPACE_BACKUP_BYTES,
  STAGE_LABELS,
  STATUS_LABELS,
  addDaysYmd,
  buildInitialDemoProjects,
  buildPartnerRequestMessage,
  calculateDDay,
  createTemplateCheckItems,
  downloadProjectChecklistCsv,
  getProjectProgress,
  loadWorkspaceState,
  makeItemId,
  makeWorkspaceBackupJson,
  normalizeProject,
  openSeumterResponsePrintWindow,
  parseWorkspaceBackupJson,
  saveWorkspaceState,
} from "@/lib/permitWorkspace";
import type {
  DisciplineType,
  PermitStage,
  ProjectDemoItem,
  SupplementCheckItem,
} from "@/types";

type ActiveTab = "projects" | "checklist" | "submit-link" | "pdf-result";
type ProjectStageKey = "permit" | "construction" | "completion";

interface ProjectFormState {
  editingId: string | null;
  title: string;
  client: string;
  department: string;
  docNumber: string;
  architectOffice: string;
  stage: ProjectStageKey;
  dueDate: string;
  applyTemplate: boolean;
}

const EMPTY_FORM = (): ProjectFormState => ({
  editingId: null,
  title: "",
  client: "",
  department: "",
  docNumber: "",
  architectOffice: "",
  stage: "permit",
  dueDate: addDaysYmd(new Date(), 14),
  applyTemplate: true,
});

export function ProductDemo() {
  const [initialState] = useState(() => loadWorkspaceState());
  const [projects, setProjects] = useState<ProjectDemoItem[]>(initialState.projects);
  const [isDemoMode, setIsDemoMode] = useState<boolean>(initialState.isDemoMode);
  const [activeTab, setActiveTab] = useState<ActiveTab>("projects");
  const [selectedProjectId, setSelectedProjectId] = useState<string>(
    initialState.projects[0]?.id || ""
  );
  const [stageFilter, setStageFilter] = useState<PermitStage>("all");
  const [copiedMsg, setCopiedMsg] = useState<string | null>(null);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [isSubmitModalOpen, setIsSubmitModalOpen] = useState(false);

  // 프로젝트 생성/수정 모달 상태
  const [projectModalOpen, setProjectModalOpen] = useState(false);
  const [projectForm, setProjectForm] = useState<ProjectFormState>(EMPTY_FORM);

  // 체크리스트 항목 추가/수정 상태
  const [isAddItemOpen, setIsAddItemOpen] = useState(false);
  const [newItemDiscipline, setNewItemDiscipline] = useState<DisciplineType>("건축");
  const [newItemTitle, setNewItemTitle] = useState("");
  const [newItemTargetRole, setNewItemTargetRole] = useState("");
  const [newItemFormat, setNewItemFormat] = useState("PDF (날인본)");
  const [newItemNote, setNewItemNote] = useState("");
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [editItemDraft, setEditItemDraft] = useState<Partial<SupplementCheckItem>>({});

  // 협력사 요청 메시지 생성기 상태
  const [requestDiscipline, setRequestDiscipline] = useState<string>("ALL");
  const [requestOfficeName, setRequestOfficeName] = useState<string>("");
  const [onlyOpenItems, setOnlyOpenItems] = useState<boolean>(true);
  const [includeShareFooter, setIncludeShareFooter] = useState<boolean>(true);

  useEffect(() => {
    saveWorkspaceState(projects, isDemoMode);
  }, [projects, isDemoMode]);

  useEffect(() => {
    if (!projectModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setProjectModalOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [projectModalOpen]);

  useEffect(() => {
    if (projects.length > 0 && !projects.some((p) => p.id === selectedProjectId)) {
      setSelectedProjectId(projects[0].id);
    }
  }, [projects, selectedProjectId]);

  const showNotice = (msg: string) => {
    setStatusNotice(msg);
    window.setTimeout(() => setStatusNotice((prev) => (prev === msg ? null : prev)), 3500);
  };

  const copyTextSafely = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const textarea = document.createElement("textarea");
      textarea.value = text;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
    }
    setCopiedMsg(key);
    window.setTimeout(() => setCopiedMsg((prev) => (prev === key ? null : prev)), 2500);
  };

  const filteredProjects = useMemo(
    () =>
      projects.filter((p) => {
        if (stageFilter === "all") return true;
        return p.stage === stageFilter;
      }),
    [projects, stageFilter]
  );

  const selectedProject = useMemo(
    () => projects.find((p) => p.id === selectedProjectId) || projects[0] || null,
    [projects, selectedProjectId]
  );

  const handleTabSwitch = (tab: ActiveTab) => {
    setActiveTab(tab);
    trackEvent("demo_tab_switch", { tab });
  };

  const updateProjectById = (
    projectId: string,
    updater: (proj: ProjectDemoItem) => ProjectDemoItem
  ) => {
    setProjects((prev) => prev.map((p) => (p.id === projectId ? normalizeProject(updater(p)) : p)));
    setIsDemoMode(false);
  };

  // 프로젝트 등록 / 수정 모달 열기
  const openCreateProjectModal = () => {
    setProjectForm(EMPTY_FORM());
    setProjectModalOpen(true);
  };

  const openEditProjectModal = (project: ProjectDemoItem) => {
    setProjectForm({
      editingId: project.id,
      title: project.title,
      client: project.client || "",
      department: project.department || "",
      docNumber: project.docNumber || "",
      architectOffice: project.architectOffice || "",
      stage: project.stage,
      dueDate: project.dueDate || addDaysYmd(new Date(), 14),
      applyTemplate: false,
    });
    setProjectModalOpen(true);
  };

  const handleSaveProjectForm = (e: React.FormEvent) => {
    e.preventDefault();
    const title = projectForm.title.trim();
    if (!title) {
      alert("공사명(대지위치)을 입력해 주세요.");
      return;
    }

    if (projectForm.editingId) {
      updateProjectById(projectForm.editingId, (p) => ({
        ...p,
        title,
        client: projectForm.client.trim(),
        department: projectForm.department.trim() || "관할 지자체 건축과",
        docNumber: projectForm.docNumber.trim(),
        architectOffice: projectForm.architectOffice.trim(),
        stage: projectForm.stage,
        stageLabel: STAGE_LABELS[projectForm.stage],
        dueDate: projectForm.dueDate,
      }));
      showNotice("프로젝트 정보가 저장되었습니다.");
    } else {
      const now = new Date();
      const newId = `PRJ-${now.getFullYear()}-${String(Math.floor(100 + Math.random() * 899))}`;
      const newItems = projectForm.applyTemplate
        ? createTemplateCheckItems(projectForm.stage)
        : [];
      const created = normalizeProject({
        id: newId,
        title,
        client: projectForm.client.trim(),
        department: projectForm.department.trim() || "관할 지자체 건축과",
        docNumber: projectForm.docNumber.trim(),
        architectOffice: projectForm.architectOffice.trim(),
        stage: projectForm.stage,
        stageLabel: STAGE_LABELS[projectForm.stage],
        dueDate: projectForm.dueDate,
        dDay: calculateDDay(projectForm.dueDate).label,
        status: "pending",
        requestedFiles: newItems.map((i) => i.title),
        checkItems: newItems,
        submittedFilesCount: 0,
      });
      setProjects((prev) => [created, ...prev]);
      setSelectedProjectId(created.id);
      setIsDemoMode(false);
      setActiveTab("checklist");
      trackEvent("workspace_create_project", {
        stage: projectForm.stage,
        with_template: projectForm.applyTemplate,
      });
      showNotice(`새 프로젝트 '${created.title}'가 추가되었습니다.`);
    }
    setProjectModalOpen(false);
  };

  const handleDeleteProject = (project: ProjectDemoItem) => {
    if (!window.confirm(`'${project.title}' 프로젝트와 보완 체크리스트를 삭제하시겠습니까?`)) {
      return;
    }
    setProjects((prev) => prev.filter((p) => p.id !== project.id));
    setIsDemoMode(false);
    showNotice("프로젝트가 삭제되었습니다.");
  };

  const handleClearDemoAndStart = () => {
    if (!window.confirm("예시 프로젝트 3건을 비우고 내 인허가 현장을 새로 등록하시겠습니까?")) {
      return;
    }
    setProjects([]);
    setSelectedProjectId("");
    setIsDemoMode(false);
    openCreateProjectModal();
  };

  const handleLoadSamples = () => {
    const samples = buildInitialDemoProjects();
    setProjects(samples);
    setSelectedProjectId(samples[0]?.id || "");
    setIsDemoMode(true);
    showNotice("예시 프로젝트 3건을 불러왔습니다.");
  };

  // 체크리스트 항목 CRUD
  const handleAddCheckItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProject) return;
    const title = newItemTitle.trim();
    if (!title) {
      alert("보완 요구사항 내용을 입력해 주세요.");
      return;
    }
    const createdItem: SupplementCheckItem = {
      id: makeItemId("chk"),
      discipline: newItemDiscipline,
      title,
      targetRole: newItemTargetRole.trim() || `${newItemDiscipline} 협력사`,
      format: newItemFormat.trim() || "PDF",
      status: "pending",
      actionNote: newItemNote.trim() || undefined,
      updatedAt: new Date().toISOString(),
    };
    updateProjectById(selectedProject.id, (p) => ({
      ...p,
      checkItems: [...p.checkItems, createdItem],
    }));
    setNewItemTitle("");
    setNewItemTargetRole("");
    setNewItemNote("");
    setIsAddItemOpen(false);
    trackEvent("workspace_add_check_item", { discipline: newItemDiscipline });
    showNotice("보완 항목이 추가되었습니다.");
  };

  const handleSetItemStatus = (
    itemId: string,
    status: SupplementCheckItem["status"]
  ) => {
    if (!selectedProject) return;
    updateProjectById(selectedProject.id, (p) => ({
      ...p,
      checkItems: p.checkItems.map((ci) =>
        ci.id === itemId ? { ...ci, status, updatedAt: new Date().toISOString() } : ci
      ),
    }));
  };

  const startEditItem = (item: SupplementCheckItem) => {
    setEditingItemId(item.id || null);
    setEditItemDraft({
      title: item.title,
      discipline: item.discipline,
      targetRole: item.targetRole,
      format: item.format,
      fileName: item.fileName || "",
      version: item.version || "",
      actionNote: item.actionNote || "",
    });
  };

  const saveEditItem = (itemId: string) => {
    if (!selectedProject) return;
    updateProjectById(selectedProject.id, (p) => ({
      ...p,
      checkItems: p.checkItems.map((ci) =>
        ci.id === itemId
          ? {
              ...ci,
              title: editItemDraft.title?.trim() || ci.title,
              discipline: editItemDraft.discipline || ci.discipline,
              targetRole: editItemDraft.targetRole?.trim() || ci.targetRole,
              format: editItemDraft.format?.trim() || ci.format,
              fileName: editItemDraft.fileName?.trim() || undefined,
              version: editItemDraft.version?.trim() || undefined,
              actionNote: editItemDraft.actionNote?.trim() || undefined,
              updatedAt: new Date().toISOString(),
            }
          : ci
      ),
    }));
    setEditingItemId(null);
    setEditItemDraft({});
    showNotice("보완 항목 내용이 저장되었습니다.");
  };

  const handleDeleteItem = (itemId: string, title: string) => {
    if (!selectedProject) return;
    if (!window.confirm(`'${title}' 항목을 삭제하시겠습니까?`)) return;
    updateProjectById(selectedProject.id, (p) => ({
      ...p,
      checkItems: p.checkItems.filter((ci) => ci.id !== itemId),
    }));
  };

  const handleSubmissionComplete = (updatedCheckItem: SupplementCheckItem) => {
    if (!selectedProject) return;
    updateProjectById(selectedProject.id, (proj) => ({
      ...proj,
      checkItems: proj.checkItems.map((ci) =>
        (updatedCheckItem.id && ci.id === updatedCheckItem.id) ||
        ci.title === updatedCheckItem.title
          ? updatedCheckItem
          : ci
      ),
    }));
    showNotice(`'${updatedCheckItem.title}' 제출본이 검토중 상태로 저장되었습니다.`);
  };

  // JSON 백업 / 복원
  const handleDownloadBackup = () => {
    const json = makeWorkspaceBackupJson(projects);
    const blob = new Blob([json], { type: "application/json;charset=utf-8;" });
    if (blob.size > MAX_WORKSPACE_BACKUP_BYTES) {
      alert("백업 파일이 5MB를 초과했습니다.");
      return;
    }
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `seumnote-workspace-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    trackEvent("workspace_backup_json", { count: projects.length });
    showNotice(`프로젝트 ${projects.length}건을 JSON으로 백업했습니다.`);
  };

  const handleRestoreBackup = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.currentTarget.files?.[0];
    e.currentTarget.value = "";
    if (!file) return;
    if (file.size > MAX_WORKSPACE_BACKUP_BYTES) {
      alert("5MB 이하의 세움노트 JSON 백업 파일을 선택해 주세요.");
      return;
    }
    try {
      const restored = parseWorkspaceBackupJson(await file.text());
      if (
        projects.length > 0 &&
        !window.confirm(
          `현재 목록을 백업 파일의 프로젝트 ${restored.length}건으로 교체하시겠습니까?`
        )
      ) {
        return;
      }
      setProjects(restored);
      setSelectedProjectId(restored[0]?.id || "");
      setIsDemoMode(false);
      showNotice(`백업에서 프로젝트 ${restored.length}건을 복원했습니다.`);
    } catch (err) {
      alert(err instanceof Error ? err.message : "백업 파일을 읽지 못했습니다.");
    }
  };

  const handlePrintPdf = () => {
    if (!selectedProject) return;
    trackEvent("demo_print_pdf", { project_id: selectedProject.id });
    const ok = openSeumterResponsePrintWindow(
      selectedProject,
      requestOfficeName || selectedProject.architectOffice
    );
    if (!ok) {
      alert("팝업이 차단되었습니다. 브라우저 팝업 허용 후 다시 시도해 주세요.");
    }
  };

  const handleDownloadCsv = () => {
    if (!selectedProject) return;
    const ok = downloadProjectChecklistCsv(selectedProject);
    if (ok) {
      trackEvent("workspace_export_csv", { project_id: selectedProject.id });
      showNotice("보완 체크리스트를 엑셀(CSV)로 저장했습니다.");
    }
  };

  const requestPreview = useMemo(() => {
    if (!selectedProject) return "";
    return buildPartnerRequestMessage(selectedProject, {
      discipline: requestDiscipline,
      officeName: requestOfficeName,
      includeOnlyOpen: onlyOpenItems,
      includeShareFooter,
    });
  }, [selectedProject, requestDiscipline, requestOfficeName, onlyOpenItems, includeShareFooter]);

  const projectDisciplines = useMemo(() => {
    if (!selectedProject) return [];
    return Array.from(new Set(selectedProject.checkItems.map((ci) => ci.discipline)));
  }, [selectedProject]);

  const selectedProgress = selectedProject ? getProjectProgress(selectedProject) : null;
  const selectedDDay = selectedProject ? calculateDDay(selectedProject.dueDate) : null;

  const getDisciplineBadgeClass = (discipline: string) => {
    switch (discipline) {
      case "구조":
        return "bg-blue-100 text-blue-800 border-blue-200";
      case "토목":
        return "bg-amber-100 text-amber-800 border-amber-200";
      case "소방":
        return "bg-rose-100 text-rose-800 border-rose-200";
      case "에너지":
        return "bg-emerald-100 text-emerald-800 border-emerald-200";
      case "설비":
        return "bg-cyan-100 text-cyan-800 border-cyan-200";
      default:
        return "bg-purple-100 text-purple-800 border-purple-200";
    }
  };

  const getDDayBadgeClass = (urgency: "overdue" | "urgent" | "soon" | "normal") => {
    switch (urgency) {
      case "overdue":
        return "bg-rose-100 text-rose-700 border-rose-300";
      case "urgent":
        return "bg-red-50 text-red-600 border-red-200";
      case "soon":
        return "bg-amber-50 text-amber-700 border-amber-200";
      default:
        return "bg-slate-100 text-slate-600 border-slate-200";
    }
  };

  return (
    <section id="demo" className="py-20 sm:py-28 bg-[#F8FAFC]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-100 text-blue-800 text-xs font-bold mb-4">
            <Sparkles className="w-3.5 h-3.5 text-blue-600" />
            <span>바로 쓰는 무료 인허가 보완 워크스페이스 (자동 저장 · 설치 불필요)</span>
          </div>
          <h2 className="text-2xl sm:text-4xl font-black text-[#0F172A] tracking-tight leading-snug">
            건축사를 위해 군더더기 없이 <br className="hidden sm:inline" />
            바로 저장하고 출력하는 실무 대시보드
          </h2>
          <p className="mt-4 text-base sm:text-lg text-slate-600 font-medium leading-relaxed">
            내 인허가 현장을 직접 등록하면 브라우저에 자동 저장되며, 협력사 카톡 보완요청서 복사부터 실제 항목 기반 A4 세움터 조치내역서·엑셀(CSV) 출력까지 즉시 가능합니다.
          </p>
        </div>

        {/* 예시 모드 배너 & 워크스페이스 툴바 */}
        <div className="mt-10 space-y-3">
          {isDemoMode && (
            <div className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs text-amber-900">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-amber-600 shrink-0" />
                <span>
                  현재 <strong>예시 인허가 프로젝트 3건</strong>이 표시 중입니다. 변경사항은 이 기기에 자동 저장됩니다.
                </span>
              </div>
              <button
                type="button"
                onClick={handleClearDemoAndStart}
                className="px-3.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-white font-bold whitespace-nowrap cursor-pointer shrink-0"
              >
                예시 비우고 내 인허가 현장 시작
              </button>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={openCreateProjectModal}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#2563EB] hover:bg-blue-700 text-white text-xs font-bold shadow-xs cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>새 프로젝트 등록</span>
              </button>
              <button
                type="button"
                onClick={handleDownloadBackup}
                disabled={projects.length === 0}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-bold cursor-pointer disabled:opacity-45"
              >
                <Download className="w-3.5 h-3.5" />
                <span>JSON 백업</span>
              </button>
              <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-bold cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                <span>JSON 복원</span>
                <input
                  type="file"
                  accept=".json,application/json"
                  className="sr-only"
                  onChange={handleRestoreBackup}
                />
              </label>
              {projects.length === 0 && (
                <button
                  type="button"
                  onClick={handleLoadSamples}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>예시 데이터 불러오기</span>
                </button>
              )}
            </div>
            {statusNotice && (
              <span
                role="status"
                className="text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-lg"
              >
                ✓ {statusNotice}
              </span>
            )}
          </div>
        </div>

        {/* 대시보드 뷰어 프레임 */}
        <div className="mt-4 rounded-2xl border border-[#E2E8F0] bg-white shadow-elevated overflow-hidden">
          {/* 상단 탭 네비게이션 */}
          <div className="bg-[#F8FAFC] border-b border-[#E2E8F0] px-4 pt-3 flex flex-wrap gap-2">
            {(
              [
                { key: "projects", icon: FolderKanban, label: "1. 프로젝트 진행 현황" },
                { key: "checklist", icon: CheckCircle2, label: "2. 보완사항 체크리스트" },
                { key: "submit-link", icon: Link2, label: "3. 협력사 보완요청 · 제출" },
                { key: "pdf-result", icon: FileText, label: "4. 세움터 결과표 PDF · CSV" },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => handleTabSwitch(tab.key)}
                  className={`px-3.5 sm:px-4 py-2.5 rounded-t-xl text-xs sm:text-sm font-bold flex items-center gap-1.5 sm:gap-2 border-t border-x transition-all cursor-pointer ${
                    activeTab === tab.key
                      ? "bg-white text-[#2563EB] border-slate-200 -mb-[1px] shadow-xs"
                      : "bg-transparent text-slate-600 border-transparent hover:text-slate-900"
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* 탭 내용 영역 */}
          <div className="p-4 sm:p-8 min-h-[460px]">
            {/* 프로젝트가 아예 없을 때 빈 상태 */}
            {projects.length === 0 ? (
              <div className="py-16 text-center space-y-4">
                <FolderKanban className="w-12 h-12 text-slate-300 mx-auto" />
                <div>
                  <h3 className="text-lg font-bold text-slate-900">등록된 인허가 프로젝트가 없습니다</h3>
                  <p className="text-xs text-slate-500 mt-1">
                    새 프로젝트를 등록하면 세움터 단계별 표준 보완 체크리스트가 자동 생성됩니다.
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={openCreateProjectModal}
                    className="px-4 py-2.5 rounded-xl bg-[#2563EB] hover:bg-blue-700 text-white text-xs font-bold cursor-pointer inline-flex items-center gap-1.5"
                  >
                    <Plus className="w-4 h-4" />
                    <span>첫 인허가 프로젝트 등록</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleLoadSamples}
                    className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
                  >
                    예시 데이터 다시 불러오기
                  </button>
                </div>
              </div>
            ) : (
              <>
                {/* 탭 1: 프로젝트 현황 */}
                {activeTab === "projects" && (
                  <div className="space-y-5 animate-in fade-in duration-200">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
                      <div>
                        <h3 className="font-bold text-slate-900 text-base">
                          진행 중인 인허가 프로젝트 ({filteredProjects.length}건)
                        </h3>
                        <p className="text-xs text-slate-500">
                          카드를 클릭하면 해당 프로젝트가 선택되고, 더블클릭 또는 탭 이동으로 보완사항을 편집할 수 있습니다.
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
                        {[
                          { key: "all", label: "전체" },
                          { key: "permit", label: "건축허가·심의" },
                          { key: "construction", label: "착공신고" },
                          { key: "completion", label: "사용승인" },
                        ].map((st) => (
                          <button
                            key={st.key}
                            type="button"
                            onClick={() => setStageFilter(st.key as PermitStage)}
                            className={`text-xs px-2.5 py-1 rounded-lg font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                              stageFilter === st.key
                                ? "bg-[#2563EB] text-white"
                                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                            }`}
                          >
                            {st.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      {filteredProjects.map((p) => {
                        const isSelected = p.id === selectedProject?.id;
                        const progress = getProjectProgress(p);
                        const dDay = calculateDDay(p.dueDate);
                        return (
                          <div
                            key={p.id}
                            onClick={() => setSelectedProjectId(p.id)}
                            className={`p-4 rounded-xl border-2 transition-all cursor-pointer flex flex-col justify-between gap-3 ${
                              isSelected
                                ? "border-[#2563EB] bg-blue-50/30 shadow-card"
                                : "border-slate-200 bg-white hover:border-slate-300"
                            }`}
                          >
                            <div>
                              <div className="flex items-center justify-between text-xs mb-2 gap-2">
                                <span className="font-mono text-slate-400 font-bold truncate">{p.id}</span>
                                <div className="flex items-center gap-1 shrink-0">
                                  <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                                    {p.stageLabel}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      openEditProjectModal(p);
                                    }}
                                    className="p-1 rounded hover:bg-slate-200 text-slate-500 cursor-pointer"
                                    title="프로젝트 수정"
                                  >
                                    <Pencil className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleDeleteProject(p);
                                    }}
                                    className="p-1 rounded hover:bg-rose-100 text-rose-500 cursor-pointer"
                                    title="프로젝트 삭제"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </div>

                              <h4 className="font-bold text-slate-900 text-sm leading-snug line-clamp-1">
                                {p.title}
                              </h4>
                              <p className="text-xs text-slate-500 mt-1 line-clamp-1">{p.department}</p>
                            </div>

                            <div className="space-y-2">
                              <div className="space-y-1">
                                <div className="flex items-center justify-between text-[11px] font-bold">
                                  <span className="text-slate-600">
                                    완료 {progress.completed}/{progress.total}건
                                  </span>
                                  <span className="text-blue-600">{progress.percent}%</span>
                                </div>
                                <div className="w-full h-2 rounded-full bg-slate-200 overflow-hidden">
                                  <div
                                    className={`h-full rounded-full transition-all ${
                                      progress.percent === 100 ? "bg-emerald-500" : "bg-[#2563EB]"
                                    }`}
                                    style={{ width: `${progress.percent}%` }}
                                  />
                                </div>
                              </div>

                              <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
                                <span
                                  className={`font-bold px-2 py-0.5 rounded border inline-flex items-center gap-1 ${getDDayBadgeClass(
                                    dDay.urgency
                                  )}`}
                                >
                                  <Clock className="w-3 h-3" />
                                  <span>{dDay.label}</span>
                                </span>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setSelectedProjectId(p.id);
                                    handleTabSwitch("checklist");
                                  }}
                                  className="font-bold text-blue-600 hover:underline cursor-pointer"
                                >
                                  체크리스트 열기 →
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* 탭 2: 보완 체크리스트 CRUD */}
                {activeTab === "checklist" && selectedProject && selectedProgress && selectedDDay && (
                  <div className="space-y-4 animate-in fade-in duration-200">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-bold px-2 py-0.5 rounded bg-blue-100 text-blue-700">
                            {selectedProject.stageLabel}
                          </span>
                          <h3 className="font-bold text-slate-900 text-base">
                            [{selectedProject.title}] 보완 요구사항
                          </h3>
                        </div>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {selectedProject.department}
                          {selectedProject.docNumber ? ` · ${selectedProject.docNumber}` : ""} · 완료{" "}
                          <strong>
                            {selectedProgress.completed}/{selectedProgress.total}건 ({selectedProgress.percent}%)
                          </strong>
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
                        <span
                          className={`text-xs font-bold px-2.5 py-1 rounded-lg border ${getDDayBadgeClass(
                            selectedDDay.urgency
                          )}`}
                        >
                          마감: {selectedProject.dueDate} ({selectedDDay.label})
                        </span>
                        <button
                          type="button"
                          onClick={() => setIsAddItemOpen((v) => !v)}
                          className="text-xs font-bold px-3 py-1.5 rounded-lg bg-[#2563EB] hover:bg-blue-700 text-white inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>보완 항목 추가</span>
                        </button>
                      </div>
                    </div>

                    {/* 항목 추가 폼 */}
                    {isAddItemOpen && (
                      <form
                        onSubmit={handleAddCheckItem}
                        className="p-4 rounded-xl border border-blue-200 bg-blue-50/40 space-y-3 text-xs"
                      >
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                          <select
                            value={newItemDiscipline}
                            onChange={(e) => setNewItemDiscipline(e.target.value as DisciplineType)}
                            className="p-2 rounded-lg border border-slate-300 bg-white font-bold text-slate-800"
                          >
                            {DISCIPLINE_OPTIONS.map((d) => (
                              <option key={d} value={d}>
                                {d}
                              </option>
                            ))}
                          </select>
                          <input
                            type="text"
                            value={newItemTargetRole}
                            onChange={(e) => setNewItemTargetRole(e.target.value)}
                            placeholder="담당 협력사 (예: 한빛소방)"
                            className="p-2 rounded-lg border border-slate-300 bg-white"
                          />
                          <input
                            type="text"
                            value={newItemFormat}
                            onChange={(e) => setNewItemFormat(e.target.value)}
                            placeholder="요청 포맷 (예: PDF 날인본)"
                            className="p-2 rounded-lg border border-slate-300 bg-white"
                          />
                        </div>
                        <input
                          type="text"
                          value={newItemTitle}
                          onChange={(e) => setNewItemTitle(e.target.value)}
                          placeholder="지자체 보완 요구 지시사항 입력 *"
                          className="w-full p-2 rounded-lg border border-slate-300 bg-white font-semibold"
                          required
                        />
                        <input
                          type="text"
                          value={newItemNote}
                          onChange={(e) => setNewItemNote(e.target.value)}
                          placeholder="초기 조치 메모 (선택)"
                          className="w-full p-2 rounded-lg border border-slate-300 bg-white"
                        />
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setIsAddItemOpen(false)}
                            className="px-3 py-1.5 rounded-lg bg-white border border-slate-300 text-slate-600 font-bold cursor-pointer"
                          >
                            취소
                          </button>
                          <button
                            type="submit"
                            className="px-3.5 py-1.5 rounded-lg bg-[#2563EB] text-white font-bold cursor-pointer"
                          >
                            항목 저장
                          </button>
                        </div>
                      </form>
                    )}

                    {/* 항목 리스트 */}
                    <div className="space-y-3">
                      {selectedProject.checkItems.length === 0 ? (
                        <div className="p-8 text-center rounded-xl border border-dashed border-slate-300 text-xs text-slate-500">
                          아직 등록된 보완 항목이 없습니다. 상단 <strong>보완 항목 추가</strong> 버튼으로 공문 요구사항을 입력해 보세요.
                        </div>
                      ) : (
                        selectedProject.checkItems.map((item, idx) => {
                          const itemId = item.id || `idx-${idx}`;
                          const isEditing = editingItemId === itemId;
                          return (
                            <div
                              key={itemId}
                              className="p-3.5 rounded-xl border border-slate-200 bg-white space-y-3 hover:border-slate-300"
                            >
                              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                                <div className="flex items-start gap-3 min-w-0">
                                  <span
                                    className={`text-[11px] font-bold px-2 py-1 rounded-lg border shrink-0 mt-0.5 ${getDisciplineBadgeClass(
                                      item.discipline
                                    )}`}
                                  >
                                    {item.discipline}
                                  </span>
                                  <div className="min-w-0">
                                    <div className="text-sm font-bold text-slate-900">{item.title}</div>
                                    <div className="text-xs text-slate-500 mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                                      <span>
                                        담당: <strong className="text-slate-700">{item.targetRole}</strong>
                                      </span>
                                      <span>·</span>
                                      <span>형식: {item.format}</span>
                                      {item.fileName && (
                                        <>
                                          <span>·</span>
                                          <span className="text-blue-600 font-medium">
                                            제출본: {item.fileName} {item.version ? `(${item.version})` : ""}
                                          </span>
                                        </>
                                      )}
                                    </div>
                                    {item.actionNote && (
                                      <p className="text-[11px] text-emerald-700 bg-emerald-50/70 px-2 py-1 rounded mt-1.5 inline-block">
                                        조치: {item.actionNote}
                                      </p>
                                    )}
                                  </div>
                                </div>

                                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                                  {(["pending", "reviewing", "completed"] as const).map((st) => (
                                    <button
                                      key={st}
                                      type="button"
                                      onClick={() => handleSetItemStatus(itemId, st)}
                                      className={`text-[11px] font-bold px-2.5 py-1 rounded-lg border cursor-pointer transition-colors ${
                                        item.status === st
                                          ? st === "completed"
                                            ? "bg-emerald-600 text-white border-emerald-600"
                                            : st === "reviewing"
                                            ? "bg-blue-600 text-white border-blue-600"
                                            : "bg-amber-500 text-white border-amber-500"
                                          : "bg-slate-50 text-slate-500 border-slate-200 hover:bg-slate-100"
                                      }`}
                                    >
                                      {STATUS_LABELS[st]}
                                    </button>
                                  ))}
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const msg = buildPartnerRequestMessage(selectedProject, {
                                        discipline: item.discipline,
                                        officeName: requestOfficeName,
                                        includeOnlyOpen: false,
                                        includeShareFooter,
                                      });
                                      copyTextSafely(msg, `item-${itemId}`);
                                      trackEvent("workspace_copy_partner_request", {
                                        discipline: item.discipline,
                                      });
                                    }}
                                    className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-[#FEE500]/60 hover:bg-[#FEE500] text-slate-900 inline-flex items-center gap-1 cursor-pointer"
                                    title="해당 공종 카톡 보완요청서 복사"
                                  >
                                    {copiedMsg === `item-${itemId}` ? (
                                      <Check className="w-3 h-3 text-emerald-700" />
                                    ) : (
                                      <MessageCircle className="w-3 h-3" />
                                    )}
                                    <span>{copiedMsg === `item-${itemId}` ? "복사됨" : "카톡"}</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => (isEditing ? setEditingItemId(null) : startEditItem(item))}
                                    className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 cursor-pointer"
                                    title="조치내용·파일 편집"
                                  >
                                    <Pencil className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteItem(itemId, item.title)}
                                    className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 cursor-pointer"
                                    title="항목 삭제"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </div>

                              {isEditing && (
                                <div className="pt-3 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                                  <input
                                    type="text"
                                    value={editItemDraft.title || ""}
                                    onChange={(e) =>
                                      setEditItemDraft((d) => ({ ...d, title: e.target.value }))
                                    }
                                    placeholder="보완 요구사항"
                                    className="sm:col-span-2 p-2 rounded-lg border border-slate-300"
                                  />
                                  <input
                                    type="text"
                                    value={editItemDraft.targetRole || ""}
                                    onChange={(e) =>
                                      setEditItemDraft((d) => ({ ...d, targetRole: e.target.value }))
                                    }
                                    placeholder="담당 협력사"
                                    className="p-2 rounded-lg border border-slate-300"
                                  />
                                  <input
                                    type="text"
                                    value={editItemDraft.format || ""}
                                    onChange={(e) =>
                                      setEditItemDraft((d) => ({ ...d, format: e.target.value }))
                                    }
                                    placeholder="요청 포맷"
                                    className="p-2 rounded-lg border border-slate-300"
                                  />
                                  <input
                                    type="text"
                                    value={editItemDraft.fileName || ""}
                                    onChange={(e) =>
                                      setEditItemDraft((d) => ({ ...d, fileName: e.target.value }))
                                    }
                                    placeholder="첨부 파일명 (예: 구조확인서_v2.pdf)"
                                    className="p-2 rounded-lg border border-slate-300"
                                  />
                                  <input
                                    type="text"
                                    value={editItemDraft.version || ""}
                                    onChange={(e) =>
                                      setEditItemDraft((d) => ({ ...d, version: e.target.value }))
                                    }
                                    placeholder="버전 (예: v2)"
                                    className="p-2 rounded-lg border border-slate-300"
                                  />
                                  <input
                                    type="text"
                                    value={editItemDraft.actionNote || ""}
                                    onChange={(e) =>
                                      setEditItemDraft((d) => ({ ...d, actionNote: e.target.value }))
                                    }
                                    placeholder="조치 내용 (A4 세움터 조치내역서에 그대로 출력됩니다)"
                                    className="sm:col-span-2 p-2 rounded-lg border border-slate-300"
                                  />
                                  <div className="sm:col-span-2 flex justify-end gap-2">
                                    <button
                                      type="button"
                                      onClick={() => setEditingItemId(null)}
                                      className="px-3 py-1.5 rounded-lg bg-slate-100 text-slate-700 font-bold cursor-pointer"
                                    >
                                      취소
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => saveEditItem(itemId)}
                                      className="px-3.5 py-1.5 rounded-lg bg-emerald-600 text-white font-bold cursor-pointer"
                                    >
                                      수정 저장
                                    </button>
                                  </div>
                                </div>
                              )}
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                )}

                {/* 탭 3: 협력사 카톡/문자 보완요청서 생성기 & 제출 체험 */}
                {activeTab === "submit-link" && selectedProject && (
                  <div className="max-w-2xl mx-auto space-y-4 animate-in fade-in duration-200">
                    <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 space-y-3">
                      <div className="flex items-start gap-3">
                        <div className="w-8 h-8 rounded-lg bg-[#FEE500] flex items-center justify-center text-slate-900 shrink-0 shadow-xs">
                          <MessageCircle className="w-4 h-4 fill-slate-900" />
                        </div>
                        <div className="text-xs text-amber-950">
                          <strong className="block font-bold text-sm">
                            실전 협력사(구조·소방·설비) 카톡 보완요청서 생성기
                          </strong>
                          선택한 공종과 미완료 항목만 자동 정리해 카카오톡·문자로 바로 보낼 수 있습니다.
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                        <input
                          type="text"
                          value={requestOfficeName}
                          onChange={(e) => setRequestOfficeName(e.target.value)}
                          placeholder={selectedProject.architectOffice || "발신 설계사무소명 (예: 한빛건축)"}
                          className="p-2 rounded-lg border border-amber-300 bg-white"
                        />
                        <div className="flex flex-wrap items-center gap-3 px-1">
                          <label className="inline-flex items-center gap-1.5 cursor-pointer text-amber-950 font-semibold">
                            <input
                              type="checkbox"
                              checked={onlyOpenItems}
                              onChange={(e) => setOnlyOpenItems(e.target.checked)}
                              className="accent-blue-600"
                            />
                            <span>미완료 항목만</span>
                          </label>
                          <label className="inline-flex items-center gap-1.5 cursor-pointer text-amber-950 font-semibold">
                            <input
                              type="checkbox"
                              checked={includeShareFooter}
                              onChange={(e) => setIncludeShareFooter(e.target.checked)}
                              className="accent-blue-600"
                            />
                            <span>세움노트 링크 포함</span>
                          </label>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 text-xs">
                        <button
                          type="button"
                          onClick={() => setRequestDiscipline("ALL")}
                          className={`px-2.5 py-1 rounded-lg font-bold border cursor-pointer ${
                            requestDiscipline === "ALL"
                              ? "bg-slate-900 text-white border-slate-900"
                              : "bg-white text-slate-700 border-amber-300"
                          }`}
                        >
                          전체 공종
                        </button>
                        {projectDisciplines.map((disc) => (
                          <button
                            key={disc}
                            type="button"
                            onClick={() => setRequestDiscipline(disc)}
                            className={`px-2.5 py-1 rounded-lg font-bold border cursor-pointer ${
                              requestDiscipline === disc
                                ? "bg-blue-600 text-white border-blue-600"
                                : "bg-white text-slate-700 border-amber-300"
                            }`}
                          >
                            {disc}
                          </button>
                        ))}
                      </div>

                      <pre className="p-3.5 rounded-xl bg-white border border-amber-200 text-[11px] sm:text-xs text-slate-800 whitespace-pre-wrap font-sans leading-relaxed max-h-60 overflow-y-auto">
                        {requestPreview}
                      </pre>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            copyTextSafely(requestPreview, "partner-msg");
                            trackEvent("workspace_copy_partner_request", {
                              discipline: requestDiscipline,
                            });
                            showNotice("협력사 카톡 보완요청서가 복사되었습니다.");
                          }}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#FEE500] hover:bg-[#f5dc00] text-[#191919] text-xs font-black cursor-pointer shadow-xs"
                        >
                          {copiedMsg === "partner-msg" ? (
                            <Check className="w-4 h-4" />
                          ) : (
                            <Copy className="w-4 h-4" />
                          )}
                          <span>
                            {copiedMsg === "partner-msg"
                              ? "복사 완료! 카톡방에 붙여넣기"
                              : "카톡 보완요청서 복사"}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setIsSubmitModalOpen(true)}
                          className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#2563EB] hover:bg-blue-700 text-white text-xs font-bold cursor-pointer shadow-xs"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          <span>협력사 제출창 체험</span>
                        </button>
                      </div>
                    </div>

                    <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-[11px] text-slate-600">
                      💡 정식 클라우드 링크 자동 발송(비회원 200MB 파일 업로드·카카오 알림톡 리마인드)은 상단/요금제의 <strong>Pro 플랜</strong> 도입 문의를 통해 세팅해 드립니다.
                    </div>
                  </div>
                )}

                {/* 탭 4: 세움터 보완결과표 PDF · CSV 출력 */}
                {activeTab === "pdf-result" && selectedProject && selectedProgress && (
                  <div className="max-w-3xl mx-auto space-y-4 animate-in fade-in duration-200">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
                      <div>
                        <h3 className="font-bold text-slate-900 text-base">
                          지자체(세움터) 제출용 보완요구사항 대비 조치내역서
                        </h3>
                        <p className="text-xs text-slate-500">
                          체크리스트에 입력한 실제 항목·파일명·조치내용이 그대로 반영됩니다.
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={handleDownloadCsv}
                          className="text-xs font-bold bg-white border border-emerald-500 text-emerald-700 hover:bg-emerald-50 px-3 py-2 rounded-lg flex items-center gap-1.5 cursor-pointer"
                        >
                          <FileSpreadsheet className="w-3.5 h-3.5" />
                          <span>엑셀(CSV) 저장</span>
                        </button>
                        <button
                          type="button"
                          onClick={handlePrintPdf}
                          className="text-xs font-bold bg-[#2563EB] text-white px-3.5 py-2 rounded-lg flex items-center gap-1.5 hover:bg-blue-700 cursor-pointer shadow-xs transition-all active:scale-95"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>세움터 A4 PDF 출력 / 인쇄</span>
                        </button>
                      </div>
                    </div>

                    {/* 실시간 A4 공문 미리보기 */}
                    <div className="bg-white border-2 border-slate-300 p-5 sm:p-8 rounded-xl shadow-card text-xs space-y-4 font-sans overflow-x-auto">
                      <div className="text-center pb-3 border-b-2 border-slate-900">
                        <span className="text-[10px] text-slate-400 block mb-1">
                          [건축법 시행규칙 별지 서식 호환]
                        </span>
                        <h4 className="text-base sm:text-lg font-black text-slate-900 tracking-wider">
                          건축 인허가 보완요구사항 대비 조치내역서
                        </h4>
                      </div>

                      <table className="w-full border-collapse border border-slate-300 text-left">
                        <tbody>
                          <tr className="bg-slate-50">
                            <th className="border border-slate-300 p-2 w-28 font-bold text-slate-700">
                              공사명 (대지위치)
                            </th>
                            <td className="border border-slate-300 p-2 text-slate-800 font-semibold">
                              {selectedProject.title}
                            </td>
                          </tr>
                          <tr>
                            <th className="border border-slate-300 p-2 font-bold text-slate-700">
                              허가관청 / 공문번호
                            </th>
                            <td className="border border-slate-300 p-2 text-slate-800">
                              {selectedProject.department}
                              {selectedProject.docNumber ? ` / ${selectedProject.docNumber}` : ""}
                            </td>
                          </tr>
                          <tr className="bg-slate-50">
                            <th className="border border-slate-300 p-2 font-bold text-slate-700">
                              건축주 / 진행률
                            </th>
                            <td className="border border-slate-300 p-2 text-slate-800">
                              {selectedProject.client || "-"} · 완료 {selectedProgress.completed}/
                              {selectedProgress.total}건 ({selectedProgress.percent}%)
                            </td>
                          </tr>
                        </tbody>
                      </table>

                      <table className="w-full border-collapse border border-slate-300 text-left mt-3">
                        <thead className="bg-slate-100 font-bold text-slate-700">
                          <tr>
                            <th className="border border-slate-300 p-2 w-10 text-center">No</th>
                            <th className="border border-slate-300 p-2 w-16 text-center">공종</th>
                            <th className="border border-slate-300 p-2">지자체 보완 요구 지시사항</th>
                            <th className="border border-slate-300 p-2">조치 내용 및 첨부 도서명</th>
                            <th className="border border-slate-300 p-2 w-20 text-center">상태</th>
                          </tr>
                        </thead>
                        <tbody>
                          {selectedProject.checkItems.length === 0 ? (
                            <tr>
                              <td
                                colSpan={5}
                                className="border border-slate-300 p-6 text-center text-slate-400"
                              >
                                등록된 보완 요구사항이 없습니다.
                              </td>
                            </tr>
                          ) : (
                            selectedProject.checkItems.map((item, idx) => (
                              <tr key={item.id || idx}>
                                <td className="border border-slate-300 p-2 text-center font-bold">
                                  {idx + 1}
                                </td>
                                <td className="border border-slate-300 p-2 text-center font-semibold">
                                  {item.discipline}
                                </td>
                                <td className="border border-slate-300 p-2">{item.title}</td>
                                <td className="border border-slate-300 p-2 text-slate-700">
                                  {[
                                    item.actionNote || "",
                                    item.fileName
                                      ? `첨부: ${item.fileName}${item.version ? ` (${item.version})` : ""}`
                                      : "",
                                  ]
                                    .filter(Boolean)
                                    .join(" / ") || "조치 내용 미입력"}
                                </td>
                                <td
                                  className={`border border-slate-300 p-2 text-center font-bold ${
                                    item.status === "completed"
                                      ? "text-emerald-700"
                                      : item.status === "reviewing"
                                      ? "text-blue-700"
                                      : "text-amber-700"
                                  }`}
                                >
                                  {STATUS_LABELS[item.status]}
                                </td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {/* 새 프로젝트 / 프로젝트 수정 모달 */}
      {projectModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-xs"
          onClick={() => setProjectModalOpen(false)}
        >
          <div
            className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="font-bold text-slate-900 text-base">
                {projectForm.editingId ? "인허가 프로젝트 수정" : "새 인허가 프로젝트 등록"}
              </h3>
              <button
                type="button"
                onClick={() => setProjectModalOpen(false)}
                className="p-1 rounded-lg hover:bg-slate-100 text-slate-500 cursor-pointer"
                aria-label="닫기"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveProjectForm} className="p-5 space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  공사명 (대지위치) <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={projectForm.title}
                  onChange={(e) => setProjectForm((f) => ({ ...f, title: e.target.value }))}
                  placeholder="예: 강남구 논현동 근린생활시설 신축"
                  className="w-full p-2.5 rounded-xl border border-slate-300 font-semibold"
                  required
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">인허가 단계</label>
                  <select
                    value={projectForm.stage}
                    onChange={(e) =>
                      setProjectForm((f) => ({ ...f, stage: e.target.value as ProjectStageKey }))
                    }
                    className="w-full p-2.5 rounded-xl border border-slate-300 bg-white font-semibold"
                  >
                    <option value="permit">건축허가·심의</option>
                    <option value="construction">착공신고</option>
                    <option value="completion">사용승인(준공)</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">보완 마감일</label>
                  <input
                    type="date"
                    value={projectForm.dueDate}
                    onChange={(e) => setProjectForm((f) => ({ ...f, dueDate: e.target.value }))}
                    className="w-full p-2.5 rounded-xl border border-slate-300 font-semibold"
                    required
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">허가관청</label>
                  <input
                    type="text"
                    value={projectForm.department}
                    onChange={(e) => setProjectForm((f) => ({ ...f, department: e.target.value }))}
                    placeholder="예: 강남구청 건축과"
                    className="w-full p-2.5 rounded-xl border border-slate-300"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">공문번호</label>
                  <input
                    type="text"
                    value={projectForm.docNumber}
                    onChange={(e) => setProjectForm((f) => ({ ...f, docNumber: e.target.value }))}
                    placeholder="예: 강남-건축-2026-1234호"
                    className="w-full p-2.5 rounded-xl border border-slate-300"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">건축주</label>
                  <input
                    type="text"
                    value={projectForm.client}
                    onChange={(e) => setProjectForm((f) => ({ ...f, client: e.target.value }))}
                    placeholder="예: 홍길동 / (주)OO개발"
                    className="w-full p-2.5 rounded-xl border border-slate-300"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">설계사무소명</label>
                  <input
                    type="text"
                    value={projectForm.architectOffice}
                    onChange={(e) =>
                      setProjectForm((f) => ({ ...f, architectOffice: e.target.value }))
                    }
                    placeholder="예: (주)세움건축사사무소"
                    className="w-full p-2.5 rounded-xl border border-slate-300"
                  />
                </div>
              </div>

              {!projectForm.editingId && (
                <label className="flex items-center gap-2 p-3 rounded-xl bg-blue-50 border border-blue-200 text-blue-900 font-semibold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={projectForm.applyTemplate}
                    onChange={(e) =>
                      setProjectForm((f) => ({ ...f, applyTemplate: e.target.checked }))
                    }
                    className="accent-blue-600"
                  />
                  <span>선택한 단계의 세움터 표준 보완 체크리스트(3건) 자동 생성</span>
                </label>
              )}

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setProjectModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold cursor-pointer"
                >
                  취소
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#2563EB] hover:bg-blue-700 text-white font-bold cursor-pointer"
                >
                  {projectForm.editingId ? "수정 저장" : "프로젝트 등록"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 협력사용 원클릭 서류 제출 체험 모달 */}
      {selectedProject && (
        <PartnerSubmitModal
          isOpen={isSubmitModalOpen}
          onClose={() => setIsSubmitModalOpen(false)}
          project={selectedProject}
          onSubmissionComplete={handleSubmissionComplete}
        />
      )}
    </section>
  );
}
