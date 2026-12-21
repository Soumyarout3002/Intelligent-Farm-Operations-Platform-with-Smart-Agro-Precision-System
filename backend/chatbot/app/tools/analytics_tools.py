from app.services.spring_api_client import spring_get
from urllib.parse import urlencode


async def get_analytics_summary(
    token: str,
    farm_id=None,
    crop_name=None,
    start_date=None,
    end_date=None
):
    filters = {
        "farmId": farm_id,
        "cropName": crop_name,
        "startDate": start_date,
        "endDate": end_date
    }

    params = {
        k: v for k, v in filters.items()
        if v is not None and str(v).strip() != ""
    }

    query = urlencode(params)

    water_params = {
        k: v for k, v in params.items()
        if k != "cropName"
    }

    water_query = urlencode(water_params)

    dashboard, yield_data, cost_data, water_data, machinery_data = (
        await get_all_analytics(
            token, query, water_query
        )
    )

    return {
        "dashboard": dashboard,
        "yield": yield_data,
        "cost_profit": cost_data,
        "water_usage": water_data,
        "machinery": machinery_data
    }


async def get_all_analytics(token, query, water_query):
    import asyncio

    return await asyncio.gather(
        spring_get(f"/api/analytics/dashboard?{query}", token),
        spring_get(f"/api/analytics/yield?{query}", token),
        spring_get(f"/api/analytics/cost-profit?{query}", token),
        spring_get(f"/api/analytics/water-usage?{water_query}", token),
        spring_get(f"/api/analytics/machinery?{query}", token)
    )