# KomaVerse Comics — Web & App Bán Truyện Tranh

Trang web bán truyện tranh (**Comics & Manga**) theo phong cách giao diện **Pop-Ink Comic Panel**, gồm đầy đủ:
- **Backend**: Java Spring Boot 3 (REST API, JPA, mã hóa mật khẩu BCrypt, tự nạp 12 bộ truyện mẫu kèm ảnh bìa).
- **Frontend**: React Native (Expo Web + Mobile) với lưới hiển thị responsive, tìm kiếm, lọc thể loại, giỏ hàng, tính freeship, đặt hàng COD/chuyển khoản, đăng nhập/đăng ký, xem lịch sử đơn và bảng Admin quản lý kho truyện.
- **Database**: MySQL 8 (khi chạy bằng Docker Compose) hoặc H2 (khi chạy thử nhanh trên máy).

---

## 1. Cách chạy nhanh nhất bằng Docker Compose (Khuyên dùng)

Đảm bảo bạn đã mở **Docker Desktop**, sau đó mở Terminal tại thư mục dự án và chạy:

```bash
docker compose up --build
```

Sau khi các container khởi động xong:
- **Trang web bán truyện (Frontend)**: http://localhost:3000
- **API Backend (Spring Boot)**: http://localhost:8080/api/comics

Tắt hệ thống:
```bash
docker compose down
```

---

## 2. Tài khoản dùng thử có sẵn

Trên giao diện **Đăng nhập**, bạn có thể bấm thẳng vào nút **Dùng thử nhanh (1 chạm)** hoặc nhập:

| Vai trò | Email | Mật khẩu | Quyền hạn |
| :--- | :--- | :--- | :--- |
| **Khách hàng** | `reader@komaverse.vn` | `reader123` | Mua truyện, xem lịch sử đơn hàng của mình |
| **Admin** | `admin@komaverse.vn` | `admin123` | Thêm/xóa truyện mới trong **+ Kho truyện**, xem tất cả đơn hàng |

---

## 3. Cấu trúc thư mục dễ hiểu

- `backend/` — Mã nguồn API Java Spring Boot (tất cả file đều có comment tiếng Việt giải thích chi tiết).
- `frontend/` — Mã nguồn giao diện React Native (Expo) chạy được cả Web lẫn điện thoại Android/iOS.
- `docker-compose.yml` — File điều phối chạy đồng thời Database MySQL 8 + Backend + Frontend.

---

## 4. Chạy thủ công không cần Docker (tuỳ chọn)

### Chạy Frontend trên máy (chế độ phát triển):
```bash
cd frontend
npm install
npm run web
```
*(Nếu dùng PowerShell trên Windows bị chặn `npm`, hãy gõ `npm.cmd install` và `npm.cmd run web`)*

### Chạy Backend trên máy (dùng H2 Database ở chế độ MySQL, không cần cài MySQL riêng):
```bash
cd backend
mvn spring-boot:run
```


chiến lược deploy
1. Kiến trúc hạ tầng trên AWS (Tách lớp rõ ràng)
text
Người dùng ──► Tên miền (Route 53) + SSL (ACM)
                   │
                   ▼
       Application Load Balancer (ALB - Public Subnet)
          ├── /*      ──► ECS Service: Frontend (Nginx + React Native Web)
          └── /api/*  ──► ECS Service: Backend  (Java Spring Boot)
                                 │
                   ┌─────────────┴─────────────┐
                   ▼                           ▼
         Amazon RDS (MySQL 8)         Amazon S3 / EFS
         (Private Subnet :3306)       (Lưu ảnh bìa upload)

3 nguyên tắc quan trọng của kiến trúc này:

Không để Database và Backend lộ trực tiếp ra Internet:
Chỉ ALB nằm ở tầng ngoài nhận HTTP/HTTPS (80/443).
ECS Tasks và RDS MySQL chỉ mở cổng nội bộ thông qua Security Group (ALB → ECS, ECS → RDS).
Tách riêng 2 ECS Service (hoặc gộp 1 Task lúc mới chạy):
Giai đoạn đầu tiết kiệm: Chạy 1 Task chứa cả 2 container frontend + backend (giao tiếp qua 127.0.0.1:8080).
Khi có nhiều người dùng: Tách thành 2 Service riêng và để ALB chia luồng theo đường dẫn (/api/* vào Backend, còn lại vào Frontend) để mở rộng (scale) từng bên độc lập.
Tách lưu trữ file upload khỏi container:
Container trên ECS khi cập nhật sẽ bị xóa và tạo mới. Vì vậy ảnh bìa do Admin upload phải lưu ra ngoài container (Amazon S3 hoặc gắn Amazon EFS vào /app/uploads) để không bị mất dữ liệu.
2. Chiến lược Pipeline CI/CD với Jenkins

Quy trình chuẩn gồm 5 cổng kiểm soát khi bạn git push lên nhánh main:

Trigger theo nhánh (Branching Strategy):
Nhánh develop / feature/*: Chỉ chạy test, không deploy lên Production.
Nhánh main: Tự động kích hoạt Jenkins qua GitHub Webhook để build & deploy.
Chặn lỗi sớm (Quality Gate):
Jenkins chạy test Backend + kiểm tra lỗi TypeScript Frontend trước khi build Docker. Nếu lỗi thì dừng ngay, không làm hỏng bản đang chạy trên ECS.
Đánh phiên bản ảnh bất biến (Immutable Tagging) trên ECR:
Mỗi lần build, gắn tag theo số build hoặc mã commit (ví dụ :v42 hoặc :a1b2c3d) thay vì chỉ dùng :latest. Điều này giúp bạn biết chính xác bản nào đang chạy trên ECS và rollback về bản cũ trong 1 phút nếu bản mới có bug.
Trên ECR, bật Lifecycle Policy tự động xóa các image cũ (chỉ giữ ~10–15 bản gần nhất) để không tốn phí lưu trữ.
Cập nhật ECS không gián đoạn (Zero-Downtime Rolling Update):
Cấu hình ECS với minimumHealthyPercent = 100, maximumPercent = 200: ECS khởi động Task mới trước, chờ đường dẫn kiểm tra sức khỏe (/api/health) trả về 200 OK rồi mới rút lưu lượng khỏi Task cũ và tắt Task cũ.
Bật Deployment Circuit Breaker (Auto Rollback) trên ECS: nếu Task mới bị crash lúc khởi động, ECS tự hủy đợt deploy đó và giữ nguyên Task cũ đang chạy ổn định.
Quản lý mật khẩu an toàn (Secrets Strategy):
Không lưu mật khẩu RDS, AUTH_SECRET hay AWS Key trực tiếp trong code hoặc Jenkinsfile.
Jenkins dùng IAM Role gắn trực tiếp trên EC2 (không cần khóa cứng access key).
Mật khẩu DB & khóa bí mật đặt trong AWS Secrets Manager / SSM Parameter Store để ECS tự bơm vào biến môi trường lúc container chạy.
3. Lộ trình triển khai theo từng giai đoạn (để dễ làm, không bị ngợp)
Giai đoạn 1 (Chạy được trên Cloud): Tạo RDS MySQL + 2 kho ECR + 1 ECS Cluster + 1 ALB, push tay 1 lần từ máy lên ECR để xác nhận web chạy thông suốt.
Giai đoạn 2 (Tự động hóa): Dựng Jenkins, kết nối GitHub Webhook + quyền IAM ECR/ECS để tự động hóa toàn bộ quy trình build & deploy.
Giai đoạn 3 (Hoàn thiện Production): Gắn tên miền (Route 53) + HTTPS (ACM), chuyển ảnh upload lên S3/EFS, và bật cảnh báo lỗi/CPU trên CloudWatch.