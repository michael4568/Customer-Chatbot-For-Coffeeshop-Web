# ☕ Merry's Way — Enterprise Multi-Agent AI Coffee Shop Chatbot

Merry's Way is a production-grade, event-driven web application featuring a multi-agent AI customer service chatbot. The system is designed with a modern microservices architecture comprising a **React (Vite) Frontend**, a **Java Spring Boot Backend**, a **Python FastAPI ML Service**, and an **Apache Kafka** event stream to handle real-time customer orders, inquiries, and recommendations.

---

## 📸 Application Showcase

Here is a visual overview of the Merry's Way customer journey:

| 🏠 Landing Page | 🛍️ Home Menu |
| :---: | :---: |
| ![Landing Page](images/landing_page.png)<br>*Modern, premium glassmorphism landing interface* | ![Home Menu](images/home_page.png)<br>*Responsive grid menu showing categories and floating assistant button* |

| 💬 Interactive Ordering | 💡 Personalized Recommendations |
| :---: | :---: |
| ![Interactive Ordering](images/order_taking.png)<br>*Chatbot guiding the order capture and upselling items* | ![Personalized Recommendations](images/recommendations.png)<br>*AI assistant suggesting menu pairings based on context* |

---

## 🏗️ System Architecture

The project leverages an asynchronous, event-driven microservices pattern. This decouples the core business logic from computationally heavy LLM tasks and ensures high throughput and low user latency.

![System Architecture](images/system_architecture.png)

### Communication Flow
1. **Client Interface:** The **React** frontend opens a bi-directional persistent **STOMP WebSocket** connection (over SockJS) to the Java backend.
2. **State & Database:** REST endpoints handle product listings and checkout procedures, storing the application state in an **H2 Database** (PostgreSQL-compatible JPA).
3. **Asynchronous Messaging:** Chat messages are sent to the Spring Boot backend via WebSockets, which instantly publishes them to an **Apache Kafka** topic (`chatbot-request`).
4. **Machine Learning Pipeline:** The **Python ML Service** acts as a Kafka consumer, processing requests through a multi-agent LLM pipeline, and publishing responses back to a `chatbot-response` topic.
5. **Real-time Push:** Spring Boot listens to the response topic and immediately pushes the result down the user's active WebSocket connection.

---

## 🤖 The Multi-Agent AI Pipeline

The Python ML service coordinates a chain of specialized agents powered by **Gemini 3.5 Flash** to achieve high accuracy and guardrails:

```mermaid
graph TD
    User([User Message]) --> Guard[1. Guard Agent]
    Guard -- Safe & Relevant? --> Classify[2. Classification Agent]
    Guard -- Harmful/Irrelevant --> Blocked[Return Block Response]
    
    Classify -- Details/Q&A --> Details[3. Details Agent <br> RAG + ChromaDB]
    Classify -- Ordering --> Order[4. Order Taking Agent <br> Chain-of-Thought]
    Classify -- Recommendation --> Recs[5. Recommendation Agent <br> Apriori / Popularity]
    
    Details --> Respond([Send Agent Response])
    Order --> Respond
    Recs --> Respond
```

### 1. 🛡️ Guard Agent
Acts as the first line of defense. It analyzes the user's input to determine if it is relevant to the coffee shop (menu items, working hours, ordering, recommendations). Irrelevant queries are politely blocked.

### 2. 🔀 Classification Agent
Routes allowed queries to the target specialized agent. It acts as an orchestrator, returning a structured decision (`details_agent`, `order_taking_agent`, or `recommendation_agent`).

### 3. 🔍 Details Agent (RAG)
Handles customer queries regarding coffee shop location, hours, menu details, or allergens. It converts the user's query into a vector embedding (`models/gemini-embedding-001`) and queries a local **ChromaDB Vector Store** to retrieve the most relevant context before answering.

### 4. 📝 Order Taking Agent
Guides the user step-by-step through order placement. It parses items, quantities, and sizes, validates them against the active database, computes the running total, and maintains the customer's cart state using structured JSON formats verified by an LLM-based double-check routine.

### 5. 💡 Recommendation Agent
Implements a hybrid recommendation engine:
* **Apriori Association Rules (Market Basket Analysis):** Suggests items frequently bought together with the customer's current cart items.
* **Popularity-based Fallback:** If there is no historical correlation, it suggests top-rated items in the requested category.

---

## 🛠️ Technology Stack

| Service | Technology / Framework | Port | Purpose |
|:---|:---|:---|:---|
| **Frontend** | React, Vite, CSS (Glassmorphism, Dark mode) | `3000` | Responsive customer UI & real-time chat interface |
| **Backend** | Java Spring Boot 3.2, Spring Data JPA, Spring WebSocket | `8080` | Business logic, Product/Cart REST endpoints, STOMP broker |
| **ML Service** | Python FastAPI, Confluent Kafka Python, ChromaDB | `8000` | Asynchronous multi-agent pipeline & RAG retrieval |
| **Message Broker**| Apache Kafka 7.5, Zookeeper | `9092` | Decoupled event-driven messaging layer |
| **Database** | H2 Database Console (PostgreSQL-compatible) | `8080/h2-console` | In-memory relational storage for products and transactional orders |

---

## 🚀 Quick Start (Docker Compose)

Start the entire microservice system with a single command.

### Prerequisites
* [Docker Desktop](https://www.docker.com/products/docker-desktop/) (must be running)
* A Gemini API key (generate one via [Google AI Studio](https://aistudio.google.com/))

### 1. Clone & Configure
Create an environment file at the root level of the project:
```bash
# Copy the example env
cp .env.example .env
```
Open the `.env` file and insert your Gemini API Key:
```env
GEMINI_API_KEY=your_actual_gemini_api_key_here
GEMINI_MODEL_NAME=gemini-3.5-flash
KAFKA_BOOTSTRAP_SERVERS=kafka:9092
```

### 2. Run the Stack
Build and spin up the containers:
```bash
docker-compose up --build
```
*Note: Wait 2-3 minutes for Kafka and database health checks to pass. Once ready, the React UI will be accessible.*

### 3. Dashboard Endpoints
* **Web UI:** `http://localhost:3000`
* **Swagger API Docs:** `http://localhost:8080/swagger-ui`
* **H2 Database Console:** `http://localhost:8080/h2-console` (JDBC URL: `jdbc:h2:mem:coffeeshop`, Username: `sa`, Password: *leave empty*)
* **FastAPI Docs:** `http://localhost:8000/docs`

---

## 💻 Local Development Setup (Manual)

If you wish to run services individually without Docker, configure them as follows:

### 1. Prerequisites
Ensure you have Apache Kafka running locally on port `29092` (or adjust `KAFKA_BOOTSTRAP_SERVERS` in `.env`).

### 2. Backend (Java Spring Boot)
```bash
cd backend
# Build and run using the Maven Wrapper (Java 17+)
./mvnw spring-boot:run
```

### 3. ML Service (Python FastAPI)
```bash
cd python_service

# Initialize virtual environment
python -m venv venv
venv\Scripts\activate  # Windows
# source venv/bin/activate  # macOS/Linux

# Install dependencies
pip install -r requirements.txt

# Run the FastAPI server
python main.py
```

### 4. Frontend (React + Vite)
```bash
cd frontend
# Install node packages
npm install

# Start Vite dev server
npm run dev
```

---

## 🛡️ Production & Enterprise-Ready Features

* 🚀 **Rate Limiting:** Protects the Java Spring Boot gateway using **Bucket4j**, limiting clients to 30 requests per minute per IP address.
* ⚡ **Asynchronous Resiliency:** Employs Kafka message queues to handle chatbot transactions asynchronously, ensuring the web interface remains fully interactive under heavy AI loads.
* 📦 **Containerized Orchestration:** Multi-stage Dockerfiles optimize container image sizes for the React frontend, Spring Boot backend, and Python FastAPI service.
* 🔍 **Structured Validation:** DTO inputs are thoroughly validated using Jakarta Validation constraints to prevent injection or invalid requests.
* 🔄 **Graceful Shutdown:** Configured Spring Lifecycle and FastAPI shutdown hooks to ensure all database connections and Kafka consumer channels close cleanly without data loss.

---

## 📂 Project Structure

```
Customer-Chatbot-For-Coffeeshop-Web/
├── frontend/                   # React Web Application
│   ├── src/
│   │   ├── components/         # ChatRoom, Navbar, CartContext
│   │   ├── pages/              # Landing, Home, Cart, ThankYou
│   │   └── services/           # API & WebSocket Clients
│   └── Dockerfile
├── backend/                    # Spring Boot REST & WS Backend
│   └── src/main/java/com/coffeeshop/
│       ├── config/             # Kafka, WebSockets, CORS, Rate Limit
│       ├── controller/         # Product, Chat, Health
│       ├── filter/             # Bucket4j RateLimitFilter
│       ├── model/              # Entities & DTOs
│       └── service/            # ChatService, ProductService
├── python_service/             # FastAPI Agentic AI Service
│   ├── agents/                 # Guard, Classify, Details (RAG), Order, Recommendations
│   ├── chroma_db/              # Vector database storage
│   ├── recommendation_objects/ # Precompiled datasets & rules
│   └── main.py
├── images/                     # System design & application images
├── docker-compose.yml
└── README.md
```

---

## 🧪 Core API Testing
You can verify the backend endpoints and health checks using `curl`:

```bash
# Verify Spring Boot Health
curl http://localhost:8080/api/health

# Get Products Menu List
curl http://localhost:8080/api/products

# Verify FastAPI Agent Service
curl http://localhost:8000/health

# Direct Chat API Call (REST Fallback)
curl -X POST http://localhost:8080/api/chat \
  -H "Content-Type: application/json" \
  -d '{"messages":[{"role":"user","content":"Do you serve scones?"}],"sessionId":"test-session"}'
```
