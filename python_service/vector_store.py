"""
ChromaDB-based vector store for RAG retrieval.
Replaces Pinecone — runs entirely locally with no API key required.
Builds embeddings from product data and about_us text using Gemini's embedding model.
"""
import os
import json
import logging
import chromadb
from agents.utils import get_embedding

logger = logging.getLogger(__name__)

VECTOR_STORE_PATH = os.path.join(os.path.dirname(__file__), "chroma_db")
COLLECTION_NAME = "coffee_shop_knowledge"


def build_vector_store() -> chromadb.Collection:
    """
    Build (or load) the ChromaDB vector store from product data and about_us text.
    
    Returns:
        ChromaDB collection ready for querying.
    """
    client = chromadb.PersistentClient(path=VECTOR_STORE_PATH)

    # Check if collection already exists with data
    try:
        collection = client.get_collection(name=COLLECTION_NAME)
        if collection.count() > 0:
            logger.info(
                f"Vector store already exists with {collection.count()} documents. Loading..."
            )
            return collection
    except Exception:
        pass

    # Create new collection
    collection = client.get_or_create_collection(
        name=COLLECTION_NAME,
        metadata={"hnsw:space": "cosine"},
    )

    documents = []
    doc_ids = []
    metadatas = []

    # Load products from JSONL
    products_path = os.path.join(
        os.path.dirname(__file__), "products", "products.jsonl"
    )
    if os.path.exists(products_path):
        with open(products_path, "r") as f:
            for idx, line in enumerate(f):
                line = line.strip()
                if not line:
                    continue
                product = json.loads(line)

                # Create a rich text representation
                ingredients_str = ", ".join(product.get("ingredients", []))
                doc_text = (
                    f"Product: {product['name']}\n"
                    f"Category: {product['category']}\n"
                    f"Price: ${product['price']}\n"
                    f"Rating: {product.get('rating', 'N/A')}\n"
                    f"Description: {product['description']}\n"
                    f"Ingredients: {ingredients_str}"
                )
                documents.append(doc_text)
                doc_ids.append(f"product_{idx}")
                metadatas.append(
                    {
                        "type": "product",
                        "name": product["name"],
                        "category": product["category"],
                    }
                )

    # Load menu items text
    menu_path = os.path.join(
        os.path.dirname(__file__), "products", "menu_items_text.txt"
    )
    if os.path.exists(menu_path):
        with open(menu_path, "r") as f:
            menu_text = f.read().strip()
        if menu_text:
            documents.append(menu_text)
            doc_ids.append("menu_items")
            metadatas.append({"type": "menu"})

    # Load about us text
    about_path = os.path.join(
        os.path.dirname(__file__), "products", "Merry's_way_about_us.txt"
    )
    if os.path.exists(about_path):
        with open(about_path, "r") as f:
            about_text = f.read().strip()
        if about_text:
            # Split about_us into smaller chunks for better retrieval
            paragraphs = about_text.split("\n\n")
            current_chunk = ""
            chunk_idx = 0
            for para in paragraphs:
                para = para.strip()
                if not para:
                    continue
                if len(current_chunk) + len(para) > 500:
                    if current_chunk:
                        documents.append(current_chunk)
                        doc_ids.append(f"about_us_{chunk_idx}")
                        metadatas.append({"type": "about_us"})
                        chunk_idx += 1
                    current_chunk = para
                else:
                    current_chunk = (
                        current_chunk + "\n" + para if current_chunk else para
                    )
            if current_chunk:
                documents.append(current_chunk)
                doc_ids.append(f"about_us_{chunk_idx}")
                metadatas.append({"type": "about_us"})

    if not documents:
        logger.warning("No documents found to index!")
        return collection

    logger.info(f"Generating embeddings for {len(documents)} documents...")

    # Generate embeddings in batches
    batch_size = 5
    all_embeddings = []
    for i in range(0, len(documents), batch_size):
        batch = documents[i : i + batch_size]
        for doc in batch:
            emb = get_embedding(doc)
            all_embeddings.extend(emb)

    # Add to collection
    collection.add(
        documents=documents,
        embeddings=all_embeddings,
        ids=doc_ids,
        metadatas=metadatas,
    )

    logger.info(f"Vector store built with {len(documents)} documents.")
    return collection


def get_vector_store() -> chromadb.Collection:
    """Get or create the vector store collection."""
    client = chromadb.PersistentClient(path=VECTOR_STORE_PATH)
    try:
        collection = client.get_collection(name=COLLECTION_NAME)
        if collection.count() > 0:
            return collection
    except Exception:
        pass

    return build_vector_store()
