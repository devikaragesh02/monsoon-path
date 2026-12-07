
def assess_flood_risk(weather):

    current_rain = weather["current_rainfall"]
    forecast_rain = weather["forecast_rainfall"]

    # HIGH RISK
    if current_rain > 15 or forecast_rain > 30:
        risk = "HIGH"
        score = 90
        message = "Heavy rainfall. Avoid this area if possible."

    # MODERATE RISK
    elif current_rain >= 5 or forecast_rain >= 10:
        risk = "MODERATE"
        score = 50
        message = "Moderate rainfall. Walk with caution."

    # LOW RISK
    else:
        risk = "LOW"
        score = 10
        message = "Low rainfall risk based on available weather data."

    result = {
        "risk_level": risk,
        "risk_score": score,
        "current_rainfall": current_rain,
        "forecast_rainfall": forecast_rain,
        "message": message
    }

    return result


# Test the flood risk calculation
if __name__ == "__main__":

    sample_weather = {
        "current_rainfall": 8,
        "forecast_rainfall": 18
    }

    result = assess_flood_risk(sample_weather)

    print("Flood Risk Assessment:")
    print(result)
