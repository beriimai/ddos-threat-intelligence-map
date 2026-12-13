# 🌐 AEGIS — Threat Intelligence & Visualization

An interactive cybersecurity dashboard that brings IP threat intelligence to life through a **3D globe**.

AEGIS combines IP reputation analysis and geolocation data to help investigate and visualize suspicious IP addresses.

### ✨ Features
- 🌍 Interactive 3D threat visualization
- 🔍 IP reputation analysis using AbuseIPDB
- 📍 Approximate IP geolocation
- 🚨 Severity-based threat indicators
- 📊 Real-time investigation dashboard

### 🛠️ Tech Stack
`React` · `Three.js` · `Python` · `FastAPI` · `Tailwind CSS`

### 🔗 Data Sources
- [AbuseIPDB](https://www.abuseipdb.com/)
- [ipwho.is](https://ipwho.is/)

### 🚀 Run Locally

**Backend**
```bash
cd backend
pip install -r requirements.txt
python -m uvicorn main:app --reload
```

**Frontend**
```bash
cd frontend
npm install
npm run dev
```

Create `backend/.env` and add your `ABUSEIPDB_API_KEY`.

---

*Note: IP reputation is based on reported activity, and geolocation is approximate. Demonstration indicators are simulated, not confirmed live attacks.*

**Built as a cybersecurity project exploring threat intelligence and interactive data visualization.**