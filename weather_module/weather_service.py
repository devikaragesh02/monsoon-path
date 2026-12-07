
import requests

def get_weather(latitude, longitude):

    url = "https://api.open-meteo.com/v1/forecast"

    params = {
        "latitude": latitude,
        "longitude": longitude,
        "current": "temperature_2m,precipitation,rain,weather_code",
        "hourly": "precipitation,precipitation_probability",
        "forecast_hours": 3,
        "timezone": "Asia/Kolkata"
    }

    try:
        response = requests.get(url, params=params, timeout=15)
        response.raise_for_status()

        data = response.json()

        current = data["current"]
        hourly = data["hourly"]

        weather_data = {
            "latitude": latitude,
            "longitude": longitude,
            "temperature": current["temperature_2m"],
            "current_rainfall": current["rain"],
            "precipitation": current["precipitation"],
            "forecast_rainfall": sum(hourly["precipitation"]),
            "rain_probability": max(hourly["precipitation_probability"]),
            "weather_code": current["weather_code"]
        }

        return weather_data

    except (requests.RequestException, KeyError, TypeError) as error:
        print("Weather API error:", error)
        return None
