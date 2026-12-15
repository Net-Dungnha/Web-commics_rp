// ==============================================================================
// JENKINSFILE — PIPELINE CI/CD TỰ ĐỘNG: GITHUB -> TEST -> ECR -> AMAZON ECS
//
// Mỗi khi bạn đẩy code (git push) lên nhánh main:
//   1. Jenkins tự kéo code mới nhất về
//   2. Chạy kiểm tra code (Maven test cho Backend + TypeScript check cho Frontend)
//   3. Đăng nhập vào kho ảnh Amazon ECR
//   4. Build Docker image cho Backend & Frontend rồi đẩy (push) lên ECR
//   5. Cập nhật Task Definition mới nhất trên Amazon ECS và triển khai không gián đoạn
//
// Yêu cầu trên máy Jenkins Agent:
//   - Đã cài: Docker, AWS CLI v2, Python 3, Java 21 + Maven, Node.js 22
//   - Đã gắn IAM Role cho EC2 Jenkins (hoặc tạo Jenkins Credential kiểu "AWS Credentials"
//     với ID là 'aws-komaverse-creds') có quyền ECR + ECS.
// ==============================================================================

pipeline {
    agent any

    // Các tham số có thể tùy chỉnh nhanh khi bấm "Build with Parameters" trên Jenkins
    parameters {
        string(name: 'AWS_REGION', defaultValue: 'ap-northeast-1', description: 'Region AWS chứa ECR & ECS (VD: ap-northeast-1 hoặc ap-southeast-1)')
        string(name: 'ECS_CLUSTER', defaultValue: 'komaverse-cluster', description: 'Tên ECS Cluster trên AWS')
        string(name: 'ECS_SERVICE', defaultValue: 'komaverse-service', description: 'Tên ECS Service trên AWS')
        string(name: 'ECS_TASK_FAMILY', defaultValue: 'komaverse-task', description: 'Tên Task Definition Family trên AWS')
        booleanParam(name: 'SKIP_TESTS', defaultValue: false, description: 'Bỏ qua bước chạy unit test nếu muốn deploy gấp')
    }

    environment {
        // Tên 2 kho chứa Docker image trên Amazon ECR
        ECR_BACKEND_REPO  = 'komaverse-backend'
        ECR_FRONTEND_REPO = 'komaverse-frontend'
        IMAGE_TAG         = "v${env.BUILD_NUMBER}"

        // Nếu dùng Credential AWS lưu trong Jenkins (Manage Jenkins -> Credentials)
        // thì bỏ comment 2 dòng dưới và thay bằng ID credential của bạn;
        // còn nếu Jenkins chạy trên EC2 đã gắn IAM Role thì Jenkins tự dùng IAM Role đó.
        // AWS_ACCESS_KEY_ID     = credentials('aws-access-key-id')
        // AWS_SECRET_ACCESS_KEY = credentials('aws-secret-access-key')
    }

    options {
        // Giữ tối đa 15 lịch sử build gần nhất cho gọn ổ cứng Jenkins
        buildDiscarder(logRotator(numToKeepStr: '15'))
        // Tự hủy build nếu bị treo quá 25 phút
        timeout(time: 25, unit: 'MINUTES')
        timestamps()
    }

    stages {
        // ----------------------------------------------------------------------
        // BƯỚC 1: LẤY MÃ NGUỒN MỚI NHẤT TỪ GIT
        // ----------------------------------------------------------------------
        stage('1. Checkout Code') {
            steps {
                checkout scm
                sh 'git log -1 --oneline'
            }
        }

        // ----------------------------------------------------------------------
        // BƯỚC 2: KIỂM TRA CODE BACKEND & FRONTEND SONG SONG
        // Nếu test lỗi, pipeline sẽ dừng ngay để không đẩy code lỗi lên production!
        // ----------------------------------------------------------------------
        stage('2. Test & TypeCheck') {
            when {
                expression { return !params.SKIP_TESTS }
            }
            parallel {
                stage('Backend Maven Test') {
                    steps {
                        dir('backend') {
                            sh 'mvn test -B'
                        }
                    }
                }
                stage('Frontend TypeScript Check') {
                    steps {
                        dir('frontend') {
                            sh 'npm ci && npx tsc --noEmit'
                        }
                    }
                }
            }
        }

        // ----------------------------------------------------------------------
        // BƯỚC 3: LẤY AWS ACCOUNT ID & ĐĂNG NHẬP VÀO AMAZON ECR
        // ----------------------------------------------------------------------
        stage('3. Login Amazon ECR') {
            steps {
                script {
                    env.AWS_ACCOUNT_ID = sh(
                        script: 'aws sts get-caller-identity --query Account --output text',
                        returnStdout: true
                    ).trim()
                    env.ECR_REGISTRY = "${env.AWS_ACCOUNT_ID}.dkr.ecr.${params.AWS_REGION}.amazonaws.com"
                }
                sh """
                    echo "Đang đăng nhập ECR: ${ECR_REGISTRY}"
                    aws ecr get-login-password --region ${params.AWS_REGION} | \
                        docker login --username AWS --password-stdin ${ECR_REGISTRY}
                """
            }
        }

        // ----------------------------------------------------------------------
        // BƯỚC 4: BUILD DOCKER IMAGE & ĐẨY LÊN AMAZON ECR SONG SONG
        // Mỗi image gắn 2 tag: :v<số_build> (để truy vết) và :latest
        // ----------------------------------------------------------------------
        stage('4. Build & Push to ECR') {
            parallel {
                stage('Push Backend Image') {
                    steps {
                        dir('backend') {
                            sh """
                                docker build -t ${ECR_REGISTRY}/${ECR_BACKEND_REPO}:${IMAGE_TAG} \
                                             -t ${ECR_REGISTRY}/${ECR_BACKEND_REPO}:latest .
                                docker push ${ECR_REGISTRY}/${ECR_BACKEND_REPO}:${IMAGE_TAG}
                                docker push ${ECR_REGISTRY}/${ECR_BACKEND_REPO}:latest
                            """
                        }
                    }
                }
                stage('Push Frontend Image') {
                    steps {
                        dir('frontend') {
                            sh """
                                docker build -t ${ECR_REGISTRY}/${ECR_FRONTEND_REPO}:${IMAGE_TAG} \
                                             -t ${ECR_REGISTRY}/${ECR_FRONTEND_REPO}:latest .
                                docker push ${ECR_REGISTRY}/${ECR_FRONTEND_REPO}:${IMAGE_TAG}
                                docker push ${ECR_REGISTRY}/${ECR_FRONTEND_REPO}:latest
                            """
                        }
                    }
                }
            }
        }

        // ----------------------------------------------------------------------
        // BƯỚC 5: CẬP NHẬT TASK DEFINITION & DEPLOY LÊN AMAZON ECS (FARGATE)
        // ----------------------------------------------------------------------
        stage('5. Deploy to Amazon ECS') {
            steps {
                sh """
                    echo "1) Lấy Task Definition hiện tại của ${params.ECS_TASK_FAMILY}..."
                    aws ecs describe-task-definition \
                        --task-definition ${params.ECS_TASK_FAMILY} \
                        --region ${params.AWS_REGION} \
                        --query 'taskDefinition' > current-taskdef.json

                    echo "2) Cập nhật image mới (:v${BUILD_NUMBER}) cho container backend & frontend..."
                    python3 - <<'PYEOF'
import json

with open("current-taskdef.json", "r") as f:
    td = json.load(f)

be_img = "${ECR_REGISTRY}/${ECR_BACKEND_REPO}:${IMAGE_TAG}"
fe_img = "${ECR_REGISTRY}/${ECR_FRONTEND_REPO}:${IMAGE_TAG}"

for c in td.get("containerDefinitions", []):
    if c.get("name") == "backend":
        c["image"] = be_img
    elif c.get("name") == "frontend":
        c["image"] = fe_img

# Xóa các trường chỉ-đọc do AWS sinh ra trước khi đăng ký phiên bản mới
for k in [
    "taskDefinitionArn", "revision", "status",
    "requiresAttributes", "compatibilities",
    "registeredAt", "registeredBy"
]:
    td.pop(k, None)

with open("new-taskdef.json", "w") as f:
    json.dump(td, f, indent=2)
PYEOF

                    echo "3) Đăng ký Task Definition revision mới..."
                    NEW_TASK_ARN=\$(aws ecs register-task-definition \
                        --region ${params.AWS_REGION} \
                        --cli-input-json file://new-taskdef.json \
                        --query 'taskDefinition.taskDefinitionArn' \
                        --output text)
                    echo "Đã tạo Task Definition mới: \$NEW_TASK_ARN"

                    echo "4) Cập nhật ECS Service ${params.ECS_SERVICE}..."
                    aws ecs update-service \
                        --region ${params.AWS_REGION} \
                        --cluster ${params.ECS_CLUSTER} \
                        --service ${params.ECS_SERVICE} \
                        --task-definition "\$NEW_TASK_ARN" \
                        --force-new-deployment

                    echo "5) Chờ ECS chuyển lưu lượng sang phiên bản mới ổn định..."
                    aws ecs wait services-stable \
                        --region ${params.AWS_REGION} \
                        --cluster ${params.ECS_CLUSTER} \
                        --services ${params.ECS_SERVICE}
                """
            }
        }
    }

    post {
        always {
            // Dọn dẹp file tạm & image cũ trên máy Jenkins cho nhẹ ổ đĩa
            script {
                sh 'rm -f current-taskdef.json new-taskdef.json'
                if (env.ECR_REGISTRY) {
                    sh """
                        docker rmi ${ECR_REGISTRY}/${ECR_BACKEND_REPO}:${IMAGE_TAG} || true
                        docker rmi ${ECR_REGISTRY}/${ECR_FRONTEND_REPO}:${IMAGE_TAG} || true
                    """
                }
            }
        }
        success {
            echo "🎉 DEPLOY THÀNH CÔNG LÊN AMAZON ECS (Phiên bản ${IMAGE_TAG})!"
        }
        failure {
            echo "❌ PIPELINE THẤT BẠI! Vui lòng kiểm tra log ở bước bị đỏ để xử lý."
        }
    }
}
