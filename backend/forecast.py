
import pandas as pd
import numpy as np
from datetime import timedelta
from pathlib import Path

from backend.model_loader import model, features


# ==========================================
# 1. LOAD YEAR-WISE HOLIDAY CALENDARS
# ==========================================

BASE_DIR = Path(__file__).resolve().parent.parent

HOLIDAY_FILES = {
    2017: BASE_DIR / "data" / "raw" / "jharkhand_holidays_2017.csv",
    2026: BASE_DIR / "data" / "raw" / "jharkhand_holidays.csv"
}

holiday_calendars = {}

for year, file_path in HOLIDAY_FILES.items():

    if not file_path.exists():
        raise FileNotFoundError(
            f"Holiday calendar not found: {file_path}"
        )

    holiday_df = pd.read_csv(file_path)

    if "date" not in holiday_df.columns:
        raise ValueError(
            f"'date' column missing in {file_path.name}"
        )

    holiday_dates = pd.to_datetime(
        holiday_df["date"],
        errors="coerce"
    ).dropna().dt.date

    holiday_calendars[year] = set(holiday_dates)

    print(
        f"{year} holiday calendar loaded: "
        f"{len(holiday_calendars[year])} dates"
    )


def is_holiday(timestamp):
    """
    Check holiday status using the calendar
    corresponding to the timestamp's year.
    """
    holiday_dates = holiday_calendars.get(
        timestamp.year, set()
    )

    return int(timestamp.date() in holiday_dates)


# ==========================================
# 2. SINGLE DEMAND PREDICTION
# ==========================================

def predict_demand(input_data: dict) -> float:

    input_df = pd.DataFrame([input_data])

    # Maintain the exact feature order used during training
    input_df = input_df[features]

    prediction = model.predict(input_df)[0]

    return float(prediction)


# ==========================================
# 3. GENERATE TIME FEATURES
# ==========================================

def generate_time_features(timestamp):

    timestamp = pd.Timestamp(timestamp)

    return {
        "Hour": timestamp.hour,
        "Minute": timestamp.minute,
        "Day": timestamp.day,
        "Month": timestamp.month,
        "DayOfWeek": timestamp.day_of_week,
        "IsWeekend": int(timestamp.day_of_week >= 5),
        "Quarter": timestamp.quarter,

        "Hour_sin": np.sin(
            2 * np.pi * timestamp.hour / 24
        ),

        "Hour_cos": np.cos(
            2 * np.pi * timestamp.hour / 24
        ),

        "DayOfWeek_sin": np.sin(
            2 * np.pi * timestamp.day_of_week / 7
        ),

        "DayOfWeek_cos": np.cos(
            2 * np.pi * timestamp.day_of_week / 7
        ),

        "Month_sin": np.sin(
            2 * np.pi * (timestamp.month - 1) / 12
        ),

        "Month_cos": np.cos(
            2 * np.pi * (timestamp.month - 1) / 12
        ),

        "IsHoliday": is_holiday(timestamp)
    }


# ==========================================
# 4. RECURSIVE 24-HOUR FORECAST
# ==========================================

def generate_recursive_forecast(
    start_time,
    historical_demand,
    future_weather,
    steps=96
):

    if len(historical_demand) < 96:
        raise ValueError(
            "At least 96 historical demand values are required."
        )

    if len(future_weather) != steps:
        raise ValueError(
            "Weather data must match the forecast steps."
        )

    # Use the latest 96 historical demand values
    demand_history = list(historical_demand[-96:])

    predictions = []

    for step in range(steps):

        timestamp = (
            pd.Timestamp(start_time)
            + timedelta(minutes=15 * (step + 1))
        )

        # Generate time and holiday features
        time_features = generate_time_features(timestamp)

        # Get weather for this interval
        weather = future_weather[step]

        # Prepare model input
        input_data = {
            **time_features,

            "Temperature": weather["Temperature"],
            "Humidity": weather["Humidity"],
            "WindSpeed": weather["WindSpeed"],

            "Lag_1": demand_history[-1],
            "Lag_4": demand_history[-4],
            "Lag_8": demand_history[-8],
            "Lag_96": demand_history[-96],

            "Rolling_Mean_4": np.mean(
                demand_history[-4:]
            ),

            "Rolling_Mean_8": np.mean(
                demand_history[-8:]
            ),

            "Rolling_Mean_96": np.mean(
                demand_history[-96:]
            )
        }

        # Predict electricity demand
        prediction = predict_demand(input_data)

        # Store forecast result
        predictions.append({
            "timestamp": timestamp.isoformat(),
            "predicted_demand": round(prediction, 2),
            "is_holiday": time_features["IsHoliday"]
        })

        # Add prediction to history for next interval
        demand_history.append(prediction)

    return predictions
