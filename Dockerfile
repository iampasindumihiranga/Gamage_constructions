# -------------------------------------------------------------
# Stage 1: Build the Spring Boot Backend from Repo Root
# -------------------------------------------------------------
FROM maven:3.9.6-eclipse-temurin-21-alpine AS builder
WORKDIR /workspace

# Copy Maven POMs
COPY pom.xml .
COPY backend/pom.xml ./backend/
RUN mvn -f backend/pom.xml dependency:resolve -B || true

# Copy backend source code and package JAR
COPY backend/src ./backend/src
RUN mvn -f backend/pom.xml clean package -DskipTests -B

# -------------------------------------------------------------
# Stage 2: Production JRE 21 Runtime Image
# -------------------------------------------------------------
FROM eclipse-temurin:21-jre-alpine
WORKDIR /app

# Run as a non-privileged user for security
RUN addgroup -S spring && adduser -S spring -G spring
USER spring:spring

# Copy built JAR from builder stage
COPY --from=builder /workspace/backend/target/*.jar app.jar

# Render assigns port dynamically via $PORT
ENV PORT=8080
EXPOSE 8080

# Optimal JVM settings for Render free tier (512MB RAM)
ENTRYPOINT ["sh", "-c", "java -XX:+UseContainerSupport -XX:MaxRAMPercentage=75.0 -Dserver.port=${PORT:-8080} -Djava.security.egd=file:/dev/./urandom -jar app.jar"]
