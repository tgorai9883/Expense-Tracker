FROM openjdk:21

WORKDIR /app

COPY build/libs/UserService-0.0.1-SNAPSHOT.jar /app/userservice-0.0.1-SNAPSHOT.jar

EXPOSE 9810

ENTRYPOINT ["java", "-jar", "/app/userservice-0.0.1-SNAPSHOT.jar"]