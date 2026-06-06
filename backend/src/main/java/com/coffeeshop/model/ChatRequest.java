package com.coffeeshop.model;

import jakarta.validation.constraints.NotEmpty;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;
import java.util.Map;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class ChatRequest {
    @NotEmpty(message = "Messages list cannot be empty")
    private List<ChatMessage> messages;

    private String sessionId;
}
