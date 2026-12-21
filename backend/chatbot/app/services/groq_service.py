
import os
import json
import logging

from dotenv import load_dotenv
from groq import AsyncGroq

load_dotenv()

logger = logging.getLogger(__name__)

GROQ_API_KEY = os.getenv("GROQ_API_KEY")
MODEL = os.getenv(
    "GROQ_MODEL",
    "llama-3.3-70b-versatile"
)

client = AsyncGroq(api_key=GROQ_API_KEY)


ALLOWED_INTENTS = {
    "farm",
    "crop",
    "irrigation",
    "inventory",
    "equipment",
    "weather",
    "analytics_summary",
    "personalized_advice",
    "general"
}


SYSTEM_PROMPT = """
You are FarmVerse AI, an intelligent assistant
for farm management.

RESPONSE STYLE:
1. Respond naturally and conversationally.
2. Keep normal answers short, clear and direct.
3. Prefer 2-4 sentences for normal questions.
4. Use bullet points when summarizing multiple metrics.
5. Do not expose raw JSON or technical API responses.
6. Do not mention internal IDs or null fields unless requested.
7. Avoid unnecessary introductions.

CROP LIFECYCLE INSTRUCTIONS:
- For crop lifecycle questions, use the supplied crop lifecycle data.
- Identify the farm and plot associated with each crop cycle.
- Explain the crop name, current growth stage, planting information,
and lifecycle progress when those fields are available.
- Never invent missing crop information.
- Distinguish between no registered crop cycles and missing data.
- Answer follow-up questions using conversation history.

DATA RULES:
1. Use retrieved Spring Boot API data as the source of truth.
2. Never invent farm, crop, inventory or equipment details.
3. Clearly distinguish missing data from actual zero values.
4. Never claim that an unrecorded metric is zero.
5. Only answer questions related to FarmVerse
   and agricultural operations.

FOLLOW-UP QUESTIONS:
1. Understand short replies using conversation context
   when conversation history is supplied.
2. Do not treat short replies as unrelated questions.
3. Ask at most one clarification question when needed.

PERSONALIZED ADVICE:
1. Combine actual farm data with general agricultural knowledge.
2. Make recommendations relevant to the available farm information.
3. Never invent soil, crop, weather or farm conditions.
4. Do not recommend pesticide or fertilizer dosages
   without sufficient information.
5. Explain practical next steps in simple language.
"""


ANALYTICS_INSTRUCTION = """
You are summarizing the FarmVerse Agricultural Analytics dashboard.

Summarize the supplied backend analytics data.

Cover these areas where data is available:

1. Farm overview:
   Total farms, cultivated area and total plots.

2. Crop performance:
   Active crop cycles, harvest records and yield per acre.

3. Financial performance:
   Planned budget, equipment costs, labour costs,
   inventory costs, total operational costs and revenue.

4. Water usage:
   Total water consumption and irrigation schedule information.

5. Machinery:
   Total machinery operating hours and machine usage.

6. Important observations:
   Highlight missing records, operational gaps and notable metrics.

RULES:
- Use only the supplied analytics data.
- Never invent or estimate missing values.
- Distinguish actual zero values from unavailable data.
- Do not calculate profit unless the required revenue
  and cost information is available.
- Do not claim that a crop is ready for harvesting
  without supporting crop data.
- Use concise bullet points.
- Finish with one useful overall observation.
"""


async def generate_structured_answer(
    question: str,
    intent: str,
    data,
    history=None
):

    if intent not in ALLOWED_INTENTS:
        intent = "general"

    advice_instruction = ""

    if intent == "personalized_advice":
        advice_instruction = """
        The user is asking for personalized agricultural advice.

        Analyze the retrieved farm and crop information.
        Combine actual farm information with relevant
        agricultural knowledge.

        Explain practical recommendations and what
        the farmer should do next.
        Do not merely summarize the retrieved data.
        """

    elif intent == "analytics_summary":
        advice_instruction = ANALYTICS_INSTRUCTION

    messages = [
        {
            "role": "system",
            "content": SYSTEM_PROMPT
        }
    ]

    # Include recent conversation history if supplied.
    if history:
        for item in history[-8:]:
            role = (
                item.role
                if hasattr(item, "role")
                else item.get("role")
            )

            content = (
                item.content
                if hasattr(item, "content")
                else item.get("content")
            )

            if role in ("user", "assistant") and content:
                messages.append({
                    "role": role,
                    "content": content
                })

    messages.append({
        "role": "user",
        "content": f"""
User question: {question}

Detected intent: {intent}

Retrieved application data:
{json.dumps(data, default=str)}

Additional instructions:
{advice_instruction}

Generate a natural conversational response.
"""
    })

    response = await client.chat.completions.create(
        model=MODEL,
        temperature=0.3,
        max_tokens=800,
        messages=messages
    )

    return response.choices[0].message.content.strip()


