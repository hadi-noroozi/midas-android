const digitMap = {
  "۰": "0",
  "۱": "1",
  "۲": "2",
  "۳": "3",
  "۴": "4",
  "۵": "5",
  "۶": "6",
  "۷": "7",
  "۸": "8",
  "۹": "9",
};
export const toEnglishDigits = (value = "") =>
  String(value).replace(/[۰-۹]/g, (d) => digitMap[d]);
export const toPersianDigits = (value = "") =>
  String(value).replace(/[0-9]/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[d]);
export const money = (value) =>
  new Intl.NumberFormat("fa-IR").format(Number(value || 0));
export const getMonthRange = () => {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), 1);
  const iso = (d) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  return { from_date: iso(start), to_date: iso(now) };
};
