# Hướng dẫn Deploy KomaVerse Comics lên AWS (ECR + ECS Fargate + RDS MySQL) với Jenkins CI/CD

Kiến trúc triển khai trên AWS:
```text
Người dùng ──► Application Load Balancer (HTTPS/HTTP :80)
                    │
                    ▼
             Amazon ECS Fargate (komaverse-service)
               ├── Container frontend (Nginx :80) ── proxy /api/* ──► 127.0.0.1:8080
               └── Container backend  (Spring Boot :8080)
                                          │
                                          ▼
                                 Amazon RDS (MySQL 8 :3306)

Jenkins CI/CD (GitHub push ──► Test ──► Build Docker ──► Push Amazon ECR ──► Update ECS Service)
```

---

## Bước 1: Tạo ECR Repository & ECS Cluster (Làm 1 lần)

Mở **AWS CloudShell** (biểu tượng `>_` trên góc phải AWS Console) hoặc terminal có AWS CLI và chạy:

```bash
export AWS_REGION=ap-northeast-1
bash deploy/aws-setup.sh
```

Lệnh này sẽ tạo sẵn:
- 2 kho ảnh ECR: `komaverse-backend` và `komaverse-frontend`
- CloudWatch Log Group: `/ecs/komaverse-comics`
- ECS Cluster: `komaverse-cluster`

---

## Bước 2: Tạo Cơ sở dữ liệu Amazon RDS (MySQL 8)

1. Vào **AWS Console → RDS → Create database**.
2. Chọn **Standard create** → Engine **MySQL 8.x** → Template **Free tier** (nếu dùng thử).
3. Đặt tên DB & tài khoản:
   - **DB instance identifier**: `komaverse-rds`
   - **Master username**: `comics_user`
   - **Master password**: *(đặt mật khẩu mạnh, ghi nhớ lại)*
4. Mục **Additional configuration → Initial database name**: nhập `comics_store`.
5. Tạo xong, vào tab **Connectivity & security**, copy **Endpoint** (ví dụ: `komaverse-rds.xxxx.ap-northeast-1.rds.amazonaws.com`).
6. Trong **VPC Security Group** của RDS: mở cổng `3306` chỉ cho phép **Security Group của ECS Task** (không mở `0.0.0.0/0` ra Internet).

---

## Bước 3: Push ảnh lần đầu & Tạo ECS Task Definition + Service

1. Điền các giá trị thật (`<AWS_ACCOUNT_ID>`, `<AWS_REGION>`, `<RDS_ENDPOINT>`, mật khẩu RDS, `AUTH_SECRET`) vào file [task-definition.json](file:///d:/Word_space/AWS_DEV/Git-resource/Source-git-build/Webcommics-project/deploy/ecs/task-definition.json).
   *(Lưu ý: Nếu chạy trên AWS Console, nhớ đảm bảo đã có IAM Role `ecsTaskExecutionRole` với policy `AmazonECSTaskExecutionRolePolicy`)*.
2. Push 2 image lần đầu lên ECR từ máy có Docker hoặc qua Jenkins:
   ```bash
   AWS_ACCOUNT_ID=$(aws sts get-caller-identity --query Account --output text)
   AWS_REGION=ap-northeast-1
   ECR="${AWS_ACCOUNT_ID}.dkr.ecr.${AWS_REGION}.amazonaws.com"

   aws ecr get-login-password --region $AWS_REGION | docker login --username AWS --password-stdin $ECR

   docker build -t $ECR/komaverse-backend:latest ./backend
   docker push $ECR/komaverse-backend:latest

   docker build -t $ECR/komaverse-frontend:latest ./frontend
   docker push $ECR/komaverse-frontend:latest
   ```
3. Đăng ký Task Definition:
   ```bash
   aws ecs register-task-definition --region ap-northeast-1 --cli-input-json file://deploy/ecs/task-definition.json
   ```
4. Tạo **Application Load Balancer (ALB)** trên **EC2 → Load Balancers** (lắng nghe cổng `80` / `443`), trỏ Target Group (kiểu `IP`, cổng `80`, Health check path `/api/health`) về ECS.
5. Vào **ECS → Clusters → `komaverse-cluster` → Services → Create**:
   - Launch type: **FARGATE**
   - Task Definition: **`komaverse-task`**
   - Service name: **`komaverse-service`**
   - Desired tasks: **`1`** (hoặc `2` để chạy song song chịu tải cao)
   - Load Balancing: Chọn **Application Load Balancer** vừa tạo, gắn vào container `frontend:80`.

> **Lưu ý về ảnh upload bởi Admin:** ECS Fargate có ổ đĩa tạm, nên nếu Admin upload ảnh bìa mới trên production, hãy gắn thêm **Amazon EFS** vào `/app/uploads` trong Task Definition (hoặc chuyển hàm upload sang **Amazon S3**) để ảnh không bị mất khi Task khởi động lại.

---

## Bước 4: Cấu hình Jenkins CI/CD tự động bằng `Jenkinsfile`

Dự án đã có sẵn file [Jenkinsfile](file:///d:/Word_space/AWS_DEV/Git-resource/Source-git-build/Webcommics-project/Jenkinsfile) ở thư mục gốc.

### 4.1. Chuẩn bị trên máy chạy Jenkins (EC2 Ubuntu)
- Cài đặt các công cụ: `docker` (nhớ thêm user `jenkins` vào nhóm docker: `sudo usermod -aG docker jenkins && sudo systemctl restart jenkins`), `aws` (AWS CLI v2), `python3`, `mvn` (Maven + Java 21), `node` + `npm` (Node 22).
- Gắn **IAM Role** cho EC2 Jenkins với các quyền tối thiểu:
  - `AmazonEC2ContainerRegistryPowerUser` (để login, build & push image lên ECR)
  - `AmazonECS_FullAccess` (hoặc policy `ecs:DescribeTaskDefinition`, `ecs:RegisterTaskDefinition`, `ecs:UpdateService`, `ecs:DescribeServices`, `iam:PassRole` cho `ecsTaskExecutionRole`)
- *(Nếu Jenkins không chạy trên EC2 AWS, hãy tạo Jenkins Credentials kiểu Secret Text cho `AWS_ACCESS_KEY_ID` và `AWS_SECRET_ACCESS_KEY` rồi bỏ comment 2 dòng trong `environment {}` của [Jenkinsfile](file:///d:/Word_space/AWS_DEV/Git-resource/Source-git-build/Webcommics-project/Jenkinsfile)).*

### 4.2. Tạo Pipeline Job trên giao diện Jenkins
1. Mở Jenkins → **New Item** → Đặt tên `komaverse-comics-cicd` → chọn **Pipeline** → **OK**.
2. Mục **Build Triggers**: Tích chọn **GitHub hook trigger for GITScm polling** (để mỗi lần `git push` lên GitHub là Jenkins tự chạy).
3. Mục **Pipeline**:
   - Definition: **Pipeline script from SCM**
   - SCM: **Git** → nhập link Repository GitHub của bạn
   - Branch Specifier: `*/main`
   - Script Path: `Jenkinsfile`
4. Bấm **Save**, rồi bấm **Build Now** để chạy thử Pipeline đầu tiên!

### 4.3. Kết nối GitHub Webhook (Tự động chạy khi push code)
1. Vào Repo GitHub → **Settings → Webhooks → Add webhook**.
2. **Payload URL**: `http://<IP_HOAC_DOMAIN_JENKINS>:8080/github-webhook/`
3. **Content type**: `application/json` → chọn **Just the push event** → **Add webhook**.

Từ đây, mỗi lần bạn sửa code và `git push`, Jenkins sẽ tự động:
**Kiểm tra Test → Build Docker Image → Đẩy lên ECR → Cập nhật ECS Service không gián đoạn!**
