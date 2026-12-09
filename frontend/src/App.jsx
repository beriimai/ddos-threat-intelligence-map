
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

  // IP reputation search state
  const [ipAddress, setIpAddress] = useState("");
  const [reputation, setReputation] = useState(null);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState("");
  const [searchedMarker, setSearchedMarker] = useState(null);

  // Fetch dashboard indicators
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
        throw new Error("Invalid threat data received");
      }

      setThreats(result.data);
      setDataSource(result.source || "SIMULATED");
      setApiStatus("CONNECTED");
      setSelectedThreat(null);
    } catch (err) {
      console.error("Threat API error:", err);
      setError(
        "Could not connect to the backend. Check whether FastAPI is running."
      );
      setApiStatus("DISCONNECTED");
      setThreats([]);
      setSelectedThreat(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchThreats();
  }, [fetchThreats]);

  // Search an IP address using AbuseIPDB
  const searchIP = async (event) => {
    event.preventDefault();

    const trimmedIP = ipAddress.trim();

    if (!trimmedIP) {
      setSearchError("Please enter an IP address.");
      setReputation(null);
      setSearchedMarker(null);
      return;
    }

    setSearching(true);
    setSearchError("");
    setReputation(null);
    setSearchedMarker(null);

    try {
      const response = await fetch(
        `${API_URL}/check-ip?ip=${encodeURIComponent(trimmedIP)}&max_age_in_days=90`
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.detail || "Unable to retrieve IP reputation."
        );
      }

      setReputation(result.data);

      // Add the searched IP to the globe only when usable coordinates exist.
      const latitude = Number(result.data.latitude);
      const longitude = Number(result.data.longitude);
      if (
        result.data.latitude !== null && result.data.latitude !== undefined &&
        result.data.longitude !== null && result.data.longitude !== undefined &&
        Number.isFinite(latitude) &&
        Number.isFinite(longitude) &&
        latitude >= -90 && latitude <= 90 &&
        longitude >= -180 && longitude <= 180
      ) {
        const score = Number(result.data.abuse_confidence_score ?? 0);
        const severity = score >= 75 ? "HIGH" : score >= 40 ? "MEDIUM" : "LOW";
        setSearchedMarker({
          ip: result.data.ip,
          country: [result.data.city, result.data.country].filter(Boolean).join(", ") || result.data.country_code || "Unknown location",
          lat: latitude,
          lng: longitude,
          severity,
          isReputation: true,
          confidenceScore: score,
          source: "AbuseIPDB reputation + approximate IP geolocation",
        });
      } else {
        setSearchedMarker(null);
      }
    } catch (err) {
      console.error("IP reputation search error:", err);
      setSearchError(err.message || "IP reputation lookup failed.");
    } finally {
      setSearching(false);
    }
  };

  const filteredThreats =
    severityFilter === "ALL"
      ? threats
      : threats.filter(
          (threat) => threat.severity === severityFilter
        );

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

  const highRiskCount = threats.filter(
    (threat) => threat.severity === "HIGH"
  ).length;

  const countryCount = new Set(
    threats.map((threat) => threat.country)
  ).size;

  const globeMarkers = searchedMarker
    ? [...filteredThreats, searchedMarker]
    : filteredThreats;

  const getReputationLabel = (score) => {
    if (score >= 75) return "HIGH ABUSE CONFIDENCE";
    if (score >= 40) return "MODERATE ABUSE CONFIDENCE";
    if (score > 0) return "LOW ABUSE CONFIDENCE";
    return "NO ABUSE CONFIDENCE";
  };

  const getReputationClass = (score) => {
    if (score >= 75) return "high";
    if (score >= 40) return "medium";
    if (score > 0) return "low";
    return "neutral";
  };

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
          <p className="eyebrow">SECURITY OPERATIONS CENTER</p>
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

      {loading && (
        <p className="empty-state">
          Loading threat data from AEGIS backend...
        </p>
      )}

      {error && <p className="error-message">{error}</p>}

      {/* Statistics */}
      <section className="stats-grid">
        <article className="stat-card">
          <p>MONITORED INDICATORS</p>
          <strong>{threats.length}</strong>
          <span>Records received from API</span>
        </article>

        <article className="stat-card">
          <p>HIGH-RISK INDICATORS</p>
          <strong className="red-text">{highRiskCount}</strong>
          <span>Simulated severity labels</span>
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

      {/* AbuseIPDB search */}
      <section className="panel reputation-panel">
        <div className="panel-heading">
          <div>
            <h3>IP Reputation Intelligence</h3>
            <p>
              Investigate an IP address using AbuseIPDB reports.
            </p>
          </div>

          <span className="panel-tag">ABUSEIPDB</span>
        </div>

        <form className="ip-search-form" onSubmit={searchIP}>
          <input
            type="text"
            value={ipAddress}
            onChange={(event) => setIpAddress(event.target.value)}
            placeholder="Enter a public IP address (e.g. 8.8.8.8)"
            aria-label="IP address to investigate"
          />

          <button type="submit" disabled={searching}>
            {searching ? "ANALYZING..." : "ANALYZE IP"}
          </button>
        </form>

        {searching && (
          <p className="search-status">
            Contacting AbuseIPDB and retrieving reputation information...
          </p>
        )}

        {searchError && (
          <p className="error-message">{searchError}</p>
        )}

        {reputation && (
          <div className="reputation-result">
            <div className="reputation-result-heading">
              <div>
                <p className="eyebrow">REPUTATION REPORT</p>
                <h4>{reputation.ip}</h4>
              </div>

              <span
                className={`reputation-label ${getReputationClass(
                  reputation.abuse_confidence_score
                )}`}
              >
                {getReputationLabel(
                  reputation.abuse_confidence_score
                )}
              </span>
            </div>

            <div className="confidence-section">
              <div className="confidence-heading">
                <span>ABUSE CONFIDENCE SCORE</span>
                <strong>
                  {reputation.abuse_confidence_score ?? 0}%
                </strong>
              </div>

              <div className="confidence-track">
                <div
                  className={`confidence-fill ${getReputationClass(
                    reputation.abuse_confidence_score
                  )}`}
                  style={{
                    width: `${Math.min(
                      100,
                      Math.max(
                        0,
                        reputation.abuse_confidence_score ?? 0
                      )
                    )}%`,
                  }}
                />
              </div>
            </div>

            <div className="reputation-stats">
              <div>
                <span>TOTAL REPORTS</span>
                <strong>{reputation.total_reports ?? 0}</strong>
              </div>

              <div>
                <span>DISTINCT REPORTERS</span>
                <strong>{reputation.distinct_reporters ?? 0}</strong>
              </div>

              <div>
                <span>COUNTRY</span>
                <strong>{reputation.country_code || "Unknown"}</strong>
              </div>

              <div>
                <span>ISP</span>
                <strong>{reputation.isp || "Unknown"}</strong>
              </div>

              <div>
                <span>DOMAIN</span>
                <strong>{reputation.domain || "Unknown"}</strong>
              </div>

              <div>
                <span>USAGE TYPE</span>
                <strong>{reputation.usage_type || "Unknown"}</strong>
              </div>
              <div>
                <span>GEOLOCATION</span>
                <strong>{[reputation.city, reputation.region, reputation.country].filter(Boolean).join(", ") || "Unavailable"}</strong>
              </div>
              <div>
                <span>APPROX. COORDINATES</span>
                <strong>{Number.isFinite(Number(reputation.latitude)) && Number.isFinite(Number(reputation.longitude)) ? `${Number(reputation.latitude).toFixed(3)}, ${Number(reputation.longitude).toFixed(3)}` : "Unavailable"}</strong>
              </div>
            </div>

            <div className="reputation-last-reported">
              <span>LAST REPORTED</span>
              <strong>
                {reputation.last_reported_at
                  ? new Date(
                      reputation.last_reported_at
                    ).toLocaleString()
                  : "No report date available"}
              </strong>
            </div>

            {reputation.is_whitelisted === true && (
              <p className="whitelist-message">
                This IP is marked as whitelisted by AbuseIPDB.
              </p>
            )}

            <p className="disclaimer">
              This is historical IP reputation information, not
              confirmation of a current attack. A score of 0% does
              not prove that an IP is harmless.
            </p>
          </div>
        )}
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

            <span className="panel-tag">3D GLOBE</span>
          </div>

          <div className="globe-stage">
            <Globe3D
              markers={globeMarkers}
              config={{}}
              className="threat-globe"
              onMarkerClick={(marker) =>
                setSelectedThreat(marker)
              }
            />

            <div className="globe-caption">
              <span>LATITUDE / LONGITUDE</span>
              <span>
                {globeMarkers.length} GLOBE MARKER
                {globeMarkers.length === 1 ? "" : "S"}
              </span>
            </div>
          </div>

          {searchedMarker && (
            <p className="search-status">
              Added {searchedMarker.ip} to the globe using approximate IP geolocation. Its colour represents AbuseIPDB reputation, not a live attack.
            </p>
          )}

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

          <div className="severity-filters">
            {["ALL", "HIGH", "MEDIUM", "LOW"].map((severity) => (
              <button
                key={severity}
                type="button"
                className={`filter-button ${
                  severityFilter === severity ? "active" : ""
                }`}
                aria-pressed={severityFilter === severity}
                onClick={() => handleFilterChange(severity)}
              >
                {severity}
              </button>
            ))}
          </div>

          <div className="threat-list">
            {filteredThreats.length > 0 ? (
              filteredThreats.map((threat) => (
                <button
                  type="button"
                  className={`threat-row ${
                    selectedThreat?.ip === threat.ip ? "selected" : ""
                  }`}
                  key={threat.ip}
                  onClick={() => setSelectedThreat(threat)}
                  aria-pressed={selectedThreat?.ip === threat.ip}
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

          <div className="selected-details">
            <p className="eyebrow">SELECTED INDICATOR</p>

            {selectedThreat &&
            (selectedThreat.isReputation || filteredThreats.some(
              (threat) => threat.ip === selectedThreat.ip
            )) ? (
              <>
                <strong>{selectedThreat.ip}</strong>
                <p>Location: {selectedThreat.country}</p>
                <p>{selectedThreat.isReputation ? "Abuse confidence" : "Demo severity"}: {selectedThreat.isReputation ? `${selectedThreat.confidenceScore}%` : selectedThreat.severity}</p>
                {selectedThreat.isReputation && <p>Indicator type: Historical IP reputation</p>}
                <p>
                  Coordinates: {selectedThreat.lat},{" "}
                  {selectedThreat.lng}
                </p>
              </>
            ) : (
              <p>
                Select an indicator above or click a globe marker
                to inspect it.
              </p>
            )}
          </div>

          <button
            type="button"
            className="filter-button refresh-button"
            onClick={fetchThreats}
            disabled={loading}
          >
            {loading ? "REFRESHING..." : "REFRESH THREAT DATA"}
          </button>

          <p className="disclaimer">
            These are reserved documentation IP addresses used for
            illustration. Their locations and severity labels are
            simulated, not confirmed attacks.
          </p>
        </article>
      </section>

      <footer className="footer">
        <span>AEGIS THREAT INTELLIGENCE</span>
        <span>
          PROTOTYPE BUILD · IP REPUTATION + APPROXIMATE GEOLOCATION ENABLED
        </span>
      </footer>
    </main>
  );
}

export default App;
