
import { useState, useEffect, useCallback } from "react";
import Globe3D from "./components/ui/3d-globe";
import "./App.css";

const API_URL = "http://127.0.0.1:8000";

function App() {
  const [selectedThreat, setSelectedThreat] = useState(null);
  const [severityFilter, setSeverityFilter] = useState("ALL");

  const [threats, setThreats] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [apiStatus, setApiStatus] = useState("CONNECTING");
  const [dataSource, setDataSource] = useState("SIMULATED");

  // Fetch threat data from FastAPI
  const fetchThreats = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(`${API_URL}/threats`);

      if (!response.ok) {
        throw new Error(`Backend returned ${response.status}`);
      }

      const result = await response.json();

      if (!Array.isArray(result.data)) {
        throw new Error("Invalid threat data received from backend");
      }

      setThreats(result.data);
      setDataSource(result.source || "SIMULATED");
      setApiStatus("CONNECTED");
      setSelectedThreat(null);
    } catch (err) {
      console.error("Threat API error:", err);
      setError("Could not connect to the backend. Check whether FastAPI is running.");
      setApiStatus("DISCONNECTED");
      setThreats([]);
      setSelectedThreat(null);
    } finally {
      setLoading(false);
    }
  }, []);

  // Fetch data when the dashboard loads
  useEffect(() => {
    fetchThreats();
  }, [fetchThreats]);

  // Filter threats based on severity
  const filteredThreats =
    severityFilter === "ALL"
      ? threats
      : threats.filter(
          (threat) => threat.severity === severityFilter
        );

  // Handle filter changes
  const handleFilterChange = (severity) => {
    setSeverityFilter(severity);

    if (
      severity !== "ALL" &&
      selectedThreat &&
      selectedThreat.severity !== severity
    ) {
      setSelectedThreat(null);
    }
  };

  // Calculate dashboard statistics
  const highRiskCount = threats.filter(
    (threat) => threat.severity === "HIGH"
  ).length;

  const countryCount = new Set(
    threats.map((threat) => threat.country)
  ).size;

  return (
    <main className="dashboard">

      {/* Header */}
      <header className="topbar">
        <div className="brand">
          <div className="brand-icon">⌁</div>

          <div>
            <h1>
              AEGIS<span> / THREAT INTELLIGENCE</span>
            </h1>
            <p>GLOBAL NETWORK MONITOR</p>
          </div>
        </div>

        <div className="system-status">
          <span
            className={`status-dot ${
              apiStatus === "CONNECTED" ? "connected" : ""
            }`}
          />
          {apiStatus}
        </div>
      </header>

      {/* Dashboard heading */}
      <section className="overview">
        <div>
          <p className="eyebrow">
            SECURITY OPERATIONS CENTER
          </p>

          <h2>Global Threat Map</h2>

          <p className="subtitle">
            Explore the global threat landscape from one place.
          </p>
        </div>

        <div className="demo-label">
          {dataSource === "SIMULATED"
            ? "SIMULATED DATA · NOT LIVE ATTACKS"
            : `DATA SOURCE · ${dataSource}`}
        </div>
      </section>

      {/* Loading and error messages */}
      {loading && (
        <p className="empty-state">
          Loading threat data from AEGIS backend...
        </p>
      )}

      {error && (
        <p className="empty-state">
          {error}
        </p>
      )}

      {/* Statistics */}
      <section className="stats-grid">
        <article className="stat-card">
          <p>MONITORED INDICATORS</p>
          <strong>{threats.length}</strong>
          <span>Records received from API</span>
        </article>

        <article className="stat-card">
          <p>HIGH-RISK INDICATORS</p>

          <strong className="red-text">
            {highRiskCount}
          </strong>

          <span>Sample records</span>
        </article>

        <article className="stat-card">
          <p>COUNTRIES REPRESENTED</p>

          <strong>{countryCount}</strong>

          <span>Sample locations</span>
        </article>

        <article className="stat-card">
          <p>BACKEND CONNECTION</p>

          <strong
            className={
              apiStatus === "CONNECTED"
                ? "green-text"
                : "amber-text"
            }
          >
            {apiStatus}
          </strong>

          <span>FastAPI server status</span>
        </article>
      </section>

      {/* Main dashboard */}
      <section className="main-grid">

        {/* Globe */}
        <article className="panel globe-panel">
          <div className="panel-heading">
            <div>
              <h3>Global Activity</h3>
              <p>Three-dimensional geographic view</p>
            </div>

            <span className="panel-tag">
              3D GLOBE
            </span>
          </div>

          <div className="globe-stage">
            <Globe3D
              markers={filteredThreats}
              config={{}}
              className="threat-globe"
              onMarkerClick={(marker) =>
                setSelectedThreat(marker)
              }
            />

            <div className="globe-caption">
              <span>LATITUDE / LONGITUDE</span>

              <span>
                {filteredThreats.length} SAMPLE MARKER
                {filteredThreats.length === 1 ? "" : "S"}
              </span>
            </div>
          </div>

          <div className="legend">
            <span>
              <i className="legend-dot high" />
              High risk
            </span>

            <span>
              <i className="legend-dot medium" />
              Medium risk
            </span>

            <span>
              <i className="legend-dot low" />
              Low risk
            </span>
          </div>
        </article>

        {/* Threat indicators */}
        <article className="panel threat-panel">
          <div className="panel-heading">
            <div>
              <h3>Threat Indicators</h3>
              <p>Records received from AEGIS API</p>
            </div>

            <span className="count-badge">
              {filteredThreats.length}
            </span>
          </div>

          {/* Severity filters */}
          <div className="severity-filters">
            {["ALL", "HIGH", "MEDIUM", "LOW"].map(
              (severity) => (
                <button
                  key={severity}
                  type="button"
                  className={`filter-button ${
                    severityFilter === severity ? "active" : ""
                  }`}
                  aria-pressed={severityFilter === severity}
                  onClick={() =>
                    handleFilterChange(severity)
                  }
                >
                  {severity}
                </button>
              )
            )}
          </div>

          {/* Threat list */}
          <div className="threat-list">
            {filteredThreats.length > 0 ? (
              filteredThreats.map((threat) => (
                <button
                  type="button"
                  className={`threat-row ${
                    selectedThreat?.ip === threat.ip
                      ? "selected"
                      : ""
                  }`}
                  key={threat.ip}
                  onClick={() =>
                    setSelectedThreat(threat)
                  }
                  aria-pressed={
                    selectedThreat?.ip === threat.ip
                  }
                >
                  <span
                    className={`severity-icon ${
                      (threat.severity || "LOW").toLowerCase()
                    }`}
                  >
                    ●
                  </span>

                  <span className="threat-info">
                    <strong>{threat.ip}</strong>
                    <small>{threat.country}</small>
                  </span>

                  <span
                    className={`severity ${
                      (threat.severity || "LOW").toLowerCase()
                    }`}
                  >
                    {threat.severity}
                  </span>
                </button>
              ))
            ) : (
              <p className="empty-state">
                {loading
                  ? "Loading indicators..."
                  : "No indicators match this filter."}
              </p>
            )}
          </div>

          {/* Selected threat details */}
          <div className="selected-details">
            <p className="eyebrow">
              SELECTED INDICATOR
            </p>

            {selectedThreat &&
            filteredThreats.some(
              (threat) => threat.ip === selectedThreat.ip
            ) ? (
              <>
                <strong>{selectedThreat.ip}</strong>

                <p>
                  Location: {selectedThreat.country}
                </p>

                <p>
                  Demo severity: {selectedThreat.severity}
                </p>

                <p>
                  Coordinates: {selectedThreat.lat},{" "}
                  {selectedThreat.lng}
                </p>
              </>
            ) : (
              <p>
                Select an indicator above or click a globe
                marker to inspect it.
              </p>
            )}
          </div>

          {/* Refresh button */}
          <button
            type="button"
            className="filter-button"
            onClick={fetchThreats}
            disabled={loading}
          >
            {loading ? "REFRESHING..." : "REFRESH THREAT DATA"}
          </button>

          <p className="disclaimer">
            These are reserved documentation IP addresses
            used for illustration. Their locations and
            severity labels are simulated, not confirmed
            attacks.
          </p>
        </article>
      </section>

      {/* Footer */}
      <footer className="footer">
        <span>AEGIS THREAT INTELLIGENCE</span>

        <span>
          PROTOTYPE BUILD · EXTERNAL FEEDS NOT CONNECTED
        </span>
      </footer>
    </main>
  );
}

export default App;
