# ==============================================================================
# DOCKERFILE CHO BACKEND (JAVA SPRING BOOT)
# Sử dụng kỹ thuật Multi-stage build để file image cuối cùng gọn nhẹ nhất.
# ==============================================================================

# --- GIAI ĐOẠN 1: Dùng Maven để biên dịch code Java thành file .jar ---
FROM maven:3.9-eclipse-temurin-21-alpine AS build

WORKDIR /app

# Copy pom.xml trước và tải thư viện (tận dụng cache của Docker để lần sau build nhanh hơn)
COPY pom.xml .
RUN mvn dependency:go-offline -B

# Copy toàn bộ mã nguồn và ảnh bìa truyện rồi đóng gói thành file .jar
COPY src ./src
RUN mvn clean package -DskipTests -B


# --- GIAI ĐOẠN 2: Chỉ lấy Java Runtime (JRE) để chạy file .jar vừa tạo ---
FROM eclipse-temurin:21-jre-alpine

WORKDIR /app

# Copy file .jar từ giai đoạn 1 sang giai đoạn 2
COPY --from=build /app/target/*.jar app.jar

# Mở cổng 8080 cho ứng dụng Spring Boot
EXPOSE 8080

# Khởi chạy ứng dụng với profile "docker" (tự kết nối tới MySQL container)
ENTRYPOINT ["java", "-Dspring.profiles.active=docker", "-jar", "app.jar"]
