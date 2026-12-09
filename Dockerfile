# Build the Vite frontend. The API is served by the Spring Boot app at /api,
# so the deployed browser app can use the same Render service and origin.
FROM node:22-alpine AS frontend-build
WORKDIR /frontend

COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci

COPY frontend/ ./
ARG VITE_API_BASE_URL=/api
ENV VITE_API_BASE_URL=${VITE_API_BASE_URL}
RUN npm run build

# Compile with the same Java major version configured in pom.xml.
FROM maven:3.9-eclipse-temurin-25 AS backend-build
WORKDIR /app

COPY pom.xml .
COPY .mvn .mvn
COPY mvnw .
RUN chmod +x mvnw && ./mvnw -B dependency:go-offline

COPY src ./src
COPY --from=frontend-build /frontend/dist ./src/main/resources/static
RUN ./mvnw -B clean package -DskipTests

FROM eclipse-temurin:25-jre
WORKDIR /app
COPY --from=backend-build /app/target/doctor-appointment-backend-*.jar app.jar

EXPOSE 10000
CMD ["sh", "-c", "exec java -Dserver.port=${PORT:-10000} -jar app.jar"]
