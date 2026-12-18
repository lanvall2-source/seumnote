import React, { Suspense, lazy, useState, useEffect } from "react";
import { Navbar } from "@/components/Navbar";
import { Hero } from "@/components/Hero";
import { RoiMetricsSection } from "@/components/RoiMetricsSection";
import { ProblemSection } from "@/components/ProblemSection";
import { FeaturesSection } from "@/components/FeaturesSection";
import { HowItWorks } from "@/components/HowItWorks";
import { ProductDemo } from "@/components/ProductDemo";
import { PricingSection } from "@/components/PricingSection";
import { FaqSection } from "@/components/FaqSection";
import { Footer } from "@/components/Footer";
import { FirstTimeSeumBanner } from "@/components/FirstTimeSeumBanner";
import { KnowledgeHubSection } from "@/components/KnowledgeHubSection";
import { trackEvent } from "@/lib/ga4";

const WaitlistModal = lazy(() =>
  import("@/components/WaitlistModal").then((m) => ({ default: m.WaitlistModal }))
);
const AdminWaitlistDrawer = lazy(() =>
  import("@/components/AdminWaitlistDrawer").then((m) => ({ default: m.AdminWaitlistDrawer }))
);
const SeumGuideAndFaqModal = lazy(() =>
  import("@/components/SeumGuideAndFaqModal").then((m) => ({ default: m.SeumGuideAndFaqModal }))
);
const SnsShareModal = lazy(() =>
  import("@/components/SnsShareModal").then((m) => ({ default: m.SnsShareModal }))
);
const PaymentCheckoutModal = lazy(() =>
  import("@/components/PaymentCheckoutModal").then((m) => ({ default: m.PaymentCheckoutModal }))
);
const ContactInquiryModal = lazy(() =>
  import("@/components/ContactInquiryModal").then((m) => ({ default: m.ContactInquiryModal }))
);

export function App() {
  const [waitlistOpen, setWaitlistOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [adminOpen, setAdminOpen] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [contactOpen, setContactOpen] = useState(false);

  // URL 경로(/features, /workflow, /pricing, /faq, /guide, /guide/:slug) 자동 스크롤 & SEO 메타 연동
  useEffect(() => {
    const path = window.location.pathname;
    const sectionMap: Record<string, { id: string; title: string }> = {
      "/features": { id: "features", title: "주요 기능 | 세움노트 (SeumNote)" },
      "/workflow": { id: "workflow", title: "업무 프로세스 | 세움노트 (SeumNote)" },
      "/pricing": { id: "pricing", title: "요금제 안내 | 세움노트 (SeumNote)" },
      "/faq": { id: "faq", title: "자주 묻는 질문 | 세움노트 (SeumNote)" },
      "/guide": { id: "knowledge-hub", title: "건축 인허가·세움터 실무 매거진 | 세움노트 (SeumNote)" },
    };

    if (path.startsWith("/guide")) {
      const el = document.getElementById("knowledge-hub");
      if (el) setTimeout(() => el.scrollIntoView({ behavior: "smooth" }), 100);
      if (path === "/guide") {
        document.title = sectionMap["/guide"].title;
      }
    } else if (sectionMap[path]) {
      document.title = sectionMap[path].title;
      const el = document.getElementById(sectionMap[path].id);
      if (el) setTimeout(() => el.scrollIntoView({ behavior: "smooth" }), 100);
    }
  }, []);

  const handleOpenWaitlist = () => {
    trackEvent("open_waitlist");
    setWaitlistOpen(true);
  };
  const handleCloseWaitlist = () => setWaitlistOpen(false);

  const handleOpenCheckout = () => {
    trackEvent("open_checkout");
    setCheckoutOpen(true);
  };
  const handleCloseCheckout = () => setCheckoutOpen(false);

  const handleOpenAdmin = () => setAdminOpen(true);
  const handleCloseAdmin = () => setAdminOpen(false);

  const handleOpenGuide = () => setGuideOpen(true);
  const handleCloseGuide = () => setGuideOpen(false);

  const handleOpenShare = () => setShareOpen(true);
  const handleCloseShare = () => setShareOpen(false);

  const handleOpenContact = () => {
    trackEvent("contact_modal_open");
    setContactOpen(true);
  };
  const handleCloseContact = () => setContactOpen(false);

  const handleScrollToDemo = () => {
    const demoElement = document.getElementById("demo");
    if (demoElement) {
      demoElement.scrollIntoView({ behavior: "smooth" });
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] flex flex-col font-sans selection:bg-blue-100 selection:text-blue-900">
      {/* 네비게이션 헤더 */}
      <Navbar
        onOpenWaitlist={handleOpenWaitlist}
        onOpenAdmin={handleOpenAdmin}
        onOpenGuideModal={handleOpenGuide}
        onOpenShareModal={handleOpenShare}
        onOpenContact={handleOpenContact}
      />

      {/* 메인 랜딩 콘텐츠 */}
      <main className="flex-1">
        {/* 상단 첫 방문자 3단계 퀵 스타트 배너 & 워크플로우 아키텍처 다이어그램 */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-5">
          <FirstTimeSeumBanner
            onOpenGuideModal={handleOpenGuide}
            onOpenShareModal={handleOpenShare}
            onOpenWaitlist={handleOpenWaitlist}
          />
        </div>

        <Hero
          onOpenWaitlist={handleOpenWaitlist}
          onScrollToDemo={handleScrollToDemo}
          onOpenGuideModal={handleOpenGuide}
          onOpenShareModal={handleOpenShare}
        />
        <RoiMetricsSection onOpenWaitlist={handleOpenWaitlist} />
        <ProblemSection />
        <FeaturesSection />
        <HowItWorks onOpenWaitlist={handleOpenWaitlist} />
        <ProductDemo />
        <PricingSection onOpenWaitlist={handleOpenWaitlist} onOpenCheckout={handleOpenCheckout} />
        <FaqSection />
        <KnowledgeHubSection onOpenWaitlist={handleOpenWaitlist} />
      </main>

      {/* 푸터 */}
      <Footer
        onOpenWaitlist={handleOpenWaitlist}
        onOpenGuideModal={handleOpenGuide}
        onOpenShareModal={handleOpenShare}
        onOpenContact={handleOpenContact}
      />

      {/* 14일 무료 체험 신청 모달 */}
      {waitlistOpen && (
        <Suspense fallback={null}>
          <WaitlistModal
            isOpen={waitlistOpen}
            onClose={handleCloseWaitlist}
          />
        </Suspense>
      )}

      {/* B2B 세금계산서 청구 & 결제 모달 */}
      {checkoutOpen && (
        <Suspense fallback={null}>
          <PaymentCheckoutModal
            isOpen={checkoutOpen}
            onClose={handleCloseCheckout}
          />
        </Suspense>
      )}

      {/* 관리자 신청자 목록 확인 드로어 */}
      {adminOpen && (
        <Suspense fallback={null}>
          <AdminWaitlistDrawer
            isOpen={adminOpen}
            onClose={handleCloseAdmin}
          />
        </Suspense>
      )}

      {/* 첫 방문자 가이드 & 인허가 실무 FAQ & 서류 규격 모달 */}
      {guideOpen && (
        <Suspense fallback={null}>
          <SeumGuideAndFaqModal
            isOpen={guideOpen}
            onClose={handleCloseGuide}
            onOpenWaitlist={handleOpenWaitlist}
            onOpenShareModal={handleOpenShare}
          />
        </Suspense>
      )}

      {/* SNS 및 페이지 링크 공유 모달 */}
      {shareOpen && (
        <Suspense fallback={null}>
          <SnsShareModal
            isOpen={shareOpen}
            onClose={handleCloseShare}
          />
        </Suspense>
      )}

      {/* 문의하기 모달 */}
      {contactOpen && (
        <Suspense fallback={null}>
          <ContactInquiryModal
            isOpen={contactOpen}
            onClose={handleCloseContact}
          />
        </Suspense>
      )}
    </div>
  );
}

export default App;
