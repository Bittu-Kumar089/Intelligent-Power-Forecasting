
import pandas as pd

from backend.forecast import generate_recursive_forecast


# Load processed historical dataset
df = pd.read_csv(
    "data/processed/feature_engineered_data.csv",
    parse_dates=["Datetime"]
)

# Get the latest 96 actual demand observations
historical_demand = (
    df["TotalDemand"]
    .tail(96)
    .tolist()
)

# Start forecasting after the latest historical timestamp
last_timestamp = df["Datetime"].iloc[-1]

# Mock weather data for 96 future intervals
future_weather = [
    {
        "Temperature": 25.0,
        "Humidity": 60.0,
        "WindSpeed": 5.0
    }
    for _ in range(96)
]

# Generate 24-hour forecast
forecast = generate_recursive_forecast(
    start_time=last_timestamp,
    historical_demand=historical_demand,
    future_weather=future_weather,
    steps=96
)

# Convert results to DataFrame
forecast_df = pd.DataFrame(forecast)

print("Forecast generated successfully!")
print("Total predictions:", len(forecast_df))

print("\nFirst 5 predictions:")
print(forecast_df.head())

print("\nLast 5 predictions:")
print(forecast_df.tail())
