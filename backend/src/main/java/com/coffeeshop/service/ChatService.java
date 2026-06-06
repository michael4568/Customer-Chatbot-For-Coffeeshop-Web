package com.coffeeshop.service;

import com.coffeeshop.model.ChatMessage;
import com.coffeeshop.model.ChatResponse;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

@Service
@Slf4j
public class ChatService {

    private final KafkaTemplate<String, String> kafkaTemplate;
    private final SimpMessagingTemplate messagingTemplate;
    private final ObjectMapper objectMapper;
    private final RestTemplate restTemplate;
    private final ExecutorService executorService;

    @Value("${app.use-kafka:false}")
    private boolean useKafka;

    @Value("${app.python-service-url:http://localhost:8000}")
    private String pythonServiceUrl;

    // Track pending requests for timeout handling
    private final ConcurrentHashMap<String, Long> pendingRequests = new ConcurrentHashMap<>();

    private static final String REQUEST_TOPIC = "chatbot-request";
    private static final String RESPONSE_TOPIC = "chatbot-response";
    private static final long REQUEST_TIMEOUT_MS = 30_000;

    public ChatService(ObjectProvider<KafkaTemplate<String, String>> kafkaTemplateProvider,
                       SimpMessagingTemplate messagingTemplate,
                       ObjectMapper objectMapper) {
        this.kafkaTemplate = kafkaTemplateProvider.getIfAvailable();
        this.messagingTemplate = messagingTemplate;
        this.objectMapper = objectMapper;
        this.restTemplate = new RestTemplate();
        this.executorService = Executors.newCachedThreadPool();
    }

    /**
     * Send a chat request to Kafka for processing by the Python ML service,
     * or fallback to direct HTTP if Kafka is disabled.
     *
     * @param messages  Conversation history
     * @param sessionId WebSocket session ID
     * @return correlation ID for tracking
     */
    public String sendChatRequest(List<ChatMessage> messages, String sessionId) {
        String correlationId = UUID.randomUUID().toString();

        if (useKafka && kafkaTemplate != null) {
            try {
                Map<String, Object> kafkaMessage = Map.of(
                        "correlationId", correlationId,
                        "sessionId", sessionId,
                        "messages", messages
                );

                String messageJson = objectMapper.writeValueAsString(kafkaMessage);

                kafkaTemplate.send(REQUEST_TOPIC, correlationId, messageJson)
                        .whenComplete((result, ex) -> {
                            if (ex != null) {
                                log.error("Failed to send message to Kafka: {}", ex.getMessage());
                                sendErrorToClient(sessionId, correlationId,
                                        "Failed to process your request. Please try again.");
                            } else {
                                log.info("Message sent to Kafka - correlationId: {}, partition: {}",
                                        correlationId, result.getRecordMetadata().partition());
                            }
                        });

                pendingRequests.put(correlationId, System.currentTimeMillis());
                log.info("Chat request queued - correlationId: {}, sessionId: {}", correlationId, sessionId);

            } catch (JsonProcessingException e) {
                log.error("Failed to serialize chat message: {}", e.getMessage());
                throw new RuntimeException("Failed to process chat request", e);
            }
        } else {
            log.info("Direct HTTP mode: sending chat request to Python service - sessionId: {}", sessionId);
            executorService.submit(() -> {
                try {
                    Map<String, Object> payload = Map.of(
                            "correlationId", correlationId,
                            "sessionId", sessionId,
                            "messages", messages
                    );
                    
                    String targetUrl = pythonServiceUrl + "/api/chat";
                    log.info("Posting request to URL: {}", targetUrl);
                    String rawResponse = restTemplate.postForObject(targetUrl, payload, String.class);
                    log.info("Received raw HTTP response: {}", rawResponse);
                    
                    ChatResponse response = objectMapper.readValue(rawResponse, ChatResponse.class);
                    
                    messagingTemplate.convertAndSend(
                            "/topic/chat/" + sessionId,
                            response
                    );
                    log.info("Direct HTTP response forwarded to WebSocket - sessionId: {}", sessionId);
                } catch (Exception e) {
                    log.error("Error in direct HTTP communication: {}", e.getMessage(), e);
                    sendErrorToClient(sessionId, correlationId, "Failed to connect to AI service.");
                }
            });
        }

        return correlationId;
    }

    /**
     * Kafka listener for chatbot responses from the Python ML service.
     */
    @KafkaListener(topics = RESPONSE_TOPIC, groupId = "java-backend-service", autoStartup = "${app.use-kafka:true}")
    public void handleChatResponse(String message) {
        try {
            ChatResponse response = objectMapper.readValue(message, ChatResponse.class);
            String correlationId = response.getCorrelationId();
            String sessionId = response.getSessionId();

            log.info("Received response from Python service - correlationId: {}, sessionId: {}",
                    correlationId, sessionId);

            // Remove from pending
            pendingRequests.remove(correlationId);

            // Send to WebSocket client
            messagingTemplate.convertAndSend(
                    "/topic/chat/" + sessionId,
                    response
            );

            log.info("Response forwarded to WebSocket - sessionId: {}", sessionId);

        } catch (JsonProcessingException e) {
            log.error("Failed to deserialize Kafka response: {}", e.getMessage());
        }
    }

    /**
     * Send an error message to the client via WebSocket.
     */
    private void sendErrorToClient(String sessionId, String correlationId, String errorMessage) {
        ChatResponse errorResponse = new ChatResponse();
        errorResponse.setCorrelationId(correlationId);
        errorResponse.setSessionId(sessionId);
        errorResponse.setStatus("error");
        errorResponse.setError(errorMessage);

        ChatMessage errorMsg = new ChatMessage();
        errorMsg.setRole("assistant");
        errorMsg.setContent(errorMessage);
        errorResponse.setResponse(errorMsg);

        messagingTemplate.convertAndSend("/topic/chat/" + sessionId, errorResponse);
    }
}
