"""
Python ML Service Entry Point.
FastAPI server with health checks + Kafka consumer for chatbot processing.
"""
import os
import sys
import logging
import signal
from contextlib import asynccontextmanager

import google.generativeai as genai
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s | %(levelname)-8s | %(name)s | %(message)s",
    handlers=[logging.StreamHandler(sys.stdout)],
)
logger = logging.getLogger(__name__)

# Configure Gemini API
gemini_api_key = os.getenv("GEMINI_API_KEY")
if not gemini_api_key:
    logger.error("GEMINI_API_KEY environment variable is not set!")
    sys.exit(1)

genai.configure(api_key=gemini_api_key)
logger.info("Gemini API configured successfully.")

# Import after env setup
from agent_controller import AgentController
from kafka_consumer import KafkaService
from vector_store import build_vector_store, get_vector_store

# Global references for graceful shutdown
kafka_service = None


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application lifespan manager — startup and shutdown hooks."""
    global kafka_service

    logger.info("Starting Python ML Service...")

    # Build vector store for RAG
    try:
        logger.info("Building/loading vector store...")
        vector_store = build_vector_store()
        logger.info("Vector store ready.")
    except Exception as e:
        logger.error(f"Failed to build vector store: {e}")
        vector_store = None

    # Initialize agent controller
    agent_controller = AgentController(vector_store=vector_store)
    app.state.agent_controller = agent_controller

    # Start Kafka consumer only if enabled
    use_kafka = os.getenv("USE_KAFKA", "true").lower() == "true"
    if use_kafka:
        kafka_bootstrap = os.getenv("KAFKA_BOOTSTRAP_SERVERS", "kafka:9092")
        kafka_service = KafkaService(
            agent_controller=agent_controller,
            bootstrap_servers=kafka_bootstrap,
        )
        kafka_service.start()
        app.state.kafka_service = kafka_service
        logger.info("Kafka consumer service started.")
    else:
        logger.info("Kafka is disabled (USE_KAFKA=false). Operating in direct HTTP mode.")

    logger.info("Python ML Service started successfully.")

    yield

    # Shutdown
    logger.info("Shutting down Python ML Service...")
    if kafka_service:
        kafka_service.stop()
    logger.info("Python ML Service shut down.")


# Create FastAPI app
app = FastAPI(
    title="Coffee Shop AI Service",
    description="AI-powered chatbot service for Merry's Way Coffee Shop",
    version="1.0.0",
    lifespan=lifespan,
)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
async def health_check():
    """Health check endpoint for monitoring."""
    return {
        "status": "healthy",
        "service": "python-ml-service",
        "model": os.getenv("GEMINI_MODEL_NAME", "gemini-2.0-flash"),
    }


@app.get("/ready")
async def readiness_check():
    """Readiness check — ensures all components are initialized."""
    use_kafka = os.getenv("USE_KAFKA", "false").lower() == "true"
    kafka_running = hasattr(app.state, "kafka_service") and app.state.kafka_service._running
    agent_ready = hasattr(app.state, "agent_controller")

    is_ready = agent_ready and (not use_kafka or kafka_running)
    return {
        "status": "ready" if is_ready else "not_ready",
        "kafka_enabled": use_kafka,
        "kafka_connected": kafka_running if use_kafka else False,
        "agent_controller_initialized": agent_ready,
    }


@app.post("/api/chat")
async def chat_endpoint(payload: dict):
    """Direct HTTP endpoint for chatbot processing (fallback when Kafka is disabled)."""
    try:
        correlation_id = payload.get("correlationId", "direct")
        session_id = payload.get("sessionId", "direct")
        messages = payload.get("messages", [])
        
        logger.info(f"Direct HTTP Request - correlationId: {correlation_id}, sessionId: {session_id}")
        
        # Process using the agent controller
        agent_controller = app.state.agent_controller
        response = agent_controller.get_response(messages)
        
        return {
            "correlationId": correlation_id,
            "sessionId": session_id,
            "response": response,
            "status": "success",
        }
    except Exception as e:
        logger.error(f"Error in direct HTTP chat: {e}", exc_info=True)
        return {
            "correlationId": payload.get("correlationId", "direct"),
            "sessionId": payload.get("sessionId", "direct"),
            "response": {
                "role": "assistant",
                "content": "I'm sorry, something went wrong. Please try again.",
                "memory": {"agent": "error"},
            },
            "status": "error",
            "error": str(e),
        }


# Graceful shutdown handler
def signal_handler(sig, frame):
    logger.info(f"Received signal {sig}, shutting down...")
    if kafka_service:
        kafka_service.stop()
    sys.exit(0)


signal.signal(signal.SIGTERM, signal_handler)
signal.signal(signal.SIGINT, signal_handler)


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        "main:app",
        host="0.0.0.0",
        port=8000,
        reload=False,
        log_level="info",
    )
