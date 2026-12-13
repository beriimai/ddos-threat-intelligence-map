import os
import ipaddress
from pathlib import Path

import httpx
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware

# Load API key from backend/.env
load_dotenv(Path(__file__).resolve().parent / ".env")
ABUSEIPDB_API_KEY = os.getenv("ABUSEIPDB_API_KEY")

app = FastAPI(
    title="AEGIS Threat Intelligence API",
    description="Backend API for the AEGIS DDoS Threat Intelligence Map",
    version="1.1.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Documentation-only sample IPs. These are not live attacks.
demo_threats = [
    {"ip": "198.51.100.24", "country": "United States", "severity": "HIGH", "lat": 37.7749, "lng": -122.4194},
    {"ip": "203.0.113.17", "country": "Germany", "severity": "MEDIUM", "lat": 52.52, "lng": 13.405},
    {"ip": "192.0.2.81", "country": "Singapore", "severity": "HIGH", "lat": 1.3521, "lng": 103.8198},
    {"ip": "198.51.100.92", "country": "Japan", "severity": "LOW", "lat": 35.6762, "lng": 139.6503},
]


@app.get("/")
def home():
    return {"message": "AEGIS Threat Intelligence API is running!", "status": "online"}


@app.get("/health")
def health_check():
    return {"status": "healthy", "service": "AEGIS Backend"}


@app.get("/threats")
def get_threats():
    return {
        "count": len(demo_threats),
        "data": demo_threats,
        "source": "SIMULATED",
        "message": "Sample development data. These are not live attacks.",
    }


async def get_ip_geolocation(client: httpx.AsyncClient, ip: str):
    """Return approximate public-IP geolocation; failure does not block reputation lookup."""
    try:
        response = await client.get(f"https://ipwho.is/{ip}")
        response.raise_for_status()
        payload = response.json()
        if not payload.get("success"):
            return {}
        connection = payload.get("connection") or {}
        return {
            "city": payload.get("city"),
            "region": payload.get("region"),
            "country": payload.get("country"),
            "latitude": payload.get("latitude"),
            "longitude": payload.get("longitude"),
            "geolocation_isp": connection.get("isp"),
            "geolocation_source": "ipwho.is",
        }
    except (httpx.HTTPError, ValueError):
        return {}


@app.get("/check-ip")
async def check_ip(
    ip: str,
    max_age_in_days: int = Query(default=90, ge=1, le=365),
):
    if not ABUSEIPDB_API_KEY:
        raise HTTPException(status_code=500, detail="AbuseIPDB API key is missing. Check your backend .env file.")

    try:
        ip_obj = ipaddress.ip_address(ip)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid IP address.")

    if not ip_obj.is_global:
        raise HTTPException(status_code=400, detail="Enter a public IP address. Private and reserved IPs cannot be checked.")

    abuse_url = "https://api.abuseipdb.com/api/v2/check"
    headers = {"Key": ABUSEIPDB_API_KEY, "Accept": "application/json"}
    params = {"ipAddress": str(ip_obj), "maxAgeInDays": max_age_in_days}

    try:
        async with httpx.AsyncClient(timeout=15.0) as client:
            response = await client.get(abuse_url, headers=headers, params=params)
            if response.status_code == 401:
                raise HTTPException(status_code=502, detail="AbuseIPDB rejected the API key. Check your key.")
            if response.status_code == 429:
                raise HTTPException(status_code=429, detail="AbuseIPDB API rate limit reached. Try again later.")
            response.raise_for_status()
            abuse_data = response.json().get("data", {})

            # Geolocation is a separate approximate lookup, not attack telemetry.
            geo_data = await get_ip_geolocation(client, str(ip_obj))

        return {
            "source": "AbuseIPDB + ipwho.is",
            "result_type": "IP_REPUTATION_WITH_APPROXIMATE_GEOLOCATION",
            "message": "Historical reputation and approximate IP location retrieved. This does not confirm a live attack.",
            "data": {
                "ip": abuse_data.get("ipAddress"),
                "country_code": abuse_data.get("countryCode"),
                "isp": abuse_data.get("isp"),
                "domain": abuse_data.get("domain"),
                "usage_type": abuse_data.get("usageType"),
                "abuse_confidence_score": abuse_data.get("abuseConfidenceScore"),
                "total_reports": abuse_data.get("totalReports"),
                "distinct_reporters": abuse_data.get("numDistinctUsers"),
                "last_reported_at": abuse_data.get("lastReportedAt"),
                "is_whitelisted": abuse_data.get("isWhitelisted"),
                **geo_data,
            },
        }
    except HTTPException:
        raise
    except httpx.HTTPStatusError:
        raise HTTPException(status_code=502, detail="AbuseIPDB returned an unsuccessful response.")
    except httpx.RequestError:
        raise HTTPException(status_code=503, detail="Could not connect to AbuseIPDB. Check your internet connection.")
