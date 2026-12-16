"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import {
  ADMIN_ACCOUNT,
  adminLogin,
  currentUser,
  findUserByPhone,
  formatPhone,
  isAdminPhone,
  isValidPhone,
  login,
  newOtp,
  normalizePhone,
  register,
  safeNext,
  useAuth,
} from "@/lib/stores/auth-store";
import { useHydrated } from "@/lib/stores/demo-store";

type Tab = "login" | "register";
type Step = "form" | "otp";

const noopSubscribe = () => () => {};
const RESEND_SECONDS = 30;
const timestamp = () => Date.now();

/**
 * Màn đăng nhập / đăng ký bằng số điện thoại.
 * Mã OTP là giả lập: hiện ngay trên màn hình như một tin nhắn SMS, không gửi tin thật.
 * mode="admin" dùng cho trang quản trị (chỉ đăng nhập bằng tài khoản quản lý demo).
 */
export function LoginView({ mode = "customer", onDone }: { mode?: "customer" | "admin"; onDone?: () => void }) {
  const auth = useAuth();
  const hydrated = useHydrated();
  const router = useRouter();
  const search = useSyncExternalStore(noopSubscribe, () => window.location.search, () => "");
  const next = safeNext(new URLSearchParams(search).get("next"));

  const [tab, setTab] = useState<Tab>("login");
  const [step, setStep] = useState<Step>("form");
  const [name, setName] = useState("");
  const [consent, setConsent] = useState(false);
  const [phoneInput, setPhoneInput] = useState(mode === "admin" ? formatPhone(ADMIN_ACCOUNT.phone) : "");
  const [error, setError] = useState<string | null>(null);
  const [otp, setOtp] = useState("");
  const [code, setCode] = useState("");
  const [sentAt, setSentAt] = useState(0);
  const [clock, setClock] = useState(0);
  const codeRef = useRef<HTMLInputElement>(null);

  const phone = normalizePhone(phoneInput);
  const loggedIn = mode === "customer" ? currentUser(auth) !== null : auth.admin;

  // Đã đăng nhập thì chuyển thẳng vào app
  useEffect(() => {
    if (hydrated && loggedIn && mode === "customer" && step === "form") router.replace(next);
  }, [hydrated, loggedIn, mode, next, router, step]);

  // Đếm ngược nút "Gửi lại mã"
  useEffect(() => {
    if (step !== "otp") return;
    const t = window.setInterval(() => setClock(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, [step]);

  const wait = Math.max(0, RESEND_SECONDS - Math.floor((clock - sentAt) / 1000));

  function sendOtp(e?: React.FormEvent) {
    e?.preventDefault();
    setError(null);
    if (mode === "customer" && tab === "register" && name.trim().length < 2) return setError("Hãy nhập họ tên (ít nhất 2 chữ).");
    if (mode === "customer" && tab === "register" && !consent) return setError("Hãy đọc và đồng ý điều khoản thuê đồ để tạo tài khoản.");
    if (!isValidPhone(phone)) return setError("Số điện thoại chưa đúng. Ví dụ: 0912 345 678.");
    if (mode === "admin" && !isAdminPhone(phone)) return setError("Số này không phải tài khoản quản lý.");
    if (mode === "customer" && isAdminPhone(phone)) {
      return setError("Số này dành cho quản lý. Hãy dùng mục Đăng nhập dành cho quản lý ở cuối trang.");
    }
    if (mode === "customer" && tab === "login" && !findUserByPhone(phone)) {
      return setError("Số này chưa có tài khoản trên trình duyệt này. Hãy chuyển sang Đăng ký.");
    }
    if (mode === "customer" && tab === "register" && findUserByPhone(phone)) {
      return setError("Số này đã có tài khoản. Hãy chuyển sang Đăng nhập.");
    }
    const now = timestamp();
    setOtp(newOtp());
    setCode("");
    setSentAt(now);
    setClock(now);
    setStep("otp");
    window.setTimeout(() => codeRef.current?.focus(), 50);
  }

  function verify(value: string) {
    setCode(value);
    if (value.length < 6) return;
    if (value !== otp) {
      setError("Mã OTP không đúng. Hãy nhập lại mã trong tin nhắn.");
      return;
    }
    setError(null);
    if (mode === "admin") {
      adminLogin();
      onDone?.();
      return;
    }
    if (tab === "register") register(name, phone, consent);
    else login(phone);
    router.replace(next);
  }

  if (!hydrated) return <div className="min-h-dvh" />;

  const isAdmin = mode === "admin";

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-[430px] flex-col bg-slate-50 shadow-xl md:my-6 md:min-h-[calc(100dvh-3rem)] md:overflow-hidden md:rounded-[2rem]">
      {step === "otp" ? <SmsBanner code={otp} /> : null}

      <header className="relative overflow-hidden bg-gradient-to-br from-brand-700 via-brand-600 to-brand-500 px-6 pb-16 pt-[calc(env(safe-area-inset-top)+2.5rem)] text-white">
        <div className="pointer-events-none absolute -right-10 -top-10 size-44 rounded-full bg-white/10" />
        <div className="pointer-events-none absolute -bottom-16 left-10 size-40 rounded-full bg-white/10" />
        <div className="relative flex items-center gap-2">
          <span className="flex size-10 items-center justify-center rounded-2xl bg-white font-display text-lg font-bold text-brand-700">R</span>
          <span className="font-display text-2xl font-bold">RentNear</span>
          <span className="ml-auto rounded-full bg-amber-300 px-2 py-0.5 text-[10px] font-bold tracking-wide text-amber-950">DEMO</span>
        </div>
        <h1 className="relative mt-6 text-2xl font-bold leading-snug">
          {isAdmin ? "Trang quản trị doanh nghiệp" : "Cần là có, ngay trong khu nhà bạn"}
        </h1>
        <p className="relative mt-1 text-sm text-white/85">
          {isAdmin
            ? "Theo dõi doanh thu, lợi nhuận, công suất đồ và bảo trì của 4 trạm tủ."
            : "Thuê đồ tiện ích từ tủ thông minh ở sảnh chung cư, trả xong là hoàn cọc."}
        </p>
      </header>

      <main className="relative z-10 -mt-10 flex flex-1 flex-col px-4 pb-6">
        <section className="rounded-3xl bg-white p-5 shadow-lg shadow-brand-900/5">
          {step === "form" ? (
            <form onSubmit={sendOtp} className="flex flex-col gap-4">
              {isAdmin ? (
                <p className="font-display text-lg font-semibold">Đăng nhập quản lý</p>
              ) : (
                <div className="grid grid-cols-2 rounded-full bg-slate-100 p-1 text-sm font-semibold">
                  {(["login", "register"] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => {
                        setTab(t);
                        setError(null);
                      }}
                      className={`rounded-full py-2 transition ${tab === t ? "bg-white text-brand-700 shadow-sm" : "text-slate-500"}`}
                    >
                      {t === "login" ? "Đăng nhập" : "Đăng ký"}
                    </button>
                  ))}
                </div>
              )}

              {!isAdmin && tab === "register" ? (
                <label className="flex flex-col gap-1.5">
                  <span className="text-sm font-medium text-slate-700">Họ và tên</span>
                  <input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    autoComplete="name"
                    placeholder="Nguyễn Văn A"
                    className="rounded-2xl border border-slate-200 px-4 py-3 text-base outline-none focus:border-brand-500 focus:ring-4 focus:ring-brand-100"
                  />
                </label>
              ) : null}

              <label className="flex flex-col gap-1.5">
                <span className="text-sm font-medium text-slate-700">Số điện thoại</span>
                <div className="flex items-center rounded-2xl border border-slate-200 focus-within:border-brand-500 focus-within:ring-4 focus-within:ring-brand-100">
                  <span className="border-r border-slate-200 px-3 text-sm text-slate-500">🇻🇳 +84</span>
                  <input
                    value={phoneInput}
                    onChange={(e) => setPhoneInput(e.target.value)}
                    inputMode="tel"
                    autoComplete="tel"
                    placeholder="0912 345 678"
                    className="min-w-0 flex-1 rounded-r-2xl px-3 py-3 text-base outline-none"
                  />
                </div>
              </label>

              {!isAdmin && tab === "register" ? (
                <label className="flex items-start gap-2.5 rounded-2xl bg-slate-50 p-3 text-xs leading-relaxed text-slate-600">
                  <input
                    type="checkbox"
                    checked={consent}
                    onChange={(e) => setConsent(e.target.checked)}
                    className="mt-0.5 size-4 shrink-0 accent-brand-600"
                  />
                  <span>
                    Tôi đồng ý bồi thường khi làm hỏng, mất đồ theo{" "}
                    <Link href="/chinh-sach" target="_blank" className="font-semibold text-brand-700 underline">
                      bảng phí của RentNear
                    </Link>
                    , và đồng ý cho RentNear lưu số điện thoại, ảnh CCCD (khi thuê món trên 1 triệu) chỉ để liên hệ bồi thường, theo
                    Nghị định 13/2023/NĐ-CP về bảo vệ dữ liệu cá nhân.
                  </span>
                </label>
              ) : null}

              {error ? <p className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{error}</p> : null}

              <button type="submit" className="rounded-full bg-brand-600 py-3.5 font-semibold text-white shadow-md shadow-brand-600/30 active:scale-[0.99]">
                Nhận mã OTP
              </button>

              {isAdmin ? (
                <p className="rounded-xl bg-brand-50 p-3 text-xs text-brand-800">
                  Tài khoản quản lý cho buổi demo: <b>{formatPhone(ADMIN_ACCOUNT.phone)}</b>. Mã OTP hiện ngay trên màn hình.
                </p>
              ) : (
                <p className="text-center text-xs text-slate-500">
                  {tab === "login" ? "Lần đầu dùng RentNear? " : "Đã có tài khoản? "}
                  <button type="button" onClick={() => setTab(tab === "login" ? "register" : "login")} className="font-semibold text-brand-700">
                    {tab === "login" ? "Đăng ký ngay" : "Đăng nhập"}
                  </button>
                </p>
              )}
            </form>
          ) : (
            <div className="flex flex-col gap-4">
              <button type="button" onClick={() => setStep("form")} className="self-start text-sm text-slate-500">
                ← Đổi số điện thoại
              </button>
              <div>
                <p className="font-display text-lg font-semibold">Nhập mã xác thực</p>
                <p className="mt-1 text-sm text-slate-600">
                  Mã 6 số đã gửi tới <b>{formatPhone(phone)}</b>.
                </p>
              </div>
              <input
                ref={codeRef}
                value={code}
                onChange={(e) => verify(e.target.value.replace(/\D/g, "").slice(0, 6))}
                inputMode="numeric"
                autoComplete="one-time-code"
                placeholder="••••••"
                aria-label="Mã OTP"
                className="rounded-2xl border border-slate-200 py-3 text-center font-display text-3xl tracking-[0.5em] outline-none focus:border-brand-500 focus:ring-4 focus:ring-brand-100"
              />
              {error ? <p className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{error}</p> : null}
              <button type="button" onClick={() => verify(otp)} className="rounded-full bg-brand-600 py-3.5 font-semibold text-white shadow-md shadow-brand-600/30">
                Điền mã giúp tôi
              </button>
              <button
                type="button"
                disabled={wait > 0}
                onClick={() => sendOtp()}
                className="text-center text-sm font-medium text-brand-700 disabled:text-slate-400"
              >
                {wait > 0 ? `Gửi lại mã sau ${wait} giây` : "Gửi lại mã"}
              </button>
            </div>
          )}
        </section>

        <p className="mt-4 text-center text-[11px] leading-relaxed text-slate-500">
          Bản demo: không gửi SMS thật, tài khoản chỉ lưu trên trình duyệt này.
          <br />
          Đổi máy hoặc trình duyệt khác thì cần đăng ký lại.
        </p>

        <div className="mt-auto pt-6 text-center text-xs">
          {isAdmin ? (
            <Link href="/" className="text-slate-500 underline">
              ← Về app thuê đồ
            </Link>
          ) : (
            <Link href="/admin" className="text-slate-500 underline">
              Đăng nhập dành cho quản lý
            </Link>
          )}
        </div>
      </main>
    </div>
  );
}

/** Tin nhắn SMS giả lập trượt xuống từ đầu màn hình. */
function SmsBanner({ code }: { code: string }) {
  return (
    <div className="animate-slide-down fixed inset-x-3 top-[calc(env(safe-area-inset-top)+0.75rem)] z-50 mx-auto max-w-[404px] rounded-2xl bg-slate-900/95 p-3 text-white shadow-2xl backdrop-blur">
      <div className="flex items-center gap-2 text-[11px] text-white/60">
        <span className="flex size-5 items-center justify-center rounded-md bg-emerald-500 text-[10px]">✉</span>
        Tin nhắn · RentNear
        <span className="ml-auto">bây giờ</span>
      </div>
      <p className="mt-1 text-sm">
        Mã xác thực RentNear của bạn là <b className="font-display text-base tracking-widest text-brand-300">{code}</b>. Không chia sẻ mã này
        cho ai.
      </p>
      <p className="mt-1 text-[10px] text-white/50">Tin nhắn giả lập của bản demo</p>
    </div>
  );
}
