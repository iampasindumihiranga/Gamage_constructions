# -------------------------------------------------------------
# Stage 1: Build the Spring Boot Application with Maven & JDK 21
# -------------------------------------------------------------
FROM maven:3.9.6-eclipse-temurin-21-alpine AS builder
WORKDIR /build

# Copy Maven descriptor and resolve dependencies to leverage layer caching
COPY pom.xml .
RUN mvn dependency:resolve -B || true

# Copy source code and build the executable fat JAR
COPY src ./src
RUN mvn clean package -DskipTests -B

# -------------------------------------------------------------
# Stage 2: Production JRE 21 Runtime Image
# -------------------------------------------------------------
FROM eclipse-temurin:21-jre-alpine
WORKDIR /app

# Run as a non-privileged user for security
RUN addgroup -S spring && adduser -S spring -G spring
USER spring:spring

# Copy built JAR from builder stage
COPY --from=builder /build/target/*.jar app.jar

# Render dynamically sets $PORT (e.g. 10000). Spring Boot binds to ${PORT:8080}
ENV PORT=8080
EXPOSE 8080

# Optimal JVM settings for Render free tier (512MB RAM)
ENTRYPOINT ["sh", "-c", "java -XX:+UseContainerSupport -XX:MaxRAMPercentage=75.0 -Dserver.port=${PORT:-8080} -Djava.security.egd=file:/dev/./urandom -jar app.jar"]
