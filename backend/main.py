
from pathlib import Path

import pandas as pd
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field

from backend.forecast import (
    generate_recursive_forecast,
    predict_demand
)
from backend.weather import get_15min_weather
from backend.model_loader import features
from fastapi.middleware.cors import CORSMiddleware

# Project directory
BASE_DIR = Path(__file__).resolve().parent.parent

DATA_PATH = BASE_DIR / "data" / "processed" / "feature_engineered_data.csv"


app = FastAPI(
    title="Intelligent Power Demand Forecasting API",
    description="Electricity demand forecasting for Dhanbad, Jharkhand",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "https://intelligent-power-forecasting-mu.vercel.app"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class ForecastInput(BaseModel):
    Temperature: float
    Humidity: float
    WindSpeed: float

    Hour: int = Field(ge=0, le=23)
    Minute: int = Field(ge=0, le=59)
    Day: int = Field(ge=1, le=31)
    Month: int = Field(ge=1, le=12)
    DayOfWeek: int = Field(ge=0, le=6)
    IsWeekend: int = Field(ge=0, le=1)
    Quarter: int = Field(ge=1, le=4)

    Hour_sin: float
    Hour_cos: float
    DayOfWeek_sin: float
    DayOfWeek_cos: float
    Month_sin: float
    Month_cos: float

    Lag_1: float
    Lag_4: float
    Lag_8: float
    Lag_96: float

    Rolling_Mean_4: float
    Rolling_Mean_8: float
    Rolling_Mean_96: float


@app.get("/")
def home():
    return {
        "message": "Intelligent Power Forecasting API is running!",
        "location": "Dhanbad, Jharkhand"
    }


@app.get("/health")
def health_check():
    return {"status": "healthy"}


@app.post("/predict")
def predict(input_data: ForecastInput):

    input_dict = input_data.model_dump()

    prediction = predict_demand(input_dict)

    return {
        "predicted_demand": round(prediction, 2),
        "unit": "Not specified in source dataset"
    }


@app.get("/forecast/24-hours")
def forecast_24_hours():

    try:
        # 1. Load historical demand data
        df = pd.read_csv(
            DATA_PATH,
            parse_dates=["Datetime"]
        )

        if len(df) < 96:
            raise ValueError(
                "At least 96 historical demand records are required."
            )

        # 2. Get last 96 historical demand values
        historical_demand = (
            df["TotalDemand"].tail(96).tolist()
        )

        # 3. Fetch next 96 live weather intervals
        weather_data = get_15min_weather()

        if len(weather_data) != 96:
            raise ValueError(
                "Weather API did not return 96 records."
            )

        # 4. Align forecast with first weather timestamp
        weather_start = pd.Timestamp(
            weather_data[0]["timestamp"]
        )

        forecast_start_time = (
            weather_start - pd.Timedelta(minutes=15)
        )

        # 5. Prepare weather features for model
        future_weather = [
            {
                "Temperature": item["Temperature"],
                "Humidity": item["Humidity"],
                "WindSpeed": item["WindSpeed"]
            }
            for item in weather_data
        ]

        # 6. Generate 96 demand predictions
        forecast = generate_recursive_forecast(
            start_time=forecast_start_time,
            historical_demand=historical_demand,
            future_weather=future_weather,
            steps=96
        )

        # 7. Return forecast and weather data
        return {
            "location": "Dhanbad, Jharkhand",
            "forecast_intervals": 96,
            "interval_minutes": 15,
            "weather_source": "Open-Meteo",
            "demand_history_last_timestamp": (
                df["Datetime"].iloc[-1].isoformat()
            ),
            "forecast_type": "Experimental forecast using historical demand and live weather",
            "forecast": forecast,
            "weather": weather_data
        }

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=f"Forecast generation failed: {str(error)}"
        )
