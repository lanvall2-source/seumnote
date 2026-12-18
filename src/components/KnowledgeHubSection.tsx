import React, { useState, useEffect, useMemo } from "react";
import {
  BookOpen,
  CheckCircle2,
  HelpCircle,
  Copy,
  Check,
  FileSignature,
  ArrowRight,
} from "lucide-react";
import { SEUM_SEO_ARTICLES } from "@/data/seoArticles";
import { trackEvent, trackPageView } from "@/lib/ga4";

type SeumTemplateId = "extension" | "client_notice" | "response_summary" | "completion_check";

const SEUM_TEMPLATE_TABS: Array<{
  id: SeumTemplateId;
  label: string;
  badge: string;
}> = [
  { id: "extension", label: "보완기간 연장 신청 사유서", badge: "세움터 민원" },
  { id: "client_notice", label: "건축주 보완서류 요청 안내", badge: "카톡·문자" },
  { id: "response_summary", label: "보완 조치결과 회신 요약표", badge: "허가권자 회신" },
  { id: "completion_check", label: "사용승인(준공) 서류 체크리스트", badge: "건축법 22조" },
];

interface KnowledgeHubSectionProps {
  onOpenWaitlist?: () => void;
}

export const KnowledgeHubSection: React.FC<KnowledgeHubSectionProps> = ({
  onOpenWaitlist,
}) => {
  const [selectedArticleId, setSelectedArticleId] = useState<string>(() => {
    if (typeof window !== "undefined") {
      const m = window.location.pathname.match(/^\/guide\/([^/]+)/);
      if (m) {
        const found = SEUM_SEO_ARTICLES.find((a) => a.slug === m[1] || a.id === m[1]);
        if (found) return found.id;
      }
    }
    return SEUM_SEO_ARTICLES[0].id;
  });

  // 세움터 보완 실무 문구 1클릭 복사기 상태
  const [activeTemplateId, setActiveTemplateId] = useState<SeumTemplateId>("extension");
  const [projectNameInput, setProjectNameInput] = useState("강남구 역삼동 근린생활시설 신축공사");
  const [dueDateInput, setDueDateInput] = useState("2026-12-24");
  const [officeManagerInput, setOfficeManagerInput] = useState("한결건축사사무소 홍길동 소장");
  const [includeSeumAttribution, setIncludeSeumAttribution] = useState(false);
  const [templateCopied, setTemplateCopied] = useState(false);

  const generatedTemplateText = useMemo(() => {
    const project = projectNameInput.trim() || "[공사명/대지위치]";
    const due = dueDateInput.trim() || "[보완 마감일]";
    const manager = officeManagerInput.trim() || "[사무소/담당자명]";

    if (activeTemplateId === "extension") {
      return [
        `[건축 인허가 보완기간 연장 신청 사유서]`,
        ``,
        `1. 건 명: ${project}`,
        `2. 당초 보완기한: ${due}`,
        `3. 연장 요청 사유:`,
        `   - 허가관청 및 관계부서(소방·도로·구조 등) 보완요구 사항에 대한 설계 변경도면 수정 및 구조·설비 협력사 검토자료 취합에 추가 시일이 소요되고 있습니다.`,
        `   - 건축주 협의 및 변경 도서 최종 날인·서류 정합성 검증을 완료하여 반려 없는 1회 일괄 보완 제출을 진행하고자 보완기간 연장을 신청합니다.`,
        `4. 제출 예정자: ${manager}`,
        ``,
        `위 사유로 인하여 보완 제출 기한 연장을 요청드리오니 검토 후 승인하여 주시기 바랍니다.`,
      ].join("\n");
    }

    if (activeTemplateId === "client_notice") {
      const lines = [
        `[${project} 인허가 보완서류 확인 및 회신 요청]`,
        ``,
        `안녕하세요, 건축주님. 설계 진행 중인 ${manager}입니다.`,
        `허가관청으로부터 1차 보완요구 사항이 접수되어 안내드립니다.`,
        ``,
        `■ 보완 제출 마감일: ${due}까지 (관청 접수 기준)`,
        `■ 건축주 측 준비·확인 요청 서류:`,
        `  1) 변경사항 반영 인감 날인 / 위임 서류 확인`,
        `  2) 현장·대지 관련 추가 증빙 서류 회신`,
        ``,
        `원활한 기한 내 제출과 재보완 방지를 위해 ${due} 2일 전까지 서류 전달 부탁드립니다.`,
        `변경 도면 및 세부 보완 목록은 정리되는 대로 바로 다시 공유드리겠습니다.`,
      ];
      if (includeSeumAttribution) {
        lines.push(`※ 인허가 보완 추적·제출 관리: 세움노트 (https://seumnote.vercel.app/guide)`);
      }
      return lines.join("\n");
    }

    if (activeTemplateId === "completion_check") {
      const lines = [
        `[${project} 세움터 사용승인(준공) 사전 체크리스트]`,
        `• 목표 접수일: ${due} (건축법 제22조 7일 이내 검사 기준) | 담당: ${manager}`,
        ``,
        `[1. 5대 필수 준비 서류]`,
        `□ 사용승인신청서 & 감리완료보고서(공사감리자 날인·전자서명)`,
        `□ 공사완료도서 및 배치·평면·단면 현황도(경미한 설계변경 일괄신고 일치 확인)`,
        `□ 타법 준공필증(소방 완공/감리결과, 정보통신 사용전검사, 승강기, 오수·배수설비 등)`,
        `□ 품질·안전 및 폐기물 증빙(에너지절약 이행확인, 단열/내화 시험성적서, 올바로 인계서)`,
        `□ 현황측량 성과도(해당 시) 및 착공 후 변경 정산 내역`,
        ``,
        `[2. 업무대행(특검) 현장조사 빈출 보완 4항목]`,
        `□ 주차장 구획선 폭·카스토퍼·시선유도등 설치 상태`,
        `□ 조경 식재 수량·규격·지주대 및 관수 처리`,
        `□ 계단 난간 높이·살 간격 및 미끄럼방지(논슬립) 시공`,
        `□ 방화문 도어클로저·차연·인정라벨 훼손/누락 여부`,
      ];
      if (includeSeumAttribution) {
        lines.push(`※ 인허가·준공 실무 체크리스트: 세움노트 (https://seumnote.vercel.app/guide)`);
      }
      return lines.join("\n");
    }

    return [
      `[${project} 보완요구사항 조치결과 회신 요약]`,
      `• 제출기한: ${due} | 작성: ${manager}`,
      ``,
      `1) [배치/법규 보완] 대지안의 공지·주차구획 치수 재검토 및 배치도 수정 반영 완료`,
      `2) [피난/방화 보완] 계단실·방화구획 도면 및 마감재료 표기 보완 (관련 도서 첨부)`,
      `3) [관계부서/기타] 설비·구조 확인서류 최신본 스캔 및 세움터 일괄 업로드 완료`,
      ``,
      `상기 보완요구 항목 전체에 대해 도서 반영 및 증빙 첨부를 완료하여 회신드립니다.`,
    ].join("\n");
  }, [activeTemplateId, projectNameInput, dueDateInput, officeManagerInput, includeSeumAttribution]);

  const handleCopyTemplate = async () => {
    try {
      await navigator.clipboard.writeText(generatedTemplateText);
    } catch {
      const textarea = document.createElement("textarea");
      textarea.value = generatedTemplateText;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
    }
    trackEvent("copy_seumter_template", { template_id: activeTemplateId });
    setTemplateCopied(true);
    setTimeout(() => setTemplateCopied(false), 2500);
  };

  const currentArticle =
    SEUM_SEO_ARTICLES.find((a) => a.id === selectedArticleId) || SEUM_SEO_ARTICLES[0];

  useEffect(() => {
    const syncFromPath = () => {
      const m = window.location.pathname.match(/^\/guide\/([^/]+)/);
      if (m) {
        const found = SEUM_SEO_ARTICLES.find((a) => a.slug === m[1] || a.id === m[1]);
        if (found) setSelectedArticleId(found.id);
      }
      trackPageView(window.location.pathname || "/");
    };
    window.addEventListener("popstate", syncFromPath);
    return () => window.removeEventListener("popstate", syncFromPath);
  }, []);

  const handleSelectArticle = (articleId: string) => {
    setSelectedArticleId(articleId);
    const art = SEUM_SEO_ARTICLES.find((a) => a.id === articleId);
    if (art && typeof window !== "undefined") {
      const nextUrl = `/guide/${art.slug}`;
      if (window.location.pathname !== nextUrl) {
        window.history.pushState(null, "", nextUrl);
      }
      document.title = `${art.title} | 세움노트 (SeumNote)`;
      const metaDesc = document.querySelector('meta[name="description"]');
      if (metaDesc) metaDesc.setAttribute("content", art.summary);
      const canon = document.querySelector('link[rel="canonical"]');
      if (canon) canon.setAttribute("href", `https://seumnote.vercel.app${nextUrl}`);
      trackPageView(nextUrl);
      trackEvent("guide_article_select", { slug: art.slug });
    }
  };

  // Emit JSON-LD structured data for ALL articles (maximizes search engine indexation)
  const jsonLdCatalog = {
    "@context": "https://schema.org",
    "@graph": SEUM_SEO_ARTICLES.map((art) => ({
      "@type": "Article",
      "@id": `https://seumnote.vercel.app/guide/${art.slug}`,
      headline: art.title,
      description: art.summary,
      datePublished: art.date,
      keywords: art.tags.join(", "),
      mainEntityOfPage: `https://seumnote.vercel.app/guide/${art.slug}`,
      author: {
        "@type": "Organization",
        name: art.author,
      },
      publisher: {
        "@type": "Organization",
        name: "세움노트 (트리니티)",
        url: "https://seumnote.vercel.app/",
      },
    })),
  };

  return (
    <section id="knowledge-hub" className="py-20 bg-slate-50 border-t border-slate-200">
      {/* 검색엔진 크롤러용 전체 아티클 JSON-LD Schema */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLdCatalog) }}
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        {/* 섹션 헤더 */}
        <div className="text-center max-w-3xl mx-auto space-y-3">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-100 text-blue-800 text-xs font-bold">
            <BookOpen className="size-3.5" />
            <span>건축 인허가 &amp; 전기직무고시 SEO 지식 아카이브</span>
          </div>
          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black text-slate-900 tracking-tight">
            건축사 &amp; 전기안전관리자를 위한 실무 매거진
          </h2>
          <p className="text-slate-600 text-sm sm:text-base leading-relaxed">
            세움터 보완 통보 유형별 대응 전략, 용도변경·가설건축물 신고 및 준공 체크리스트를 정기 제공합니다.
          </p>
        </div>

        {/* 세움터 보완 실무 문구 1클릭 복사기 (무료 실무 도구) */}
        <div className="bg-white rounded-3xl p-5 sm:p-8 border border-blue-200/80 shadow-sm space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-blue-50 text-[#2563EB] text-[11px] font-bold border border-blue-200">
                <FileSignature className="size-3.5" />
                <span>무료 실무 도구 · 로그인 불필요</span>
              </span>
              <h3 className="text-lg sm:text-xl font-black text-slate-900 mt-1.5">
                세움터 보완 실무 문구 1클릭 생성·복사기
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                현장명과 마감일만 입력하면 관청 연장 신청 사유서와 건축주 안내 문구를 바로 복사해 쓸 수 있습니다.
              </p>
            </div>
            {onOpenWaitlist && (
              <button
                type="button"
                onClick={() => {
                  trackEvent("guide_template_waitlist_cta", { template_id: activeTemplateId });
                  onOpenWaitlist();
                }}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#2563EB] hover:bg-blue-700 text-white font-bold text-xs shadow-subtle transition-all cursor-pointer shrink-0"
              >
                <span>보완 체크리스트 14일 무료 세팅 신청</span>
                <ArrowRight className="size-3.5" />
              </button>
            )}
          </div>

          {/* 템플릿 유형 탭 */}
          <div className="flex flex-wrap gap-2">
            {SEUM_TEMPLATE_TABS.map((tab) => {
              const active = tab.id === activeTemplateId;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setActiveTemplateId(tab.id);
                    setTemplateCopied(false);
                  }}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                    active
                      ? "bg-[#2563EB] text-white border-[#2563EB] shadow-xs"
                      : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`text-[10px] px-1.5 py-0.5 rounded font-semibold ${
                      active ? "bg-white/20 text-white" : "bg-white text-slate-500 border border-slate-200"
                    }`}
                  >
                    {tab.badge}
                  </span>
                </button>
              );
            })}
          </div>

          {/* 3종 입력 필드 */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="block">
              <span className="block text-[11px] font-bold text-slate-700 mb-1">공사명 / 대지위치</span>
              <input
                type="text"
                value={projectNameInput}
                onChange={(e) => setProjectNameInput(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:border-[#2563EB] focus:ring-2 focus:ring-blue-100 text-xs sm:text-sm outline-hidden bg-white"
              />
            </label>
            <label className="block">
              <span className="block text-[11px] font-bold text-slate-700 mb-1">보완 마감일</span>
              <input
                type="text"
                value={dueDateInput}
                onChange={(e) => setDueDateInput(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:border-[#2563EB] focus:ring-2 focus:ring-blue-100 text-xs sm:text-sm outline-hidden bg-white"
              />
            </label>
            <label className="block">
              <span className="block text-[11px] font-bold text-slate-700 mb-1">사무소 / 담당자명</span>
              <input
                type="text"
                value={officeManagerInput}
                onChange={(e) => setOfficeManagerInput(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:border-[#2563EB] focus:ring-2 focus:ring-blue-100 text-xs sm:text-sm outline-hidden bg-white"
              />
            </label>
          </div>

          {/* 실시간 미리보기 + 복사 버튼 */}
          <div className="bg-slate-50 rounded-2xl border border-slate-200 p-4 space-y-3">
            <pre className="text-xs sm:text-sm text-slate-800 whitespace-pre-wrap font-sans leading-relaxed">
              {generatedTemplateText}
            </pre>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-slate-200">
              {activeTemplateId === "client_notice" ? (
                <label className="inline-flex items-center gap-2 text-xs text-slate-600 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={includeSeumAttribution}
                    onChange={(e) => setIncludeSeumAttribution(e.target.checked)}
                    className="rounded border-slate-300 text-[#2563EB] cursor-pointer"
                  />
                  <span>하단에 세움노트 안내 1줄 포함</span>
                </label>
              ) : (
                <span className="text-[11px] text-slate-500">
                  ※ 허가관청 제출·회신용 문구에는 외부 홍보 문구가 포함되지 않습니다.
                </span>
              )}

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopyTemplate}
                  className={`inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    templateCopied
                      ? "bg-emerald-600 text-white"
                      : "bg-slate-900 hover:bg-slate-800 text-white"
                  }`}
                >
                  {templateCopied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
                  <span>{templateCopied ? "문구 복사 완료!" : "문구 복사하기"}</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* 아티클 선택 카드 그리드 */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {SEUM_SEO_ARTICLES.map((art) => {
            const isSelected = art.id === selectedArticleId;
            return (
              <button
                key={art.id}
                type="button"
                onClick={() => handleSelectArticle(art.id)}
                className={`p-5 rounded-2xl text-left transition-all border cursor-pointer flex flex-col justify-between ${
                  isSelected
                    ? "bg-white border-blue-600 shadow-md ring-2 ring-blue-600/10"
                    : "bg-white/80 border-slate-200 text-slate-600 hover:bg-white hover:text-slate-900"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-1 mb-2.5">
                    <span className="text-[10px] px-2 py-0.5 rounded font-extrabold bg-blue-50 text-blue-700">
                      {art.category}
                    </span>
                    <span className="text-[10px] text-slate-400">{art.readTime}</span>
                  </div>
                  <h3 className="text-sm font-bold line-clamp-2 leading-snug text-slate-900">
                    {art.title}
                  </h3>
                </div>
                <div className="mt-4 flex items-center justify-between text-[11px] text-slate-400 border-t border-slate-100 pt-3">
                  <span>{art.date}</span>
                  <span>{art.author}</span>
                </div>
              </button>
            );
          })}
        </div>

        {/* 선택된 아티클 상세 본문 뷰 */}
        <article className="bg-white rounded-3xl p-6 sm:p-10 border border-slate-200 shadow-sm space-y-6">
          <div>
            <div className="flex items-center gap-2 mb-2 text-xs">
              <span className="font-bold text-blue-600">{currentArticle.category}</span>
              <span className="text-slate-300">·</span>
              <span className="text-slate-500">{currentArticle.date}</span>
              <span className="text-slate-300">·</span>
              <span className="text-slate-500">작성: {currentArticle.author}</span>
            </div>
            <h3 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight leading-snug">
              {currentArticle.title}
            </h3>
            <p className="mt-3 text-xs sm:text-sm text-slate-600 leading-relaxed bg-slate-50 p-4 rounded-xl border border-slate-100">
              {currentArticle.summary}
            </p>
          </div>

          {/* 태그 */}
          <div className="flex flex-wrap gap-1.5">
            {currentArticle.tags.map((t) => (
              <span key={t} className="text-[11px] px-2 py-0.5 rounded bg-slate-100 text-slate-600 font-medium">
                #{t}
              </span>
            ))}
          </div>

          {/* 본문 문단 */}
          <div className="space-y-4 pt-2">
            {currentArticle.content.map((sec, idx) => (
              <div key={idx} className="space-y-1.5 border-b border-slate-100 pb-5 last:border-0">
                <h4 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <CheckCircle2 className="size-4 text-blue-600 shrink-0" />
                  <span>{sec.heading}</span>
                </h4>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed whitespace-pre-line pl-6">
                  {sec.body}
                </p>
              </div>
            ))}
          </div>

          {/* FAQ 문답 */}
          {currentArticle.faqs.length > 0 && (
            <div className="bg-slate-50 rounded-2xl p-5 border border-slate-200/80 space-y-3">
              <h4 className="text-xs sm:text-sm font-bold text-slate-900 flex items-center gap-1.5">
                <HelpCircle className="size-4 text-blue-600" />
                <span>실무 핵심 FAQ &amp; 질의응답</span>
              </h4>
              <div className="space-y-2">
                {currentArticle.faqs.map((faq, idx) => (
                  <div key={idx} className="bg-white p-3.5 rounded-xl border border-slate-200 text-xs space-y-1">
                    <div className="font-bold text-slate-800 flex items-start gap-1.5">
                      <span className="text-blue-600 font-black">Q.</span>
                      <span>{faq.q}</span>
                    </div>
                    <p className="text-slate-600 pl-4 leading-relaxed">{faq.a}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* CTA 박스 */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-gradient-to-r from-blue-900 via-indigo-900 to-slate-900 p-6 rounded-2xl text-white">
            <div>
              <h4 className="font-bold text-base">세움터 보완 통보 80% 줄이는 지능형 인허가 검토</h4>
              <p className="text-xs text-blue-200 mt-0.5">건축사사무소 및 전기안전관리자를 위한 올인원 법정 실무 포털</p>
            </div>
            {onOpenWaitlist && (
              <button
                type="button"
                onClick={onOpenWaitlist}
                className="px-5 py-2.5 rounded-xl bg-blue-500 hover:bg-blue-400 text-white font-bold text-xs transition shrink-0 cursor-pointer shadow-sm"
              >
                14일 무료 체험 신청하기 →
              </button>
            )}
          </div>
        </article>

        {/* 검색봇용 비선택 아티클 전체 본문 시맨틱 노출 */}
        <div className="sr-only" aria-hidden="true">
          {SEUM_SEO_ARTICLES.filter((a) => a.id !== currentArticle.id).map((art) => (
            <article key={art.id}>
              <h3>{art.title}</h3>
              <p>{art.summary}</p>
              {art.content.map((sec, idx) => (
                <section key={idx}>
                  <h4>{sec.heading}</h4>
                  <p>{sec.body}</p>
                </section>
              ))}
              {art.faqs.map((faq, idx) => (
                <div key={idx}>
                  <strong>{faq.q}</strong>
                  <p>{faq.a}</p>
                </div>
              ))}
            </article>
          ))}
        </div>
      </div>
    </section>
  );
};
