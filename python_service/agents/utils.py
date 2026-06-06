"""
Utility functions for interacting with Google Gemini Flash API.
Replaces the original RunPod/OpenAI-compatible client with native Gemini SDK.
"""
import google.generativeai as genai
import os
import logging
import time
from google.api_core.exceptions import ResourceExhausted

logger = logging.getLogger(__name__)


def get_chatbot_response(model_name: str, messages: list, temperature: float = 0) -> str:
    """
    Send a chat completion request to Google Gemini.

    Args:
        model_name: The Gemini model name (e.g., 'gemini-2.0-flash').
        messages: List of message dicts with 'role' and 'content' keys.
        temperature: Sampling temperature (0 = deterministic).

    Returns:
        The model's text response.
    """
    model = genai.GenerativeModel(
        model_name=model_name,
        generation_config=genai.types.GenerationConfig(
            temperature=temperature,
            top_p=0.8,
            max_output_tokens=2000,
        ),
    )

    # Convert messages to Gemini format
    # Gemini uses 'user' and 'model' roles; system prompts go into system_instruction
    system_instruction = None
    gemini_messages = []

    for message in messages:
        role = message["role"]
        content = message["content"]

        if role == "system":
            system_instruction = content
        elif role == "user":
            gemini_messages.append({"role": "user", "parts": [content]})
        elif role == "assistant":
            gemini_messages.append({"role": "model", "parts": [content]})

    # Recreate model with system instruction if present
    if system_instruction:
        model = genai.GenerativeModel(
            model_name=model_name,
            system_instruction=system_instruction,
            generation_config=genai.types.GenerationConfig(
                temperature=temperature,
                top_p=0.8,
                max_output_tokens=2000,
            ),
        )

    chat = model.start_chat(history=gemini_messages[:-1] if len(gemini_messages) > 1 else [])

    max_retries = 5
    base_delay = 2.0
    for attempt in range(max_retries):
        try:
            if gemini_messages:
                last_message = gemini_messages[-1]["parts"][0]
                response = chat.send_message(last_message)
            else:
                response = chat.send_message("Hello")
            return response.text
        except ResourceExhausted as e:
            if attempt == max_retries - 1:
                logger.error(f"Gemini API quota exceeded. Max retries reached: {e}")
                raise e
            sleep_time = base_delay * (2 ** attempt)
            logger.warning(f"Gemini API quota exceeded. Retrying in {sleep_time:.2f} seconds... (Attempt {attempt + 1}/{max_retries})")
            time.sleep(sleep_time)


def get_embedding(text_input: str) -> list:
    """
    Generate embeddings using Gemini's embedding model.

    Args:
        text_input: Text string or list of strings to embed.

    Returns:
        List of embedding vectors.
    """
    if isinstance(text_input, str):
        text_input = [text_input]

    embeddings = []
    max_retries = 5
    base_delay = 2.0
    for text in text_input:
        success = False
        for attempt in range(max_retries):
            try:
                result = genai.embed_content(
                    model="models/gemini-embedding-001",
                    content=text,
                    task_type="retrieval_document",
                )
                embeddings.append(result["embedding"])
                success = True
                break
            except ResourceExhausted as e:
                if attempt == max_retries - 1:
                    logger.error(f"Embedding API quota exceeded. Max retries reached: {e}")
                    raise e
                sleep_time = base_delay * (2 ** attempt)
                logger.warning(f"Embedding API quota exceeded. Retrying in {sleep_time:.2f} seconds... (Attempt {attempt + 1}/{max_retries})")
                time.sleep(sleep_time)

    return embeddings


def get_query_embedding(text_input: str) -> list:
    """
    Generate query embeddings optimized for retrieval.

    Args:
        text_input: Query text to embed.

    Returns:
        Embedding vector.
    """
    max_retries = 5
    base_delay = 2.0
    for attempt in range(max_retries):
        try:
            result = genai.embed_content(
                model="models/gemini-embedding-001",
                content=text_input,
                task_type="retrieval_query",
            )
            return result["embedding"]
        except ResourceExhausted as e:
            if attempt == max_retries - 1:
                logger.error(f"Embedding API quota exceeded. Max retries reached: {e}")
                raise e
            sleep_time = base_delay * (2 ** attempt)
            logger.warning(f"Embedding API quota exceeded. Retrying in {sleep_time:.2f} seconds... (Attempt {attempt + 1}/{max_retries})")
            time.sleep(sleep_time)


def double_check_json_output(model_name: str, json_string: str) -> str:
    """
    Use the LLM to validate and correct a JSON string.

    Args:
        model_name: The Gemini model name.
        json_string: Potentially malformed JSON string.

    Returns:
        Corrected JSON string.
    """
    prompt = f""" You will check this json string and correct any mistakes that will make it invalid. Then you will return the corrected json string. Nothing else. 
    If the Json is correct just return it.

    Do NOT return a single letter outside of the json string.

    {json_string}
    """

    messages = [{"role": "user", "content": prompt}]
    response = get_chatbot_response(model_name, messages)

    # Strip markdown code fences if Gemini wraps the response
    response = response.strip()
    if response.startswith("```json"):
        response = response[7:]
    if response.startswith("```"):
        response = response[3:]
    if response.endswith("```"):
        response = response[:-3]

    return response.strip()
