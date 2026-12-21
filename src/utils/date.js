// utils/date.js
import { toJalaali } from 'jalaali-js';

const JALALI_MONTHS = [
  'فروردین', 'اردیبهشت', 'خرداد',
  'تیر', 'مرداد', 'شهریور',
  'مهر', 'آبان', 'آذر',
  'دی', 'بهمن', 'اسفند',
];

// روز هفته شمسی: شنبه=۰ ... جمعه=۶
const JALALI_WEEKDAYS = [
  'شنبه', 'یکشنبه', 'دوشنبه', 'سه‌شنبه',
  'چهارشنبه', 'پنجشنبه', 'جمعه',
];

const FA_DIGITS = ['۰','۱','۲','۳','۴','۵','۶','۷','۸','۹'];

const pad = (n) => String(n).padStart(2, '0');

const toFaDigits = (str) => str.replace(/\d/g, (d) => FA_DIGITS[d]);

/**
 * تبدیل تاریخ میلادی به شمسی
 * @param {string} gregorianStr - رشته ISO مثل "2026-12-01T09:19:07Z"
 * @param {object} options
 * @param {boolean} options.withTime       - نمایش ساعت (پیش‌فرض true)
 * @param {boolean} options.useUTC         - استفاده از UTC (پیش‌فرض true)
 * @param {boolean} options.persianDigits  - اعداد فارسی (پیش‌فرض false)
 * @param {string}  options.separator      - جداکننده تاریخ و ساعت (پیش‌فرض ' - ')
 * @param {'numeric'|'long'} options.format - نوع خروجی:
 *        'numeric' => 1405/09/10 - 09:19
 *        'long'    => چهارشنبه، ۱۰ آذر ۱۴۰۵ - ۰۹:۱۹
 */
export function toShamsi(gregorianStr, options = {}) {
  const {
    withTime = true,
    useUTC = true,
    persianDigits = false,
    separator = ' - ',
    format = 'numeric',
  } = options;

  if (!gregorianStr) return '';

  const date = new Date(gregorianStr);
  if (isNaN(date.getTime())) return '';

  const gy = useUTC ? date.getUTCFullYear() : date.getFullYear();
  const gm = (useUTC ? date.getUTCMonth() : date.getMonth()) + 1;
  const gd = useUTC ? date.getUTCDate() : date.getDate();

  const { jy, jm, jd } = toJalaali(gy, gm, gd);

  // روز هفته: از Date خودمون استفاده می‌کنیم
  // getDay(): 0=یکشنبه ... 6=شنبه
  const jsDay = useUTC ? date.getUTCDay() : date.getDay();
  // تبدیل به شنبه=۰ ... جمعه=۶
  const jalaliWeekdayIndex = (jsDay + 1) % 7;

  let result;

  if (format === 'long') {
    // چهارشنبه، ۲۷ آبان ۱۴۰۵
    const weekday = JALALI_WEEKDAYS[jalaliWeekdayIndex];
    const monthName = JALALI_MONTHS[jm - 1];
    result = `${weekday}، ${jd} ${monthName} ${jy}`;
  } else {
    // 1405/09/10
    result = `${jy}/${pad(jm)}/${pad(jd)}`;
  }

  if (withTime) {
    const h = useUTC ? date.getUTCHours() : date.getHours();
    const m = useUTC ? date.getUTCMinutes() : date.getMinutes();
    result += `${separator}${pad(h)}:${pad(m)}`;
  }

  if (persianDigits) {
    result = toFaDigits(result);
  }

  return result;
}