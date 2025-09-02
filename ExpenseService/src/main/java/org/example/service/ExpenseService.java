package org.example.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.apache.logging.log4j.util.Strings;
import org.example.dto.ExpenseDto;
import org.example.entity.Expense;
import org.example.repository.ExpenseRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Objects;
import java.util.Optional;

@Service
public class ExpenseService {
    @Autowired
    private ExpenseRepository expenseRepository;

    private ObjectMapper objectMapper = new ObjectMapper();

    public ExpenseDto createExpense(ExpenseDto dto) {
    setCurrency(dto);

    Expense e = new Expense();
    e.setUserId(dto.getUserId());
    e.setAmount(dto.getAmount());
    e.setCurrency(dto.getCurrency());
    e.setMerchant(dto.getMerchant());

    e = expenseRepository.save(e);

    return ExpenseDto.builder()
            .externalId(e.getExternalId())
            .userId(e.getUserId())
            .amount(e.getAmount())
            .currency(e.getCurrency())
            .merchant(e.getMerchant())
            .createdAt(e.getCreatedAt())
            .build();
}

    public boolean updateExpense(ExpenseDto expenseDto) {
        Optional<Expense> expenseOptional = expenseRepository.findByUserIdAndExternalId(expenseDto.getUserId(), expenseDto.getExternalId());
        if(expenseOptional.isEmpty()) {
            return false;
        }
        Expense expense = expenseOptional.get();
        expense.setCurrency(Strings.isNotBlank(expenseDto.getCurrency()) ? expenseDto.getCurrency() : expense.getCurrency());
        expense.setMerchant(Strings.isNotBlank(expenseDto.getMerchant()) ? expenseDto.getMerchant() : expense.getMerchant());
        expense.setAmount(expenseDto.getAmount());
        expenseRepository.save(expense);
        return true;
    }

    public List<ExpenseDto> getAllExpenses(String userId) {
        List<Expense> expenses = expenseRepository.findByUserId(userId);
        return objectMapper.convertValue(expenses, new TypeReference<List<ExpenseDto>>() {});
    }

    private void setCurrency(ExpenseDto expenseDto) {
        if(Objects.isNull(expenseDto.getCurrency())) {
            expenseDto.setCurrency("INR");
        }
    }
}
