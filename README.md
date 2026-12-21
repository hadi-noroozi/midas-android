# Midas Sarmaye

## Backend connection

Copy `.env.example` to `.env` and set `VITE_API_BASE_URL` to the backend API root, e.g.:

```env
VITE_API_BASE_URL=http://192.168.1.113/api
```

Restart Vite after editing the environment file (`npm run dev`).

Integrated endpoints:
- `POST /auth/request-otp` (no Authorization header)
- `POST /auth/verify-otp` (no Authorization header)
- `GET /auth/me` (Bearer token)
- `POST /auth/logout` (Bearer token)
- `GET /terminals/sales?from_date=YYYY-MM-DD&to_date=YYYY-MM-DD&page_size=100` (Bearer token)

Auth token is stored in localStorage. Requests use the shared client in `src/services/api.js`.


نشست کاربر: توکن با کلید `midas_token` و اطلاعات کاربر با کلید `midas_user` در localStorage ذخیره می‌شود. در شروع برنامه اطلاعات ذخیره‌شده برای نمایش اولیه بازیابی و سپس با `/auth/me` به‌روزرسانی می‌شود؛ خروج هر دو مورد را پاک می‌کند.
