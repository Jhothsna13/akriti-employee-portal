
import { useEffect, useState } from "react";
import { getTopLevelManagers } from "../services/api";

export default function CompanyHierarchy({ onSelectManager }) {
  const [managers, setManagers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadManagers() {
      try {
        const result = await getTopLevelManagers();

        if (!cancelled) {
          setManagers(result.managers || []);
        }
      } catch (err) {
        if (!cancelled) {
          console.error("Failed to load managers:", err);
          setError("Unable to load company hierarchy.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadManagers();

    return () => {
      cancelled = true;
    };
  }, []);

  if (loading) {
    return <p>Loading company hierarchy...</p>;
  }

  if (error) {
    return <p className="error-message">{error}</p>;
  }

  return (
    <div className="company-hierarchy">
      <h2>Company Hierarchy</h2>
      <p>Explore the reporting structure of the organization.</p>

      <div className="hierarchy-summary">
        <h3>Top-Level Managers</h3>
        <p>Total: {managers.length}</p>
      </div>

      <div className="manager-grid">
        {managers.map((manager) => (
          <div
            className="manager-card"
            key={manager.employee_id}
          >
            <h3>{manager.employee_name}</h3>
            <p>{manager.employee_id}</p>

            <p>
              Direct Reports:{" "}
              <strong>{manager.direct_reports}</strong>
            </p>

            <button
              onClick={() =>
                onSelectManager(manager.employee_id)
              }
            >
              View Team
            </button>
          </div>
        ))}
      </div>

      {managers.length === 0 && (
        <p>No top-level managers found.</p>
      )}
    </div>
  );
}
