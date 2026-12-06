
import os
import json
import logging
from pathlib import Path

from dotenv import load_dotenv
from groq import AsyncGroq

logger = logging.getLogger(__name__)

# Load .env from backend/chatbot/
ENV_PATH = Path(__file__).resolve().parents[2] / ".env"
load_dotenv(dotenv_path=ENV_PATH)

# Groq configuration
GROQ_API_KEY = os.getenv("GROQ_API_KEY")

MODEL = os.getenv(
    "GROQ_MODEL",
    "openai/gpt-oss-120b"
).strip()

if not GROQ_API_KEY:
    raise ValueError(
        "GROQ_API_KEY is missing. "
        "Please add it to backend/chatbot/.env"
    )

client = AsyncGroq(api_key=GROQ_API_KEY)


# Supported chatbot intents
ALLOWED_INTENTS = {
    "farm",
    "crop",
    "irrigation",
    "inventory",
    "equipment",
    "weather",
    "general"
}


async def generate_structured_answer(
    question: str,
    intent: str,
    data
):

    if intent not in ALLOWED_INTENTS:
        intent = "general"

    try:

        response = await client.chat.completions.create(

            # Updated Groq model
            model=MODEL,

            temperature=0.3,

            max_completion_tokens=250,

            messages=[
                {
                    "role": "system",
                    "content": """
You are FarmVerse AI, a friendly and intelligent
farm management assistant.

RESPONSE STYLE:
- Respond naturally and conversationally.
- Keep answers short and clear.
- Prefer 2-4 sentences.
- Avoid unnecessary headings and bullet points.
- Do not repeat the user's question.
- Use bold formatting for important names or values.

DATA RULES:
- Use retrieved Spring Boot API data as the source of truth.
- Never invent farm, crop, inventory or equipment details.
- Never expose raw JSON or internal database IDs.
- Do not mention timestamps unless requested.
- If records are empty, explain that clearly.
- If information is unavailable, say so.
- Never claim an action was completed unless the API confirms it.

SCOPE:
Only answer questions related to FarmVerse
and agricultural operations.
"""
                },

                {
                    "role": "user",
                    "content": f"""
User question: {question}

Detected intent: {intent}

Retrieved application data:
{json.dumps(data, default=str, ensure_ascii=False)}

Generate a natural conversational response.
"""
                }
            ]
        )

        answer = response.choices[0].message.content

        return answer.strip() if answer else (
            "Sorry, I couldn't generate a response. Please try again."
        )

    except Exception:
        logger.exception("Groq response generation failed")
        raise
