# MySocialApp (Zola) — Web App Frontend

Ứng dụng web **React 19 + TypeScript + Vite 8** cho nền tảng mạng xã hội lai **TikTok + Zalo + Shopee + Chatbot AI**, triển khai trực tiếp trên **Cloudflare Workers Static Assets**.

- **Web Live (Production):** `https://projectzola-frontend.qduy173.workers.dev`
- **Backend API (Railway):** `https://projectzola-server-production.up.railway.app`
- **Repo Backend:** [`QuangDuy-dev/projectzola-server`](https://github.com/QuangDuy-dev/projectzola-server)

---

## 1. Cài đặt & Chạy nhanh cho đồng đội (2 phút)

### Yêu cầu
- **Node.js ≥ 20** (kèm `npm`)

### Bước 1: Clone repo & cài thư viện
```bash
git clone <LINK_REPO_FRONTEND>
cd <ten-thu-muc-repo>
npm install
```

### Bước 2: Chọn chế độ kết nối Backend (tạo file `.env.local`)
Tạo file `.env.local` ở thư mục gốc của repo frontend (file này nằm trong `.gitignore`, không đẩy lên Git):

- **Cách 1 — Chỉ làm Frontend / UI (Khuyên dùng, KHÔNG cần cài .NET hay Database):**
  Kết nối thẳng lên Backend Production trên Railway:
  ```env
  VITE_API_BASE_URL=https://projectzola-server-production.up.railway.app
  ```
  *(Lưu ý: Nếu gặp lỗi CORS khi chạy `http://localhost:5173`, báo trưởng nhóm thêm biến `Cors__AllowedOrigins__1=http://localhost:5173` trên Railway).*

- **Cách 2 — Làm Full-stack (Sửa cả Backend lẫn Frontend):**
  Chạy Backend trên máy local (nối với nhánh **Neon DB Branch** riêng của bạn — xem hướng dẫn tại README của repo Backend), rồi đặt:
  ```env
  VITE_API_BASE_URL=http://localhost:5114
  ```

### Bước 3: Chạy dự án
```bash
# Chạy dev server (mặc định http://localhost:5173)
npm run dev

# Chạy unit test (Vitest)
npm test

# Kiểm tra lint
npm run lint

# Build thử bản production
npm run build
```

---

## 2. Tài khoản thử nghiệm (Seed Accounts)

Hệ thống có sẵn 4 tài khoản mẫu (có nút đăng nhập nhanh tại `/login` và bảng chẩn đoán tại `/dev/api`):

| Vai trò (Role) | Username | Password | Chức năng chính |
| :--- | :--- | :--- | :--- |
| **User (Buyer)** | `user1` | `User@123` | Bảng tin, Shorts, Mua hàng, Giỏ hàng, Đặt/Hủy đơn, Chat SignalR, Gọi điện, AI Bot |
| **ShopOwner** | `shopowner1` | `Shop@123` | Kênh Chủ Shop: Duyệt đơn (`Confirm → Prepare → Ready`), Quản lý sản phẩm, Doanh thu |
| **Shipper** | `shipper1` | `Shipper@123` | Nhận đơn `WaitingForPickup`, Lấy hàng (`Shipping`), Giao thành công (`Delivered`) |
| **Admin** | `admin` | `Admin@123` | Quản lý người dùng, Khóa/Mở tài khoản, Xóa bài vi phạm, Doanh thu sàn, Danh mục |

---

## 3. Deploy tự động lên Cloudflare Workers

Dự án được cấu hình sẵn trong [`wrangler.jsonc`](./wrangler.jsonc) với `"not_found_handling": "single-page-application"` để hỗ trợ React Router (không cần tạo file `_redirects`).

- Mỗi khi merge code vào nhánh `main`, Cloudflare tự động chạy:
  1. **Build command:** `npm run build`
  2. **Deploy command:** `npx wrangler deploy`
- **Lưu ý biến môi trường trên Cloudflare:**
  Biến `VITE_API_BASE_URL` phải đặt trong **Settings -> Build -> Variables and secrets** (vì Vite nhúng biến `VITE_*` ngay lúc build). Sau khi đổi biến, bấm **Retry deployment** để áp dụng.

---

## 4. Kiến trúc & Công nghệ

- **Core:** React 19, TypeScript, Vite 8, React Router v7 (`ProtectedRoute` & `RoleRoute`)
- **State & Data Fetching:** Zustand v5 (`authStore`, `uiStore` lưu `localStorage`), TanStack Query v5, Axios (tự gán JWT & refresh token)
- **Realtime:** `@microsoft/signalr` v10 (`/hubs/chat` — chat, thông báo, trạng thái online, WebRTC signaling)
- **AI Streaming:** Fetch `ReadableStream` đọc SSE từ `POST /api/chatbot/chat/stream`
- **Media:** Tự động hiển thị trực tiếp ảnh/video/âm thanh từ **Cloudflare R2 CDN** hoặc `/media` khi chạy local

---

## 5. Danh sách phân hệ chức năng (Modules)

1. **Authentication (`/login`, `/register`):** Đăng nhập JWT, đăng ký xác thực OTP qua Gmail.
2. **Social Feed (`/feed`):** Infinite scroll (cursor pagination), đăng bài tối đa 10 ảnh hoặc 1 video (≤ 60s), like/dislike, bình luận.
3. **Shorts Video (`/shorts`):** Trình phát video dọc 9:16, cuộn snap, tự động phát/tạm dừng.
4. **Shopping & Search (`/shop`, `/products/:id`, `/shops/:id`):** Tìm kiếm sản phẩm/gian hàng, lọc theo danh mục & giá.
5. **Cart & Checkout (`/cart`, `/orders`):** Giỏ hàng tách theo từng Shop, theo dõi và hủy đơn `Pending`.
6. **Shop Owner (`/shop-owner`):** Quản lý sản phẩm, xử lý đơn hàng, thống kê doanh thu.
7. **Shipper (`/shipper`):** Nhận đơn và cập nhật trạng thái giao vận.
8. **Admin (`/admin`):** Quản trị người dùng, kiểm duyệt bài viết, quản lý danh mục và doanh thu toàn sàn.
9. **Realtime Chat & Call (`/chat`):** Chat 1-1, chat nhóm, gửi ảnh/video/audio, bình chọn (poll), gọi thoại/video WebRTC.
10. **Realtime Notifications (`/notifications`):** Thông báo thời gian thực cho tương tác mạng xã hội và đơn hàng.
11. **AI Assistant (`/assistant`):** Trợ lý AI streaming SSE.
12. **User Profile (`/profile`, `/profile/:userId`):** Trang cá nhân, theo dõi/kết bạn, cập nhật avatar.
13. **API Diagnostic (`/dev/api`):** Kiểm tra kết nối API, SignalR, JWT claims và media URL.

---

## 6. Quy ước làm việc nhóm (Git Workflow)

1. Tạo nhánh riêng từ `main`: `git checkout -b feat/<ten-tinh-nang>` hoặc `fix/<ten-loi>`.
2. Không commit `.env`, `.env.local`.
3. Chạy `npm run build` và `npm test` không lỗi trước khi tạo Pull Request vào `main`.
