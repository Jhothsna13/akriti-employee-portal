
import { useEffect, useState } from "react";
import { getDailyActivityLogs } from "../services/api";

function getYesterday() {
  const date = new Date();
  date.setDate(date.getDate() - 1);

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

export default function DailyActivityLogs() {
  const [date, setDate] = useState(getYesterday);
  const [employeeInput, setEmployeeInput] = useState("");
  const [employeeId, setEmployeeId] = useState("");
  const [page, setPage] = useState(1);

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadLogs() {
      setLoading(true);
      setError("");

      try {
        const result = await getDailyActivityLogs(
          date,
          employeeId,
          page
        );

        if (!cancelled) {
          setData(result);
        }
      } catch (err) {
        if (!cancelled) {
          console.error("Daily Activity Logs API Error:", err);
          setError(
            err.response?.data?.message ||
              "Unable to load daily activity logs."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadLogs();

    return () => {
      cancelled = true;
    };
  }, [date, employeeId, page]);

  function applyEmployeeFilter(event) {
    event.preventDefault();
    setPage(1);
    setEmployeeId(employeeInput.trim());
  }

  function changeDate(event) {
    setDate(event.target.value);
    setPage(1);
  }

  return (
    <div className="daily-activity-page">
      <h2>Daily Activity Logs</h2>
      <p>
        View company-wide employee attendance and working hours.
      </p>

      <div className="activity-filters">
        <label>
          Attendance Date
          <input
            type="date"
            value={date}
            onChange={changeDate}
          />
        </label>

        <form onSubmit={applyEmployeeFilter}>
          <label>
            Employee ID
            <input
              type="text"
              placeholder="e.g. EMP00010"
              value={employeeInput}
              onChange={(event) =>
                setEmployeeInput(event.target.value)
              }
            />
          </label>

          <button type="submit">Apply Filter</button>
        </form>
      </div>

      {loading && <p>Loading activity logs...</p>}

      {error && <p className="error-message">{error}</p>}

      {!loading && !error && data && (
        <>
          <p>
            Total Records: <strong>{data.total}</strong>
          </p>

          <div className="activity-table-wrapper">
            <table className="activity-table">
              <thead>
                <tr>
                  <th>Employee ID</th>
                  <th>Date</th>
                  <th>Status</th>
                  <th>Check In</th>
                  <th>Check Out</th>
                  <th>Working Hours</th>
                  <th>Remarks</th>
                </tr>
              </thead>

              <tbody>
                {data.records?.map((record, index) => (
                  <tr key={`${record.employee}-${index}`}>
                    <td>{record.employee}</td>
                    <td>{record.attendance_date}</td>
                    <td>{record.status}</td>
                    <td>{record.check_in || "—"}</td>
                    <td>{record.check_out || "—"}</td>
                    <td>
                      {record.working_hours ?? 0}
                    </td>
                    <td>{record.remarks || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {data.records?.length === 0 && (
            <p>No activity records found for these filters.</p>
          )}

          <div className="activity-pagination">
            <button
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
            >
              Previous
            </button>

            <span>
              Page {page} of {data.total_pages || 1}
            </span>

            <button
              disabled={page >= data.total_pages}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
            </button>
          </div>
        </>
      )}
    </div>
  );
}
