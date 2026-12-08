FROM docker.io/library/eclipse-temurin:21-jdk-alpine AS build
WORKDIR /app

RUN apk add --no-cache unzip

COPY mvnw pom.xml ./
COPY .mvn .mvn
COPY skillhub-app/pom.xml skillhub-app/
COPY skillhub-auth/pom.xml skillhub-auth/
COPY skillhub-domain/pom.xml skillhub-domain/
COPY skillhub-github-sync/pom.xml skillhub-github-sync/
COPY skillhub-infra/pom.xml skillhub-infra/
COPY skillhub-notification/pom.xml skillhub-notification/
COPY skillhub-search/pom.xml skillhub-search/
COPY skillhub-storage/pom.xml skillhub-storage/
RUN --mount=type=cache,target=/root/.m2 \
    ./mvnw -q -B -pl skillhub-app -am dependency:go-offline -Dmaven.test.skip=true

COPY . .
RUN --mount=type=cache,target=/root/.m2 \
    ./mvnw -q -B -T 1C -pl skillhub-app -am package -Dmaven.test.skip=true
RUN mkdir -p /app/layers && cd /app/layers && \
    java -Djarmode=layertools -jar /app/skillhub-app/target/skillhub-app-*.jar extract

FROM docker.io/library/eclipse-temurin:21-jre-alpine
RUN addgroup -S app && adduser -S app -G app
WORKDIR /app

COPY --from=build --chown=app:app /app/layers/dependencies/ ./
COPY --from=build --chown=app:app /app/layers/spring-boot-loader/ ./
COPY --from=build --chown=app:app /app/layers/snapshot-dependencies/ ./
COPY --from=build --chown=app:app /app/layers/application/ ./

RUN mkdir -p /var/lib/skillhub/storage && \
    chown -R app:app /var/lib/skillhub/storage
USER app

EXPOSE 8080
HEALTHCHECK --interval=10s --timeout=3s --start-period=90s --retries=12 \
  CMD wget -qO- http://127.0.0.1:8080/actuator/health || exit 1

ENTRYPOINT ["java", "-XX:MaxRAMPercentage=75.0", "org.springframework.boot.loader.launch.JarLauncher"]
