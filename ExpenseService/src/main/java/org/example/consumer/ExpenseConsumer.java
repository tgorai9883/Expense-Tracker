package org.example.consumer;

import org.example.dto.ExpenseDto;
import org.example.service.ExpenseService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Service;

@Service
public class ExpenseConsumer {
    @Autowired
    private ExpenseService expenseService;

    @KafkaListener(topics = "${spring.kafka.topic-json.name}", groupId = "${spring.kafka.consumer.group-id}")
    public void listen(ExpenseDto expenseDto) {
        try {
            //TODO: Make it transactional and check if duplicate event
            expenseService.createExpense(expenseDto);
        } catch (Exception e) {
            System.out.println("Exception in listening the event" + e.getMessage());
        }
    }
}
