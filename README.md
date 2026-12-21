# Intelligent Power Demand Forecasting System

An experimental machine-learning-based electricity demand forecasting system that predicts power demand for the next 24 hours in 96 intervals of 15 minutes each, with weather integration for Dhanbad, Jharkhand.

## Project Overview

This project combines historical electricity consumption data, weather information, calendar features and a Random Forest regression model to generate electricity demand forecasts.

The application provides a web dashboard where users can view forecast trends, weather information and download forecast data as a CSV file.

## Key Features

- 24-hour electricity demand forecasting.
- 96 forecast intervals at 15-minute frequency.
- Random Forest machine learning model.
- Weather integration using Open-Meteo.
- Holiday-aware feature engineering.
- Interactive React dashboard.
- FastAPI backend.
- CSV forecast download.
- Docker-based application deployment.

## Technology Stack

| Component | Technologies |
|---|---|
| Programming | Python, JavaScript |
| Machine Learning | Scikit-learn, Random Forest |
| Data Analysis | Pandas, NumPy, Matplotlib |
| Backend | FastAPI, Uvicorn |
| Frontend | React, Vite, Axios |
| Weather API | Open-Meteo |
| Containerization | Docker, Docker Compose |
| Version Control | Git, GitHub |

## Project Structure

```text
Intelligent-Power-Forecasting/
├── backend/
│   ├── main.py
│   ├── forecast.py
│   ├── model_loader.py
│   ├── weather.py
│   └── test_forecast.py
├── data/
│   ├── raw/
│   └── processed/
├── models/
│   └── random_forest_power_forecasting_holiday.pkl
├── notebooks/
│   └── EDA_and_Data_Cleaning.ipynb
├── frontend/
│   ├── src/
│   ├── Dockerfile
│   └── package.json
├── requirements.txt
├── docker-compose.yml
└── README.md
```

## Running the Project with Docker

### Prerequisites

- Docker Desktop
- Git

### 1. Clone the repository

```bash
git clone https://github.com/Bittu-Kumar089/Intelligent-Power-Forecasting.git
cd Intelligent-Power-Forecasting
```

### 2. Build and start containers

```bash
docker compose up -d --build
```

### 3. Check container status

```bash
docker compose ps
```

### 4. Open the application

- Frontend: http://localhost:5173
- Backend API: http://localhost:8000
- Swagger API Documentation: http://localhost:8000/docs

### 5. Stop the application

```bash
docker compose down
```

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/` | API information |
| GET | `/health` | Backend health check |
| POST | `/predict` | Prediction endpoint |
| GET | `/forecast/24-hours` | Generate 24-hour forecast |

## Forecast Output

The 24-hour forecasting endpoint returns:

- Forecast timestamps.
- Predicted electricity demand.
- Weather information.
- 15-minute interval details.
- Forecast type and location information.

## Model Information

The project uses a Random Forest Regressor trained on historical electricity consumption data with engineered time, weather, holiday, lag and rolling-average features.

Reported evaluation metrics on the chronological test split:

- MAE: 530.37
- RMSE: 942.43
- R²: 0.9963

These metrics represent one-step-ahead test predictions using observed lag values. They should not be interpreted as measured accuracy for the complete recursive 24-hour forecast.

## Important Limitations

The available historical dataset covers January 1, 2017 to December 30, 2017. Its provenance as actual Dhanbad electricity demand has not been independently established.

Therefore, the current 2026 Dhanbad forecast is experimental and should not be treated as a validated real-world demand prediction.

## Future Improvements

- Integrate verified, recent Dhanbad electricity consumption data.
- Validate multi-step 24-hour forecasting accuracy.
- Improve model performance with additional algorithms.
- Add model monitoring and automated retraining.
- Deploy the application to a cloud platform.


## Live Deployment

The application is deployed on Vercel.

| Component | Live URL |
|---|---|
| Frontend Dashboard | https://intelligent-power-forecasting-mu.vercel.app/ |
| Backend API | https://intelligent-power-forecasting-tfhv.vercel.app/ |
| API Health Check | https://intelligent-power-forecasting-tfhv.vercel.app/health |
| 24-Hour Forecast API | https://intelligent-power-forecasting-tfhv.vercel.app/forecast/24-hours |

**Deployment Platform:** Vercel

**Note:** The forecasting system is experimental. Its historical dataset covers 2017, so its predictions should not be considered validated current electricity demand.


## Author

**Bittu Kumar**

GitHub: https://github.com/Bittu-Kumar089

Project: Intelligent Power Demand Forecasting System
