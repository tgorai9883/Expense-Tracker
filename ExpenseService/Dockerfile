FROM openjdk:21

WORKDIR /app

COPY build/libs/ExpenseService-0.0.1-SNAPSHOT.jar /app/ExpenseService-0.0.1-SNAPSHOT.jar

EXPOSE 9820

ENTRYPOINT ["java", "-jar", "/app/ExpenseService-0.0.1-SNAPSHOT.jar"]