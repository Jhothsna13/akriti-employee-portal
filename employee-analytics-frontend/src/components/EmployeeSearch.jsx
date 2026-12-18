
import { useEffect, useState } from "react";
import {
  Search,
  UserRound,
  LoaderCircle,
  ArrowRight,
} from "lucide-react";

import { searchEmployees } from "../services/api";

export default function EmployeeSearch({ onSelectEmployee }) {
  const [query, setQuery] = useState("");
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (query.trim().length < 2) {
      setEmployees([]);
      setError("");
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);

    const timer = setTimeout(async () => {
      try {
        const results = await searchEmployees(query.trim());

        if (!cancelled) {
          setEmployees(results || []);
          setError("");
        }
      } catch (err) {
        if (!cancelled) {
          console.error("Employee search failed:", err);
          setEmployees([]);
          setError("Unable to search employees.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 350);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query]);

  function formatDate(date) {
    if (!date) return "N/A";

    const parts = String(date).split("-");
    if (parts.length !== 3) return String(date);

    return `${parts[2]}/${parts[1]}/${parts[0]}`;
  }

  function formatHours(hours) {
    if (hours === null || hours === undefined) {
      return "N/A";
    }

    return `${Number(hours).toFixed(2)} hrs`;
  }

  return (
    <section className="panel employee-search">
      <h2>Find an Employee</h2>

      <p className="panel-subtitle">
        Search by employee ID or employee name
      </p>

      <div className="search-input-wrap">
        <Search size={19} />

        <input
          type="text"
          placeholder="Search EMP00025 or employee name..."
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />

        {loading && <LoaderCircle size={18} />}
      </div>

      {error && <p className="search-error">{error}</p>}

      {query.trim().length >= 2 && !loading && (
        <div className="employee-summary-grid">
          {employees.length === 0 && !error && (
            <p className="empty-results">
              No employees found.
            </p>
          )}

          {employees.map((employee) => (
            <div
              className="employee-summary-card"
              key={employee.employee_id}
            >
              <div className="employee-summary-header">
                <div className="employee-summary-avatar">
                  <UserRound size={22} />
                </div>

                <div>
                  <h3>{employee.employee_name}</h3>
                  <span>{employee.employee_id}</span>
                </div>
              </div>

              <div className="employee-compact-info">
                <div>
                  <small>Manager</small>
                  <strong>
                    {employee.manager_name || "Not assigned"}
                  </strong>
                </div>

                <div>
                  <small>Date of Joining</small>
                  <strong>
                    {formatDate(employee.date_of_joining)}
                  </strong>
                </div>

                <div>
                  <small>Overall Avg. Hours</small>
                  <strong>
                    {formatHours(
                      employee.overall_average_working_hours
                    )}
                  </strong>
                </div>

                <div>
                  <small>Monthly Avg. Hours</small>
                  <strong>
                    {formatHours(
                      employee.monthly_average_working_hours
                    )}
                  </strong>
                </div>

                <div>
                  <small>Avg. Daily Login</small>
                  <strong>
                    {employee.average_daily_login_time || "N/A"}
                  </strong>
                </div>
              </div>

              <button
                type="button"
                className="employee-details-btn"
                onClick={() =>
                  onSelectEmployee(employee.employee_id)
                }
              >
                View Full Details
                <ArrowRight size={17} />
              </button>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
