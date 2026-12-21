from pathlib import Path
import joblib

# Project root directory
BASE_DIR = Path(__file__).resolve().parent.parent

# Holiday-integrated model path
MODEL_PATH = (
    BASE_DIR
    / "models"
    / "random_forest_power_forecasting_holiday.pkl"
)

# Load trained model bundle
model_bundle = joblib.load(MODEL_PATH)

model = model_bundle["model"]
features = model_bundle["features"]
target = model_bundle["target"]

print("Holiday-integrated Random Forest model loaded successfully!")
print("Number of features:", len(features))
print("Holiday feature included:", "IsHoliday" in features)
print("Target:", target)