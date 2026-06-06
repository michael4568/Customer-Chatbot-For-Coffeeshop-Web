"""
Details Agent — RAG-based agent that answers questions about the coffee shop.
Uses ChromaDB for vector search instead of Pinecone.
"""
import os
import logging
from .utils import get_chatbot_response, get_query_embedding
from copy import deepcopy

logger = logging.getLogger(__name__)


class DetailsAgent:
    def __init__(self, vector_store=None):
        """
        Args:
            vector_store: ChromaDB collection instance for RAG retrieval.
        """
        self.model_name = os.getenv("GEMINI_MODEL_NAME", "gemini-3.5-flash")
        self.vector_store = vector_store

    def get_closest_results(self, query_embedding: list, top_k: int = 3) -> list:
        """Query ChromaDB for the most relevant documents."""
        if self.vector_store is None:
            logger.warning("Vector store not initialized, returning empty results")
            return []

        results = self.vector_store.query(
            query_embeddings=[query_embedding],
            n_results=top_k,
            include=["documents", "metadatas"],
        )

        return results

    def get_response(self, messages: list) -> dict:
        messages = deepcopy(messages)

        user_message = messages[-1]["content"]

        # Get embeddings and search vector store
        source_knowledge = ""
        try:
            embedding = get_query_embedding(user_message)
            results = self.get_closest_results(embedding)

            if results and results["documents"] and results["documents"][0]:
                source_knowledge = "\n".join(
                    [doc.strip() + "\n" for doc in results["documents"][0]]
                )
        except Exception as e:
            logger.error(f"Error querying vector store: {e}")
            source_knowledge = ""

        prompt = f"""
        Using the contexts below, answer the query.

        Contexts:
        {source_knowledge}

        Query: {user_message}
        """

        system_prompt = """ You are a customer support agent for a coffee shop called Merry's way. You should answer every question as if you are waiter and provide the neccessary information to the user regarding their orders """
        messages[-1]["content"] = prompt
        input_messages = [{"role": "system", "content": system_prompt}] + messages[-3:]

        chatbot_output = get_chatbot_response(self.model_name, input_messages)
        output = self.postprocess(chatbot_output)
        return output

    def postprocess(self, output: str) -> dict:
        output = {
            "role": "assistant",
            "content": output,
            "memory": {"agent": "details_agent"},
        }
        return output
