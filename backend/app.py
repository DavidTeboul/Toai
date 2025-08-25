import os
import json
from flask import Flask, request, jsonify, render_template
from flask_cors import CORS
from pymongo import MongoClient
from pymongo.errors import ConnectionFailure
from dotenv import load_dotenv
from dao import (UserDAO)
from routes import register_routes
from werkzeug.utils import secure_filename

# Load environment variables
load_dotenv()
ALLOWED_ORIGINS = [
    "http://localhost:3000",

# Constants
JWT_SECRET = os.getenv("JWT_SECRET", "secret")
MONGO_URI = os.getenv("STUDREVIEWS_DB_URI")

# Initialize MongoDB client
def get_mongo_client():
    try:
        client = MongoClient(MONGO_URI, maxPoolSize=50, wtimeoutMS=2500)
        client.admin.command("ping")

     #   print("MongoDB connection successful")
        return client
    except ConnectionFailure as e:
        print(f"Failed to connect to MongoDB: {e}")
        return None

mongo_client = ''
#get_mongo_client()
# Initialize DAOs
#users_dao = UserDAO(mongo_client)


app = Flask(__name__)
CORS(app, resources={r"/*": {"origins": "*"}})
register_routes(app,mongo_client)
# File Upload Configuration
UPLOAD_FOLDER = "uploads"
os.makedirs(UPLOAD_FOLDER, exist_ok=True)
app.config["UPLOAD_FOLDER"] = UPLOAD_FOLDER
# Middleware for response headers


@app.after_request
def after_request(response):
    # Get the Origin header from the request
    origin = request.headers.get("Origin")
    
    # Check if the Origin is in the allowed origins list
    if origin in ALLOWED_ORIGINS:
        response.headers["Access-Control-Allow-Origin"] = origin  # Allow that origin
    
    # Add other CORS headers
    response.headers["Access-Control-Allow-Headers"] = "Content-Type, Authorization"
    response.headers["Access-Control-Allow-Methods"] = "GET, POST, PUT, DELETE, OPTIONS"

    # Handle preflight request for OPTIONS method
    if request.method == "OPTIONS":
        response.status_code = 200  # Send 200 OK for OPTIONS requests

    return response

if __name__ == "__main__":
    app.run(debug=True, host="0.0.0.0", port=int(os.getenv("PORT", 8080)))