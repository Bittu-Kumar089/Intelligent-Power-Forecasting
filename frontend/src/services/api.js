
import axios from "axios";

const api = axios.create({
  baseURL:
    import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000",
  timeout: 120000,
});

export const getHealth = async () => {
  const response = await api.get("/health");
  return response.data;
};

export const getForecast = async () => {
  const response = await api.get("/forecast/24-hours");
  return response.data;
};

export default api;
