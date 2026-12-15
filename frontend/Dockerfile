# ==============================================================================
# DOCKERFILE CHO FRONTEND (REACT NATIVE WEB -> NGINX)
# ==============================================================================

# --- GIAI ĐOẠN 1: Dùng Node.js để xuất (export) app React Native thành bản Web tĩnh ---
FROM node:22-alpine AS build

WORKDIR /app

# Cài đặt thư viện từ package.json
COPY package*.json ./
RUN npm ci || npm install

# Copy mã nguồn React Native và build ra thư mục /app/dist
COPY . .
RUN npx expo export --platform web


# --- GIAI ĐOẠN 2: Dùng Nginx siêu nhẹ để phục vụ trang Web ở cổng 80 ---
FROM nginx:1.27-alpine

# Mặc định dùng tên service "backend" của Docker Compose; trên AWS ECS sẽ truyền BACKEND_URL=http://127.0.0.1:8080
ENV BACKEND_URL=http://backend:8080

# Đặt vào thư mục templates để Nginx tự động thay thế ${BACKEND_URL} khi khởi động
COPY nginx.conf /etc/nginx/templates/default.conf.template

# Copy bản web đã build ở Giai đoạn 1 vào thư mục phục vụ của Nginx
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
