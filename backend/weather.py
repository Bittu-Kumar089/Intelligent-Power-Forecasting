
import requests
import pandas as pd
import time

# Dhanbad, Jharkhand coordinates
LATITUDE = 23.7957
LONGITUDE = 86.4304


def get_weather_forecast():
    """
    Fetch hourly weather forecast for Dhanbad.
    Includes retry handling for temporary network failures.
    """

    url = "https://api.open-meteo.com/v1/forecast"

    params = {
        "latitude": LATITUDE,
        "longitude": LONGITUDE,
        "hourly": [
            "temperature_2m",
            "relative_humidity_2m",
            "wind_speed_10m"
        ],
        "forecast_days": 3,
        "timezone": "Asia/Kolkata"
    }

    for attempt in range(3):
        try:
            response = requests.get(
                url,
                params=params,
                timeout=(10, 60)
            )

            response.raise_for_status()

            data = response.json()
            hourly = data["hourly"]

            weather_data = []

            for i in range(len(hourly["time"])):
                weather_data.append({
                    "timestamp": hourly["time"][i],
                    "Temperature": hourly["temperature_2m"][i],
                    "Humidity": hourly["relative_humidity_2m"][i],
                    "WindSpeed": hourly["wind_speed_10m"][i]
                })

            print("Weather data fetched successfully!")
            return weather_data

        except requests.exceptions.RequestException as error:
            print(f"Attempt {attempt + 1} failed: {error}")

            if attempt < 2:
                time.sleep(3)

    raise ConnectionError(
        "Unable to fetch weather data after 3 attempts. "
        "Check your internet connection and try again."
    )



def get_15min_weather():
    """
    Return the next 96 future weather intervals,
    starting from the next 15-minute boundary.
    """

    hourly_weather = get_weather_forecast()

    weather_df = pd.DataFrame(hourly_weather)

    weather_df["timestamp"] = pd.to_datetime(
        weather_df["timestamp"]
    )

    weather_df = weather_df.set_index("timestamp")

    weather_15min = (
        weather_df
        .resample("15min")
        .interpolate(method="time")
    )

    # Find the next 15-minute boundary in India
    now = pd.Timestamp.now(tz="Asia/Kolkata")
    next_time = now.ceil("15min").tz_localize(None)

    # Select future weather records
    weather_15min = weather_15min[
        weather_15min.index >= next_time
    ].head(96).copy()

    if len(weather_15min) < 96:
        raise ValueError(
            "Not enough future weather records for 24 hours."
        )

    weather_15min = weather_15min.reset_index()

    weather_15min["timestamp"] = (
        weather_15min["timestamp"].dt.strftime(
            "%Y-%m-%dT%H:%M:%S"
        )
    )

    return weather_15min.to_dict(orient="records")
