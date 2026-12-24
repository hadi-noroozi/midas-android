import React, { useState } from "react";
import { ArrowLeft, ShieldCheck, Zap, Wallet } from "lucide-react";
import { authApi } from "../services/api";
import { toEnglishDigits, toPersianDigits } from "../utils/format";
export default function Login({ onLogin }) {
  const [mobile, setMobile] = useState("");
  const [otp, setOtp] = useState("");
  const [step, setStep] = useState(1);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [debugInfo, setDebugInfo] = useState(null);
  const requestOtp = async () => {
    const phone = toEnglishDigits(mobile).trim();
    if (!phone) {
      setError("شماره همراه را وارد کنید");
      return;
    }
    setBusy(true);
    setError("");
    setDebugInfo(null);
    try {
      await authApi.login(phone);
      setMobile(phone);
      setStep(2);
    } catch (e) {
      setError(e.message || "ارسال کد با خطا مواجه شد");
      setDebugInfo(e.debug || { message: e.message, status: e.status || 0 });
    } finally {
      setBusy(false);
    }
  };
  const verify = async () => {
    const phone = toEnglishDigits(mobile).trim(),
      code = toEnglishDigits(otp).trim();
    if (!code) {
      setError("کد تأیید را وارد کنید");
      return;
    }
    setBusy(true);
    setError("");
    setDebugInfo(null);
    try {
      const result = await authApi.verify(phone, code);
      const token =
        result?.token ||
        result?.access_token ||
        result?.data?.token ||
        result?.data?.access_token ||
        result?.data?.plainTextToken ||
        result?.accessToken ||
        result?.data?.accessToken ||
        result?.token_type?.token;
      if (!token) throw new Error("توکن در پاسخ سرور یافت نشد");
      onLogin(token);
    } catch (e) {
      setError(e.message || "تأیید کد ناموفق بود");
      setDebugInfo(e.debug || { message: e.message, status: e.status || 0 });
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="login-page">
      <div className="login-art">
        <div className="login-art-grid"></div>
        <div className="login-orb orb1"></div>
        <div className="login-orb orb2"></div>
        <div className="login-brand">
          <div className="brand-mark ">
            <img src="images/jewel.svg" alt="Logo" />
          </div>
          <span>MIDAS</span>
          <small>میداس سرمایه</small>
        </div>
        <div className="art-copy">
          <h1>
            سرمایه‌گذاری،
            <br />
            <em>هوشمند و آسان.</em>
          </h1>
          <p>از تراکنش‌های روزانه تا آینده مالی روشن‌تر، همراه شما هستیم.</p>
          <div className="art-feature">
            <div>
              <Wallet />
              <span>کیف پول یکپارچه</span>
            </div>
            <div>
              <Zap />
              <span>سرمایه‌گذاری هوشمند</span>
            </div>
            <div>
              <ShieldCheck />
              <span>امنیت و شفافیت</span>
            </div>
          </div>
        </div>
        <div className="art-footer">یک تجربه مالی متفاوت با میداس</div>
      </div>
      <div className="login-panel">
        <div className="login-mobile-brand">
          <div className="brand-mark">
            <img src="images/jewel.svg" className="w-full" alt="Logo" />
          </div>

        </div>
        <div className="login-form">
          <div className="welcome-pill">
            <span></span> دروازه ورود به دنیای سرمایه
          </div>
          <h2>{step === 1 ? "ورود به میداس" : "تأیید شماره همراه"}</h2>
          <p>
            {step === 1
              ? "برای ورود، شماره موبایل خود را وارد کنید."
              : "کد تأیید ارسال‌شده را وارد نمایید."}
          </p>
          {step === 1 ? (
            <>
              <label>شماره همراه</label>
              <input
                className="field"
                placeholder="۰۹۱۲۱۲۳۴۵۶۷"
                value={toPersianDigits(mobile)}
                onChange={(e) => setMobile(e.target.value)}
                dir="ltr"
              />
              <button
                className="primary-btn wide"
                disabled={busy}
                onClick={requestOtp}
              >
                {busy ? "در حال ارسال..." : "دریافت کد تأیید"}{" "}
                <ArrowLeft size={18} />
              </button>
            </>
          ) : (
            <>
              <label>کد تأیید شش رقمی</label>
              <input
                className="field otp-field"
                placeholder="------"
                maxLength={6}
                value={toPersianDigits(otp)}
                onChange={(e) => setOtp(e.target.value)}
                dir="ltr"
              />
              <button
                className="primary-btn wide"
                disabled={busy}
                onClick={verify}
              >
                {busy ? "در حال بررسی..." : "ورود به حساب"}{" "}
                <ArrowLeft size={18} />
              </button>
              <button
                className="text-btn"
                onClick={() => {
                  setStep(1);
                  setError("");
                }}
              >
                ویرایش شماره همراه
              </button>
            </>
          )}
          {error && (
            <div className="form-error" role="alert">
              {error}
            </div>
          )}
          {debugInfo && (
            <details className="mt-3 rounded-xl border border-white/10 bg-black/20 p-3 text-left" dir="ltr">
              <summary className="cursor-pointer text-xs font-semibold">جزئیات فنی درخواست (برای پشتیبانی)</summary>
              <pre className="mt-2 max-h-56 overflow-auto whitespace-pre-wrap break-all text-[10px] leading-5 text-slate-300">{JSON.stringify(debugInfo, null, 2)}</pre>
              <button type="button" className="text-btn mt-2" onClick={() => navigator.clipboard?.writeText(JSON.stringify(debugInfo, null, 2))}>کپی جزئیات</button>
            </details>
          )}
          <div className="login-legal">
            با ورود به میداس، <a>شرایط استفاده</a> و <a>حریم خصوصی</a> را
            می‌پذیرید.
          </div>
        </div>
      </div>
    </div>
  );
}
