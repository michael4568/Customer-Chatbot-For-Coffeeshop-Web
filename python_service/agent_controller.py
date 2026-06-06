"""
Agent Controller — Orchestrates the multi-agent chatbot pipeline.
Guard → Classification → Specialized Agent (Details/Order/Recommendation)
"""
import logging
from agents import (
    GuardAgent,
    ClassificationAgent,
    DetailsAgent,
    OrderTakingAgent,
    RecommendationAgent,
    AgentProtocol,
)

logger = logging.getLogger(__name__)


class AgentController:
    def __init__(self, vector_store=None):
        logger.info("Initializing Agent Controller...")

        self.guard_agent = GuardAgent()
        self.classification_agent = ClassificationAgent()
        self.recommendation_agent = RecommendationAgent(
            "recommendation_objects/apriori_recommendations.json",
            "recommendation_objects/popularity_recommendation.csv",
        )

        self.agent_dict: dict[str, AgentProtocol] = {
            "details_agent": DetailsAgent(vector_store=vector_store),
            "order_taking_agent": OrderTakingAgent(self.recommendation_agent),
            "recommendation_agent": self.recommendation_agent,
        }

        logger.info("Agent Controller initialized successfully.")

    def get_response(self, messages: list) -> dict:
        """
        Process a user message through the agent pipeline.

        Args:
            messages: List of conversation messages.

        Returns:
            Agent response dict with role, content, and memory.
        """
        try:
            # Get GuardAgent's response
            guard_agent_response = self.guard_agent.get_response(messages)
            if guard_agent_response["memory"]["guard_decision"] == "not allowed":
                logger.info("Guard agent blocked the message.")
                return guard_agent_response

            # Get ClassificationAgent's response
            classification_agent_response = self.classification_agent.get_response(
                messages
            )
            chosen_agent = classification_agent_response["memory"][
                "classification_decision"
            ]
            logger.info(f"Classification agent chose: {chosen_agent}")

            # Get the chosen agent's response
            agent = self.agent_dict[chosen_agent]
            response = agent.get_response(messages)

            return response

        except Exception as e:
            logger.error(f"Error in agent pipeline: {e}", exc_info=True)
            return {
                "role": "assistant",
                "content": "I'm sorry, I encountered an error processing your request. Please try again.",
                "memory": {"agent": "error", "error": str(e)},
            }
