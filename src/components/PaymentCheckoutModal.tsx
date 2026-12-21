import React, { useState, useEffect } from "react";
import {
  X,
  CreditCard,
  Building2,
  Receipt,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  ShieldCheck,
  Printer,
  Copy,
  Check,
  Sparkles,
} from "lucide-react";
import { openSeumNoteQuotePrintWindow } from "../lib/quotePrint";

interface PaymentCheckoutModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: (paymentType: "card" | "tax_invoice", details: any) => void;
}

export const PaymentCheckoutModal: React.FC<PaymentCheckoutModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
}) => {
  const [paymentMethodTab, setPaymentMethodTab] = useState<"card" | "tax_invoice">("tax_invoice");
  const [billingCycle, setBillingCycle] = useState<"monthly" | "yearly">("yearly");

  // Inputs start completely blank by default (no dummy examples)
  const [companyName, setCompanyName] = useState("");
  const [bizNumber, setBizNumber] = useState("");
  const [ceoName, setCeoName] = useState("");
  const [taxEmail, setTaxEmail] = useState("");

  const [formErrors, setFormErrors] = useState<{
    companyName?: string;
    bizNumber?: string;
    ceoName?: string;
    taxEmail?: string;
  }>({});

  const [isProcessing, setIsProcessing] = useState(false);
  const [isCompleted, setIsCompleted] = useState(false);
  const [completedDetails, setCompletedDetails] = useState<any>(null);
  const [isCopiedAccount, setIsCopiedAccount] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setIsCompleted(false);
      setIsProcessing(false);
      setFormErrors({});
      setCompanyName("");
      setBizNumber("");
      setCeoName("");
      setTaxEmail("");
    }
  }, [isOpen]);

  // Price calculations
  const unitPrice = billingCycle === "yearly" ? 16500 : 19900;
  const supplyAmount = billingCycle === "yearly" ? 198000 : 19900;
  const vatAmount = Math.round(supplyAmount * 0.1);
  const totalAmount = supplyAmount + vatAmount;

  // Due date (7 days from today)
  const dueDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  const dueDateStr = `${dueDate.getFullYear()}년 ${dueDate.getMonth() + 1}월 ${dueDate.getDate()}일`;

  const handleBizNumberChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value.replace(/[^0-9]/g, "").slice(0, 10);
    let formatted = raw;
    if (raw.length > 5) {
      formatted = `${raw.slice(0, 3)}-${raw.slice(3, 5)}-${raw.slice(5)}`;
    } else if (raw.length > 3) {
      formatted = `${raw.slice(0, 3)}-${raw.slice(3)}`;
    }
    setBizNumber(formatted);
    if (formErrors.bizNumber) {
      setFormErrors((prev) => ({ ...prev, bizNumber: undefined }));
    }
  };

  const validateForm = () => {
    const errors: {
      companyName?: string;
      bizNumber?: string;
      ceoName?: string;
      taxEmail?: string;
    } = {};

    if (!companyName.trim()) {
      errors.companyName = "상호(사무소명)을 입력해주세요.";
    }

    const cleanBiz = bizNumber.replace(/[^0-9]/g, "");
    if (!bizNumber.trim()) {
      errors.bizNumber = "사업자등록번호를 입력해주세요.";
    } else if (cleanBiz.length !== 10) {
      errors.bizNumber = "사업자등록번호 10자리를 정확히 입력해주세요.";
    }

    if (!ceoName.trim()) {
      errors.ceoName = "대표 건축사 성명을 입력해주세요.";
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!taxEmail.trim()) {
      errors.taxEmail = "세금계산서 수신 이메일을 입력해주세요.";
    } else if (!emailRegex.test(taxEmail.trim())) {
      errors.taxEmail = "올바른 이메일 형식(예: tax@company.com)을 입력해주세요.";
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleTaxInvoiceSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) {
      return;
    }
    setIsProcessing(true);

    setTimeout(async () => {
      setIsProcessing(false);
      const details = {
        paymentType: "tax_invoice",
        invoiceNo: `SEUM-${Date.now().toString().slice(-8)}`,
        companyName: companyName.trim(),
        bizNumber: bizNumber.trim(),
        ceoName: ceoName.trim(),
        taxEmail: taxEmail.trim(),
        plan: "세움노트 Pro 플랜",
        billingCycle,
        amount: totalAmount,
        supplyAmount,
        vatAmount,
        dueDate: dueDateStr,
        account: "카카오뱅크 3333-17-1196633 김성우(트리니티)",
        appliedAt: new Date().toISOString(),
      };
      try {
        await fetch("/api/grist-crm", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "record_lead",
            source: "tax_invoice",
            id: details.invoiceNo,
            companyName: details.companyName,
            managerName: details.ceoName,
            email: details.taxEmail,
            bizNumber: details.bizNumber,
            plan: `${details.plan} (${billingCycle})`,
            amount: details.amount,
            status: "세금계산서발행대기",
            createdAt: details.appliedAt,
          }),
        });
      } catch {
        // non-blocking CRM log
      }
      setCompletedDetails(details);
      setIsCompleted(true);
      if (onSuccess) onSuccess("tax_invoice", details);
    }, 600);
  };

  const handleCardPayment = () => {
    setIsProcessing(true);
    setTimeout(() => {
      setIsProcessing(false);
      const details = {
        paymentType: "card",
        impUid: `SEUM-PAY-${Date.now()}`,
        plan: "세움노트 Pro 플랜",
        amount: totalAmount,
        paidAt: new Date().toISOString(),
      };
      setCompletedDetails(details);
      setIsCompleted(true);
      if (onSuccess) onSuccess("card", details);
    }, 800);
  };

  const handleCopyAccount = () => {
    navigator.clipboard.writeText("3333-17-1196633");
    setIsCopiedAccount(true);
    setTimeout(() => setIsCopiedAccount(false), 2000);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs overflow-y-auto">
      <div className="relative w-full max-w-xl rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 bg-[#0F172A] px-6 py-4 text-white">
          <div className="flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-lg bg-blue-600 text-white shadow">
              <Receipt className="size-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold">세움노트 Pro 플랜 결제 &amp; 청구</h3>
                <span className="rounded bg-blue-500/20 px-2 py-0.5 text-xs font-bold text-blue-300">
                  기업 전용
                </span>
              </div>
              <p className="text-xs text-slate-300">
                건축사사무소 인허가 보완 서류 관리 B2B SaaS
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-300 hover:bg-slate-700 hover:text-white transition cursor-pointer"
          >
            <X className="size-5" />
          </button>
        </div>

        {/* Modal Body */}
        {!isCompleted ? (
          <div className="p-6 space-y-5">
            {/* Cycle Selection & Pricing Card */}
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-bold text-slate-700">청구 주기 선택</span>
                <div className="inline-flex rounded-lg bg-slate-200/80 p-0.5 text-xs">
                  <button
                    type="button"
                    onClick={() => setBillingCycle("yearly")}
                    className={`px-3 py-1 rounded-md font-bold transition cursor-pointer ${
                      billingCycle === "yearly" ? "bg-white text-blue-600 shadow-xs" : "text-slate-600"
                    }`}
                  >
                    연간 결제 (17% 할인)
                  </button>
                  <button
                    type="button"
                    onClick={() => setBillingCycle("monthly")}
                    className={`px-3 py-1 rounded-md font-bold transition cursor-pointer ${
                      billingCycle === "monthly" ? "bg-white text-blue-600 shadow-xs" : "text-slate-600"
                    }`}
                  >
                    월간 결제
                  </button>
                </div>
              </div>

              <div className="flex items-baseline justify-between pt-2 border-t border-slate-200">
                <div>
                  <div className="font-bold text-slate-900 text-sm">세움노트 Pro 플랜</div>
                  <div className="text-[11px] text-slate-500">
                    공급가액 ₩{supplyAmount.toLocaleString()}원 + 부가세(10%) ₩{vatAmount.toLocaleString()}원
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-xl font-black text-slate-900 font-mono">
                    ₩{totalAmount.toLocaleString()}
                    <span className="text-xs font-bold text-slate-500 ml-0.5">원</span>
                  </div>
                  <span className="text-[10px] text-emerald-600 font-semibold">
                    {billingCycle === "yearly" ? "연 1회 일괄 청구 (월 16,500원 꼴)" : "월간 정기 청구"}
                  </span>
                </div>
              </div>
            </div>

            {/* Payment Method Tabs */}
            <div className="grid grid-cols-2 gap-2 border-b border-slate-200 pb-2">
              <button
                type="button"
                onClick={() => setPaymentMethodTab("tax_invoice")}
                className={`flex items-center justify-center gap-1.5 py-2.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                  paymentMethodTab === "tax_invoice"
                    ? "bg-emerald-600 text-white shadow-xs"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                <Building2 className="size-4" />
                <span>B2B 세금계산서 청구 (수수료 0원)</span>
              </button>
              <button
                type="button"
                onClick={() => setPaymentMethodTab("card")}
                className={`flex items-center justify-center gap-1.5 py-2.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                  paymentMethodTab === "card"
                    ? "bg-blue-600 text-white shadow-xs"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                <CreditCard className="size-4" />
                <span>신용/법인카드 온라인 결제</span>
              </button>
            </div>

            {/* TAB 1: B2B Tax Invoice Form */}
            {paymentMethodTab === "tax_invoice" && (
              <form onSubmit={handleTaxInvoiceSubmit} noValidate className="space-y-4">
                <div className="rounded-lg bg-emerald-50 p-3 border border-emerald-200 text-xs text-emerald-900 space-y-1">
                  <div className="flex items-center gap-1.5 font-bold text-emerald-950">
                    <ShieldCheck className="size-4 text-emerald-600" />
                    <span>건축사사무소를 위한 0원 수수료 B2B 표준 결제</span>
                  </div>
                  <p className="text-[11px]">
                    신청 접수 즉시 <strong>7일간의 선지급 유예로 Pro 플랜이 활성화</strong>되며, 입금 확인 후 국세청 홈택스 전자세금계산서가 발행됩니다.
                  </p>
                </div>

                {/* Form Inputs */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      상호(사무소명) <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={companyName}
                      placeholder="(주)회사명 또는 건축사사무소명"
                      onChange={(e) => {
                        setCompanyName(e.target.value);
                        if (formErrors.companyName) {
                          setFormErrors((prev) => ({ ...prev, companyName: undefined }));
                        }
                      }}
                      className={`w-full rounded-md border p-2 text-xs transition focus:outline-hidden ${
                        formErrors.companyName
                          ? "border-rose-400 bg-rose-50/20 focus:border-rose-500"
                          : "border-slate-300 focus:border-blue-500"
                      }`}
                    />
                    {formErrors.companyName && (
                      <p className="mt-1 text-[11px] text-rose-500 font-medium flex items-center gap-1">
                        <AlertCircle className="size-3 shrink-0" />
                        <span>{formErrors.companyName}</span>
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      사업자등록번호 <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={bizNumber}
                      placeholder="000-00-00000 (숫자 10자리)"
                      maxLength={12}
                      onChange={handleBizNumberChange}
                      className={`w-full rounded-md border p-2 text-xs font-mono transition focus:outline-hidden ${
                        formErrors.bizNumber
                          ? "border-rose-400 bg-rose-50/20 focus:border-rose-500"
                          : "border-slate-300 focus:border-blue-500"
                      }`}
                    />
                    {formErrors.bizNumber && (
                      <p className="mt-1 text-[11px] text-rose-500 font-medium flex items-center gap-1">
                        <AlertCircle className="size-3 shrink-0" />
                        <span>{formErrors.bizNumber}</span>
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      대표 건축사 성명 <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={ceoName}
                      placeholder="대표자 성명 입력"
                      onChange={(e) => {
                        setCeoName(e.target.value);
                        if (formErrors.ceoName) {
                          setFormErrors((prev) => ({ ...prev, ceoName: undefined }));
                        }
                      }}
                      className={`w-full rounded-md border p-2 text-xs transition focus:outline-hidden ${
                        formErrors.ceoName
                          ? "border-rose-400 bg-rose-50/20 focus:border-rose-500"
                          : "border-slate-300 focus:border-blue-500"
                      }`}
                    />
                    {formErrors.ceoName && (
                      <p className="mt-1 text-[11px] text-rose-500 font-medium flex items-center gap-1">
                        <AlertCircle className="size-3 shrink-0" />
                        <span>{formErrors.ceoName}</span>
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      세금계산서 수신 이메일 <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="email"
                      value={taxEmail}
                      placeholder="tax@architect.com"
                      onChange={(e) => {
                        setTaxEmail(e.target.value);
                        if (formErrors.taxEmail) {
                          setFormErrors((prev) => ({ ...prev, taxEmail: undefined }));
                        }
                      }}
                      className={`w-full rounded-md border p-2 text-xs font-mono transition focus:outline-hidden ${
                        formErrors.taxEmail
                          ? "border-rose-400 bg-rose-50/20 focus:border-rose-500"
                          : "border-slate-300 focus:border-blue-500"
                      }`}
                    />
                    {formErrors.taxEmail && (
                      <p className="mt-1 text-[11px] text-rose-500 font-medium flex items-center gap-1">
                        <AlertCircle className="size-3 shrink-0" />
                        <span>{formErrors.taxEmail}</span>
                      </p>
                    )}
                  </div>
                </div>

                {/* Service Provider Info */}
                <div className="rounded-xl border border-blue-100 bg-blue-50/50 p-3 space-y-1.5 text-xs">
                  <div className="font-bold text-slate-800 flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-blue-950 font-bold">
                      <Building2 className="size-3.5 text-blue-600" />
                      서비스 공급자(발행처) 정보
                    </span>
                    <span className="text-[10px] font-semibold text-blue-700 bg-blue-100/70 border border-blue-200 rounded px-1.5 py-0.5">
                      사업자등록 확인완료
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-x-4 gap-y-0.5 text-[11px] text-slate-600">
                    <div>상호: <strong className="text-slate-800">트리니티</strong></div>
                    <div>사업자등록번호: <strong className="text-slate-800 font-mono">412-11-52425</strong></div>
                    <div>대표자: <strong className="text-slate-800">김성우</strong></div>
                    <div>업태/종목: <span className="text-slate-800">도매 및 소매업 / 전자상거래</span></div>
                    <div className="col-span-2">사업장: <span className="text-slate-800">서울특별시 광진구 용마산로32길 23, 301호</span></div>
                  </div>
                </div>

                {/* Bank Account */}
                <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-3 space-y-2 text-xs">
                  <div className="font-bold text-slate-800 flex items-center justify-between">
                    <span className="text-amber-950 font-bold">전용 사업자 입금 계좌</span>
                    <span className="text-slate-500 font-normal text-[11px]">입금기한: {dueDateStr}까지</span>
                  </div>
                  <div className="flex items-center justify-between bg-white p-2.5 rounded-lg border border-slate-200 shadow-2xs">
                    <div className="flex items-center gap-2">
                      <span className="rounded bg-yellow-400 px-1.5 py-0.5 text-[11px] font-black text-slate-900">
                        카카오뱅크
                      </span>
                      <span className="font-mono font-bold text-slate-900 text-sm">
                        3333-17-1196633
                      </span>
                      <span className="text-xs text-slate-600 font-medium">
                        (예금주: 김성우(트리니티))
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={handleCopyAccount}
                      className="flex items-center gap-1 rounded bg-slate-100 hover:bg-slate-200 px-2 py-1 text-slate-700 text-xs font-semibold transition cursor-pointer"
                    >
                      {isCopiedAccount ? <Check className="size-3 text-emerald-600" /> : <Copy className="size-3" />}
                      <span>{isCopiedAccount ? "복사됨" : "복사"}</span>
                    </button>
                  </div>
                </div>

                <div className="space-y-2">
                  <button
                    type="submit"
                    disabled={isProcessing}
                    className="w-full flex items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3.5 text-sm font-bold text-white hover:bg-emerald-700 shadow-md transition disabled:opacity-50 cursor-pointer"
                  >
                    <span>전자세금계산서 청구 및 즉시 이용 시작</span>
                    <ArrowRight className="size-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      openSeumNoteQuotePrintWindow({
                        planName: "Pro 플랜",
                        billingCycle,
                        supplyAmount,
                        vatAmount,
                        totalAmount,
                        customerCompany: companyName.trim() || undefined,
                      })
                    }
                    className="w-full flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
                  >
                    <Printer className="size-3.5 text-slate-500" />
                    <span>품의용 공식 견적서 A4 출력 / PDF 저장</span>
                  </button>
                </div>
              </form>
            )}

            {/* TAB 2: Card Payment */}
            {paymentMethodTab === "card" && (
              <div className="space-y-4 text-xs">
                <div className="rounded-lg bg-slate-50 p-3 border border-slate-200 text-slate-600 space-y-1">
                  <div className="flex items-center gap-1.5 font-bold text-slate-800">
                    <Sparkles className="size-3.5 text-blue-600" />
                    <span>신용카드 &amp; 법인카드 결제</span>
                  </div>
                  <p>모든 카드사 법인/개인카드 및 간편결제를 안전하게 지원합니다.</p>
                </div>
                <button
                  type="button"
                  onClick={handleCardPayment}
                  disabled={isProcessing}
                  className="w-full flex items-center justify-center gap-2 rounded-xl bg-blue-600 py-3.5 text-sm font-bold text-white hover:bg-blue-700 shadow-md transition cursor-pointer"
                >
                  <span>₩{totalAmount.toLocaleString()}원 카드 결제하기</span>
                  <ArrowRight className="size-4" />
                </button>
              </div>
            )}
          </div>
        ) : (
          /* Receipt / Confirmation Screen */
          <div className="p-8 text-center space-y-5 animate-in fade-in duration-200">
            <div className="flex size-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 mx-auto">
              <CheckCircle2 className="size-8" />
            </div>

            <div className="space-y-1">
              <h3 className="text-xl font-bold text-slate-900">
                전자세금계산서 청구 신청이 접수되었습니다!
              </h3>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                입금 전이라도 7일간 선지급 유예로 세움노트 Pro 플랜이 즉시 활성화되었습니다. 기한 내에 입금해주시면 국세청 세금계산서가 발행됩니다.
              </p>
            </div>

            <div className="mx-auto max-w-md rounded-xl border border-slate-200 bg-slate-50 p-4 text-left text-xs space-y-2">
              <div className="flex justify-between border-b border-slate-200 pb-2">
                <span className="text-slate-500">신청 플랜</span>
                <span className="font-bold text-slate-900">세움노트 Pro 플랜</span>
              </div>
              <div className="flex justify-between border-b border-slate-200 pb-2">
                <span className="text-slate-500">청구 금액</span>
                <span className="font-bold font-mono text-slate-900">
                  ₩{totalAmount.toLocaleString()}원 (VAT 포함)
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">청구 번호</span>
                <span className="font-mono text-slate-700">{completedDetails?.invoiceNo}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">공급자(발행처)</span>
                <span className="font-bold text-slate-800">트리니티 (412-11-52425)</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">입금 전용 계좌</span>
                <span className="font-mono font-bold text-slate-900">카카오뱅크 3333-17-1196633 김성우(트리니티)</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">계산서 수신처</span>
                <span className="font-mono text-slate-700">{completedDetails?.taxEmail}</span>
              </div>
              <div className="flex justify-between font-semibold text-emerald-800">
                <span>입금 기한</span>
                <span>{completedDetails?.dueDate}까지</span>
              </div>
            </div>

            <div className="pt-3 flex items-center justify-center gap-3">
              <button
                onClick={() => window.print()}
                className="flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                <Printer className="size-4 text-slate-500" />
                <span>영수증 / 청구서 인쇄</span>
              </button>
              <button
                onClick={onClose}
                className="rounded-lg bg-blue-600 px-6 py-2 text-xs font-bold text-white hover:bg-blue-500 transition shadow-xs cursor-pointer"
              >
                확인 및 계속하기
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
