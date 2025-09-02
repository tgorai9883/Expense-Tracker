package org.example.Consumer;

import org.example.entity.UserInfoDto;
import org.example.service.UserService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Service;

@Service
public class AuthServiceConsumer {
    @Autowired
    private UserService userService;

    @KafkaListener(topics = "${spring.kafka.topic-json.name}", groupId = "${spring.kafka.consumer.group-id}")
    public void listen(UserInfoDto eventData) {
        try {
            userService.createOrUpdateUser(eventData);
        } catch (Exception e) {
            System.out.println("AuthServiceConsumer error while consuming kafka event: " + e.getMessage());
        }
    }
}
