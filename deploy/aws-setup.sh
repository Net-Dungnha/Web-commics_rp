#!/usr/bin/env bash
# ==============================================================================
# SCRIPT KHỞI TẠO HẠ TẦNG CƠ BẢN TRÊN AWS (CHẠY 1 LẦN ĐẦU TRÊN AWS CLOUDSHELL)
# Tạo sẵn:
#   1. 2 kho chứa ảnh trên Amazon ECR: komaverse-backend & komaverse-frontend
#   2. CloudWatch Log Group: /ecs/komaverse-comics
#   3. ECS Cluster: komaverse-cluster
# ==============================================================================

set -euo pipefail

AWS_REGION="${AWS_REGION:-ap-northeast-1}"
AWS_ACCOUNT_ID=$(aws sts get-caller-identity --query Account --output text)

echo ">>> Region: $AWS_REGION | Account: $AWS_ACCOUNT_ID"

echo "1) Tạo 2 ECR Repository..."
for repo in komaverse-backend komaverse-frontend; do
  aws ecr describe-repositories --repository-names "$repo" --region "$AWS_REGION" >/dev/null 2>&1 || \
    aws ecr create-repository \
      --repository-name "$repo" \
      --image-scanning-configuration scanOnPush=true \
      --region "$AWS_REGION"
done

echo "2) Tạo CloudWatch Log Group..."
aws logs create-log-group --log-group-name "/ecs/komaverse-comics" --region "$AWS_REGION" 2>/dev/null || true

echo "3) Tạo ECS Cluster..."
aws ecs create-cluster --cluster-name "komaverse-cluster" --region "$AWS_REGION"

echo "✅ Hoàn tất khởi tạo ECR, Log Group và ECS Cluster!"
echo "   - Backend ECR : ${AWS_ACCOUNT_ID}.dkr.ecr.${AWS_REGION}.amazonaws.com/komaverse-backend"
echo "   - Frontend ECR: ${AWS_ACCOUNT_ID}.dkr.ecr.${AWS_REGION}.amazonaws.com/komaverse-frontend"
