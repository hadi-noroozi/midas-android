import React from "react";
import {
  UserRound,
  Building2,
  ShieldCheck,
  Edit3,
  CheckCircle2,
} from "lucide-react";
import { toPersianDigits } from "../utils/format";
const val = (obj, paths, fb = "—") => {
  for (const path of paths) {
    const v = path.split(".").reduce((a, k) => a?.[k], obj);
    if (v != null && v !== "") return v;
  }
  return fb;
};
export default function Account({ user }) {
  const data = user?.user || user?.profile || user || {};
  const business = data || data.merchant || data.company || {};
  const authStatus = val(
    data,
    ["kyc_status", "verification_status", "verified"],
    "",
  );
  const verified =
    authStatus === true ||
    /verified|approved|تایید|تأیید/i.test(String(authStatus));
  return (
    <div className="page-stack">
      <div className="page-intro">
        <div>
          <h2>حساب کاربری</h2>
          <p>اطلاعات دریافتی از سرویس حساب</p>
        </div>
      </div>
      <div className="profile-cover">
        <div className="profile-avatar">
          <img src="/public/images/user.svg" alt="Logo" />
        </div>
        <div>
          <h2>
            {val(
              data,
              ["name", "full_name"],
              `${val(data, ["first_name"], "")} ${val(data, ["last_name"], "")}`.trim() ||
                "کاربر میداس",
            )}
          </h2>
          <p>
            {val(
              data,
              ["shopName"],
              "کاربر میداس",
            )}            
          </p>
          {/* <span className="verified">
            <CheckCircle2 size={14} />{" "}
            {verified ? "حساب تأییدشده" : "وضعیت حساب"}
          </span> */}
        </div>
      </div>
      <div className="account-grid">
        <div className="panel">
          <div className="panel-head">
            <h3>
              <UserRound size={19} /> اطلاعات فردی
            </h3>
          </div>
          <div className="details-grid">
            <div>
              <small>نام و نام خانوادگی</small>
              <b>
                {val(
                  data,
                  ["name", "full_name"],
                  `${val(data, ["first_name"], "")} ${val(data, ["last_name"], "")}`.trim(),
                )}
              </b>
            </div>
            <div>
              <small>شماره همراه</small>
              <b dir="ltr">{toPersianDigits(val(data, ["phone", "mobile"]))}</b>
            </div>
            <div>
              <small>کد ملی</small>
              <b>{toPersianDigits(val(data, ["natCode"]))}</b>
            </div>
            <div>
              <small>تاریخ تولد</small>
              <b>{toPersianDigits(val(data, ["birth_date", "date_of_birth"]))}</b>
            </div>
            <div>
              <small>وضعیت احراز هویت</small>
              <b className={verified ? "green-text" : ""}>
                {val(data, ["kyc_status", "verification_status"], "نامشخص")}
              </b>
            </div>
            <div>
              <small>سطح حساب</small>
              <b>سطح {toPersianDigits(val(data, ["account_type", "type"], "—"))}</b>
            </div>
          </div>
        </div>
        <div className="panel">
          <div className="panel-head">
            <h3>
              <Building2 size={19} /> اطلاعات کسب‌وکار
            </h3>
          </div>
          <div className="details-grid">
            <div>
              <small>نام کسب‌وکار</small>
              <b>
                {val(
                  business,
                  ["shopName", "business_name"],
                  val(data, ["shopName"]),
                )}
              </b>
            </div>
            <div>
              <small>نوع فعالیت</small>
              <b>{val(business, ["type", "business_type"])}</b>
            </div>
            <div>
              <small>شناسه / کد اقتصادی</small>
              <b>{toPersianDigits(val(business, ["economic_code", "tax_id"]))}</b>
            </div>
            <div>
              <small>شماره پذیرنده</small>
              <b>
                {toPersianDigits(val(
                  business,
                  ["merchant_number", "merchant_id"],
                  val(data, ["merchant_number"]),
                ))}
              </b>
            </div>
            <div>
              <small>شماره پایانه</small>
              <b>
                {toPersianDigits(val(
                  business,
                  ["terminal_number", "terminal_id"],
                  val(data, ["terminal"]),
                ))}
              </b>
            </div>
            <div>
              <small>شبکه پرداخت</small>
              <b>{val(business, ["payment_provider", "provider"])}</b>
            </div>
            <div>
              <small>آدرس</small>
              <b>{toPersianDigits(val(business, ["address"], val(data, ["address"])))}</b>
            </div>
            <div>
              <small>وضعیت دستگاه</small>
              <b>{toPersianDigits(val(business, ["terminal_status", "status"]))}</b>
            </div>
          </div>
        </div>
      </div>
      <div className="panel security-panel">
        <ShieldCheck size={24} />
        <div>
          <b>امنیت حساب</b>
          <p>
            تغییر اطلاعات در حال حاضر در رابط کاربری فعال نیست.
          </p>
        </div>
      </div>
    </div>
  );
}
