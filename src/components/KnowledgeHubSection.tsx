import React, { useState, useEffect } from "react";
import {
  BookOpen,
  CheckCircle2,
  HelpCircle,
} from "lucide-react";
import { SEUM_SEO_ARTICLES } from "@/data/seoArticles";
import { trackEvent, trackPageView } from "@/lib/ga4";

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
