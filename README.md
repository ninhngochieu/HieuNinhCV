# HieuNinh CV — portfolio Next.js (frontend-only)

Portfolio cá nhân, **không backend, không database**. Nội dung lấy từ file JSON
tĩnh (`frontend/src/data/portfolio.json`), render lúc build/SSR bởi Next.js 16.

Yêu cầu: **Node 22** (xem `.nvmrc`). Không cần .NET, không cần PocketBase.

## Quick start

```bash
git clone <repo> && cd HieuNinhCV/frontend
npm ci
npm run dev          # http://localhost:3000
```

## Chỉnh sửa nội dung

- **Data**: `frontend/src/data/portfolio.json`
  (schema & types: `frontend/src/data/portfolio.ts`).
  Validate tự động khi build (`npm run build`) và trong CI.
- **Giao diện**: `frontend/src/app/page.tsx`,
  `frontend/src/components/PortfolioSection.tsx`,
  `frontend/src/app/globals.css`.

## Kiểm tra trước khi push

Gate bắt buộc (xem `RULES.md`): lint type-aware + typecheck max-strict + validate dữ liệu phải xanh, và `npm run build` tự chạy lint/typecheck trước khi bundle.

```bash
npm run check && npm run build
```

## Build & chạy container

```bash
docker build -t <registry>/hieuninhcv:<short-sha> ./frontend
docker run -p 3000:3000 <registry>/hieuninhcv:<short-sha>
# hoặc: docker compose up --build   (port 3000)
```

Static export (`output: 'export'`) — nginx serve thư mục `out/` trên port 3000,
không cần Node runtime.

