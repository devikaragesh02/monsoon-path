import os
from dotenv import load_dotenv
from flask import Flask, jsonify, request
from flask_cors import CORS
import mysql.connector

load_dotenv()

app = Flask(__name__)
CORS(app)

def get_db():
    return mysql.connector.connect(
        host="localhost",
        user="root",
        password=os.getenv("DB_PASSWORD"),
        database="monsoon_path"
    )

@app.route("/")
def home():
    return "Hello, Monsoon Path backend is running!"

@app.route("/api/flood-zones", methods=["GET"])
def get_flood_zones():
    db = get_db()
    cursor = db.cursor(dictionary=True)
    cursor.execute("SELECT id, name, risk FROM flood_zones")
    zones = cursor.fetchall()
    cursor.close()
    db.close()
    return jsonify(zones)

@app.route("/api/flood-zones", methods=["POST"])
def add_flood_zone():
    data = request.get_json()
    name = data.get("name")
    risk = data.get("risk")

    if not name or risk not in ("low", "moderate", "high"):
        return jsonify({"error": "name is required and risk must be low, moderate or high"}), 400

    db = get_db()
    cursor = db.cursor()
    cursor.execute("INSERT INTO flood_zones (name, risk) VALUES (%s, %s)", (name, risk))
    db.commit()
    new_id = cursor.lastrowid
    cursor.close()
    db.close()
    return jsonify({"id": new_id, "name": name, "risk": risk}), 201

@app.route("/api/routes", methods=["POST"])
def add_route():
    data = request.get_json()
    start_place = data.get("start_place")
    end_place = data.get("end_place")
    risk = data.get("risk")

    if not start_place or not end_place or risk not in ("low", "moderate", "high"):
        return jsonify({"error": "start_place and end_place are required, and risk must be low, moderate or high"}), 400

    db = get_db()
    cursor = db.cursor()
    cursor.execute(
        "INSERT INTO routes (start_place, end_place, risk) VALUES (%s, %s, %s)",
        (start_place, end_place, risk)
    )
    db.commit()
    new_id = cursor.lastrowid
    cursor.close()
    db.close()
    return jsonify({"id": new_id, "start_place": start_place, "end_place": end_place, "risk": risk}), 201

@app.route("/api/routes", methods=["GET"])
def get_routes():
    db = get_db()
    cursor = db.cursor(dictionary=True)
    cursor.execute("SELECT id, start_place, end_place, risk, created_at FROM routes ORDER BY id DESC")
    routes = cursor.fetchall()
    cursor.close()
    db.close()
    return jsonify(routes)

if __name__ == "__main__":
    app.run(debug=True)