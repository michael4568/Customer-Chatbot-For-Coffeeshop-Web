package com.coffeeshop.model;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class ChatResponse {
    private String correlationId;
    private String sessionId;
    private ChatMessage response;
    private String status;
    private String error;
}
