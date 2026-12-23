FROM eclipse-temurin:25-jdk AS build
WORKDIR /workspace

COPY mvnw ./
COPY .mvn .mvn
COPY pom.xml ./
COPY archwright-engine/pom.xml archwright-engine/
COPY archwright-desktop/pom.xml archwright-desktop/
COPY archwright-api/pom.xml archwright-api/
RUN ./mvnw -B -q -pl archwright-api -am dependency:go-offline -DexcludeGroupIds=io.github.arthursouto

COPY archwright-engine/src archwright-engine/src
COPY archwright-api/src archwright-api/src
RUN ./mvnw -B -q -pl archwright-api -am -DskipTests package

FROM eclipse-temurin:25-jre
RUN useradd --system --uid 10001 --no-create-home archwright
WORKDIR /app
COPY --from=build /workspace/archwright-api/target/archwright-api.jar app.jar
USER archwright

ENV SPRING_PROFILES_ACTIVE=prod
ENV JAVA_OPTS="-XX:MaxRAMPercentage=50 -XX:+UseSerialGC -XX:TieredStopAtLevel=1 -Xss512k -XX:+ExitOnOutOfMemoryError"

EXPOSE 8080
ENTRYPOINT ["sh", "-c", "exec java $JAVA_OPTS -jar app.jar"]
