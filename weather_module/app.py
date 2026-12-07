
from flask import Flask, jsonify, request

from weather_service import get_weather
from risk_assessment import assess_flood_risk

app = Flask(__name__)


@app.route("/weather-risk", methods=["GET"])
def weather_risk():

    latitude = request.args.get("latitude", type=float)
    longitude = request.args.get("longitude", type=float)

    # Check whether coordinates are provided
    if latitude is None or longitude is None:
        return jsonify({
            "error": "Latitude and longitude are required"
        }), 400

    # Validate coordinates
    if not (-90 <= latitude <= 90 and -180 <= longitude <= 180):
        return jsonify({
            "error": "Invalid coordinates"
        }), 400

    # Get weather information
    weather = get_weather(latitude, longitude)

    if weather is None:
        return jsonify({
            "error": "Unable to retrieve weather data"
        }), 503

    # Calculate flood risk
    risk = assess_flood_risk(weather)

    # Send final result as JSON
    result = {
        "location": {
            "latitude": latitude,
            "longitude": longitude
        },
        "weather": weather,
        "flood_assessment": risk
    }

    return jsonify(result)


if __name__ == "__main__":
    app.run(debug=True)
