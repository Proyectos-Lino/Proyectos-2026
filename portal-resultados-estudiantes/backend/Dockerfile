# syntax=docker/dockerfile:1
FROM maven:3.9-eclipse-temurin-21 AS build
WORKDIR /workspace
ENV MAVEN_OPTS="-Xmx384m -XX:+UseSerialGC -XX:ActiveProcessorCount=2"
COPY pom.xml .
COPY src/main ./src/main
RUN --mount=type=cache,target=/root/.m2 mvn -ntp -B -Dmaven.test.skip=true package

FROM eclipse-temurin:21-jre-alpine
RUN addgroup -S portal && adduser -S -G portal portal
WORKDIR /app
COPY --from=build --chown=portal:portal /workspace/target/resultados-1.0.0.jar /app/portal.jar
ENV JAVA_TOOL_OPTIONS="-Xms48m -Xmx256m -XX:+UseSerialGC -XX:ActiveProcessorCount=2"
USER portal
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=4s --start-period=45s --retries=3 \
  CMD wget -q -O /dev/null http://127.0.0.1:8080/actuator/health || exit 1
ENTRYPOINT ["java", "-jar", "/app/portal.jar"]
