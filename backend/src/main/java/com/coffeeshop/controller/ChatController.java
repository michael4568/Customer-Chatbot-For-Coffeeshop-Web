package com.coffeeshop.controller;

import com.coffeeshop.model.ChatRequest;
import com.coffeeshop.service.ChatService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/chat")
@RequiredArgsConstructor
@Slf4j
@Tag(name = "Chat", description = "Chatbot Communication APIs")
public class ChatController {

    private final ChatService chatService;

    @PostMapping
    @Operation(summary = "Send a chat message",
            description = "Sends a chat message to the AI chatbot via Kafka. Response is delivered via WebSocket.")
    public ResponseEntity<Map<String, String>> sendMessage(@Valid @RequestBody ChatRequest chatRequest) {
        log.info("Received chat request - sessionId: {}", chatRequest.getSessionId());

        String correlationId = chatService.sendChatRequest(
                chatRequest.getMessages(),
                chatRequest.getSessionId()
        );

        return ResponseEntity.ok(Map.of(
                "correlationId", correlationId,
                "status", "processing",
                "message", "Your message is being processed. Response will be sent via WebSocket."
        ));
    }
}
