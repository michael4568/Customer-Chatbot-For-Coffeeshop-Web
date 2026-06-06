"""
Kafka consumer/producer for the Python ML service.
Listens on 'chatbot-request' topic, processes via AgentController,
and publishes responses to 'chatbot-response' topic.
"""
import json
import logging
import threading
import time
from confluent_kafka import Consumer, Producer, KafkaError, KafkaException

logger = logging.getLogger(__name__)


class KafkaService:
    def __init__(
        self,
        agent_controller,
        bootstrap_servers: str = "kafka:9092",
        request_topic: str = "chatbot-request",
        response_topic: str = "chatbot-response",
        group_id: str = "python-ml-service",
    ):
        self.agent_controller = agent_controller
        self.bootstrap_servers = bootstrap_servers
        self.request_topic = request_topic
        self.response_topic = response_topic
        self.group_id = group_id
        self._running = False
        self._thread = None

        # Producer config
        self.producer_config = {
            "bootstrap.servers": self.bootstrap_servers,
            "client.id": "python-ml-producer",
            "acks": "all",
            "retries": 3,
            "retry.backoff.ms": 1000,
        }

        # Consumer config
        self.consumer_config = {
            "bootstrap.servers": self.bootstrap_servers,
            "group.id": self.group_id,
            "auto.offset.reset": "latest",
            "enable.auto.commit": True,
            "session.timeout.ms": 30000,
            "heartbeat.interval.ms": 10000,
            "max.poll.interval.ms": 300000,
        }

    def _delivery_report(self, err, msg):
        """Kafka producer delivery callback."""
        if err is not None:
            logger.error(f"Message delivery failed: {err}")
        else:
            logger.info(
                f"Message delivered to {msg.topic()} [{msg.partition()}] @ offset {msg.offset()}"
            )

    def _process_message(self, message_value: dict) -> dict:
        """Process a single chat request through the agent pipeline."""
        try:
            correlation_id = message_value.get("correlationId", "unknown")
            session_id = message_value.get("sessionId", "unknown")
            messages = message_value.get("messages", [])

            logger.info(
                f"Processing request - correlationId: {correlation_id}, sessionId: {session_id}"
            )

            # Run through agent controller
            response = self.agent_controller.get_response(messages)

            return {
                "correlationId": correlation_id,
                "sessionId": session_id,
                "response": response,
                "status": "success",
            }

        except Exception as e:
            logger.error(f"Error processing message: {e}", exc_info=True)
            return {
                "correlationId": message_value.get("correlationId", "unknown"),
                "sessionId": message_value.get("sessionId", "unknown"),
                "response": {
                    "role": "assistant",
                    "content": "I'm sorry, something went wrong. Please try again.",
                    "memory": {"agent": "error"},
                },
                "status": "error",
                "error": str(e),
            }

    def _consumer_loop(self):
        """Main Kafka consumer loop running in a background thread."""
        consumer = None
        producer = None

        # Wait for Kafka to be ready with retries
        max_retries = 30
        for attempt in range(max_retries):
            try:
                consumer = Consumer(self.consumer_config)
                producer = Producer(self.producer_config)
                consumer.subscribe([self.request_topic])
                logger.info(
                    f"Kafka consumer connected, subscribed to '{self.request_topic}'"
                )
                break
            except Exception as e:
                logger.warning(
                    f"Kafka connection attempt {attempt + 1}/{max_retries} failed: {e}"
                )
                if attempt < max_retries - 1:
                    time.sleep(5)
                else:
                    logger.error("Failed to connect to Kafka after all retries")
                    return

        while self._running:
            try:
                msg = consumer.poll(timeout=1.0)

                if msg is None:
                    continue

                if msg.error():
                    if msg.error().code() == KafkaError._PARTITION_EOF:
                        continue
                    else:
                        logger.error(f"Consumer error: {msg.error()}")
                        continue

                # Parse message
                try:
                    message_value = json.loads(msg.value().decode("utf-8"))
                except json.JSONDecodeError as e:
                    logger.error(f"Failed to parse message: {e}")
                    continue

                # Process and produce response
                response = self._process_message(message_value)

                producer.produce(
                    self.response_topic,
                    key=response.get("correlationId", "").encode("utf-8"),
                    value=json.dumps(response).encode("utf-8"),
                    callback=self._delivery_report,
                )
                producer.flush(timeout=10)

            except Exception as e:
                logger.error(f"Error in consumer loop: {e}", exc_info=True)
                time.sleep(1)

        # Cleanup
        if consumer:
            consumer.close()
        logger.info("Kafka consumer stopped.")

    def start(self):
        """Start the Kafka consumer in a background thread."""
        if self._running:
            logger.warning("Kafka service is already running")
            return

        self._running = True
        self._thread = threading.Thread(target=self._consumer_loop, daemon=True)
        self._thread.start()
        logger.info("Kafka service started.")

    def stop(self):
        """Stop the Kafka consumer gracefully."""
        logger.info("Stopping Kafka service...")
        self._running = False
        if self._thread:
            self._thread.join(timeout=10)
        logger.info("Kafka service stopped.")
