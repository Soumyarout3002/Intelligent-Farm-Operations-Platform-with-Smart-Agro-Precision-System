
from fastapi import FastAPI, Header, HTTPException
from pydantic import BaseModel
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from app.services.groq_service import generate_structured_answer

import httpx
import logging

from app.tools.farm_tools import get_my_farms
from app.tools.crop_tools import get_my_crops
from app.tools.irrigation_tools import get_my_irrigation
from app.tools.inventory_tools import get_my_inventory
from app.tools.equipment_tools import get_my_equipment
from app.tools.weather_tools import get_my_weather
from app.tools.analytics_tools import get_analytics_summary


logger = logging.getLogger(__name__)
logging.basicConfig(level=logging.INFO)


app = FastAPI(
    title="FarmVerse AI Chatbot",
    description="AI assistant for farm operations",
    version="1.0.0"
)


app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class ChatMessage(BaseModel):
    role: str
    content: str


class ChatRequest(BaseModel):
    message: str
    history: list[ChatMessage] = []
    selected_farm_id: int | None = None


@app.get("/")
async def home():
    return {"message": "FarmVerse Chatbot API is running"}


@app.get("/health")
async def health():
    return {"status": "healthy"}


async def get_personalized_farm_context(token: str, message: str):
    """
    Retrieve only the FarmVerse information relevant
    to the farmer's advice question.
    """
    context = {}

    # Basic farm and crop context
    context["farms"] = await get_my_farms(token)
    context["crops"] = await get_my_crops(token)

    # Retrieve additional context when relevant
    if any(word in message for word in [
        "analytics","summarize",
        "performance summary","dashboard summary"
        ]):
            intent = "analytics_summary"
            data = await get_analytics_summary(
            token,
            farm_id=request.selected_farm_id
        )
    if any(word in message for word in [
        "water", "irrigation", "watering", "dry",
        "drought", "moisture"
    ]):
        context["irrigation"] = await get_my_irrigation(token)

    if any(word in message for word in [
        "weather", "rain", "rainfall", "temperature",
        "season", "forecast"
    ]):
        context["weather"] = await get_my_weather(token)

    if any(word in message for word in [
        "fertilizer", "fertiliser", "seed", "seeds",
        "inventory", "stock", "nutrient"
    ]):
        context["inventory"] = await get_my_inventory(token)

    return context




@app.post("/chat")
async def chat(
    request: ChatRequest,
    authorization: str = Header(None)
):

    # Authentication
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(
            status_code=401,
            detail="Authentication required"
        )

    token = authorization.split(" ", 1)[1].strip()
    message = request.message.lower().strip()

    try:
        # Agricultural Analytics
        if any(word in message for word in [
           "analytics",
           "summarize",
           "summary",
           "dashboard",
           "farm performance",
           "performance report",
           "overall performance",
           "yield analytics",
           "cost analysis",
           "water usage analysis",
           "machinery hours"
        ]):
           intent = "analytics_summary"
           data = await get_analytics_summary(
               token=token,
               farm_id=request.selected_farm_id
        )   
        # Inventory
        if any(word in message for word in [
            "inventory", "stock", "available items",
            "fertilizer", "seeds", "pesticide"
        ]):
            intent = "inventory"
            data = await get_my_inventory(token)

        # Irrigation
        elif any(word in message for word in [
            "irrigation", "watering", "water schedule",
            "irrigation schedule"
        ]):
            intent = "irrigation"
            data = await get_my_irrigation(token)

        # Equipment
        elif any(word in message for word in [
            "equipment", "machinery", "tractor",
            "machine", "equipment booking"
        ]):
            intent = "equipment"
            data = await get_my_equipment(token)

        # Weather
        elif any(word in message for word in [
            "weather", "forecast", "temperature",
            "rainfall", "rain"
        ]):
            intent = "weather"
            data = await get_my_weather(token)

        # Crops
        elif any(word in message for word in [
            "crop","crops","growth stage","crop cycle","crop lifecycle",
            "crop lifecycle tracking","harvest","germination","vegetative stage",
            "flowering","maturity"
        ]):
            intent = "crop"
            farms = await get_my_farms(token)
            data = [
                {"farm": farm["name"], "crop": farm.get("primaryCrop")}
                for farm in farms
                if farm.get("primaryCrop")
            ]

            data = await get_my_crops(
                token,
                farm_id=request.selected_farm_id
        )
        # Farms and plots
        elif any(word in message for word in [
            "farm", "farms", "plot", "plots",
            "land"
        ]):
            intent = "farm"
            data = await get_my_farms(token)

        elif any(word in message for word in [
            "analytics",
            "analytics summary",
            "summarize analytics",
            "farm performance summary",
            "dashboard summary"
        ]):
            intent = "analytics_summary"
            data = await get_analytics_summary(
                token,
                farm_id=request.selected_farm_id
        )

        
        else:
            advice_keywords = [
                "suggest", "suggestion", "advice",
                "recommend", "improve", "increase",
                "reduce", "better", "how to",
                "what should", "what can",
                "problem", "solution", "manage",
                "prevent", "grow", "yield"
            ]

            if any(word in message for word in advice_keywords):
                intent = "personalized_advice"

                data = await get_personalized_farm_context(
                    token,
                    message
                )
            else:
                return {
                    "reply": (
                        "I can help with your farm data and "
                        "farming recommendations. What would "
                        "you like to know?"
                    ),
                    "intent": "general"
                }

        logger.info("Detected chatbot intent: %s", intent)

        # Generate natural language response using Groq
        answer = await generate_structured_answer(
            question=request.message,
            intent=intent,
            data=data
        )

        return {
            "reply": answer,
            "intent": intent
        }

    except httpx.HTTPStatusError as exc:
        logger.exception("Spring Boot API returned an HTTP error")

        raise HTTPException(
            status_code=exc.response.status_code,
            detail="The farm application API could not retrieve the requested data."
        )

    except httpx.RequestError:
        logger.exception("Spring Boot API connection failed")

        raise HTTPException(
            status_code=502,
            detail="Unable to connect to the farm application."
        )

    except Exception:
        logger.exception("Chatbot processing failed")

        raise HTTPException(
            status_code=500,
            detail="Unable to process your request."
        )

