
import { useEffect, useState } from "react";
import {
  ArrowLeft,
  UserRound,
  CalendarDays,
} from "lucide-react";

import {
  getEmployeeDetails,
  getEmployeeAttendance,
} from "../services/api";

const DATA_END = "2026-11-17";
const DATA_START = "2025-11-18";

function dateString(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function getPresetDates(preset) {
  // Use the last available dataset date as the reference.
  const end = new Date(`${DATA_END}T12:00:00`);
  const start = new Date(end);

  if (preset === "week") {
    // Monday through Sunday, capped at dataset end.
    const weekday = (end.getDay() + 6) % 7;
    start.setDate(end.getDate() - weekday);
  } else if (preset === "month") {
    start.setDate(1);
  }

  return {
    from: dateString(start),
    to: DATA_END,
  };
}

const initialDates = {
  from: "2026-10-19",
  to: DATA_END,
};

export default function EmployeeProfile({ employeeId, onBack }) {
  const [details, setDetails] = useState(null);
  const [attendance, setAttendance] = useState(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [filterType, setFilterType] = useState("custom");
  const [fromDate, setFromDate] = useState(initialDates.from);
  const [toDate, setToDate] = useState(initialDates.to);
  const [appliedDates, setAppliedDates] = useState(initialDates);

  useEffect(() => {
    let cancelled = false;

    async function loadProfile() {
      setLoading(true);
      setError("");

      try {
        const [detailsResult, attendanceResult] =
          await Promise.all([
            getEmployeeDetails(
              employeeId,
              appliedDates.from,
              appliedDates.to
            ),
            getEmployeeAttendance(
              employeeId,
              page,
              appliedDates.from,
              appliedDates.to
            ),
          ]);

        if (!cancelled) {
          setDetails(detailsResult);
          setAttendance(attendanceResult);
        }
      } catch (err) {
        if (!cancelled) {
          console.error("Employee Profile API Error:", err);

          setError(
            err.response?.data?.message ||
              "Unable to load employee profile."
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadProfile();

    return () => {
      cancelled = true;
    };
  }, [employeeId, page, appliedDates]);

  const employee = details?.employee;
  const summary = details?.summary;

  const totalPages = attendance
    ? Math.ceil(attendance.total / attendance.page_size)
    : 1;

  function applyDates(dates) {
    if (!dates.from || !dates.to || dates.from > dates.to) {
      return;
    }

    setPage(1);
    setFromDate(dates.from);
    setToDate(dates.to);
    setAppliedDates({ ...dates });
  }

  function selectPreset(preset) {
    setFilterType(preset);

    if (preset !== "custom") {
      applyDates(getPresetDates(preset));
    }
  }

  const stats = summary
    ? [
        ["Attendance Rate", `${summary.attendance_percentage}%`],
        ["Present Days", summary.present_days],
        ["Absent Days", summary.absent_days],
        ["Leave Days", summary.leave_days],
        [
  "Average Spent Time per Day",
  `${summary.average_working_hours ?? 0} hrs`,
],
        [
          "Average Daily Login Time",
          summary.average_check_in || "N/A",
        ],
        [
          "Average Daily Logout Time",
          summary.average_check_out || "N/A",
        ],
      ]
    : [];

  return (
    <div className="profile-page">
      <button
        type="button"
        className="back-button"
        onClick={onBack}
      >
        <ArrowLeft size={17} />
        Back to Dashboard
      </button>

      {loading && (
        <p className="notice">Loading employee details...</p>
      )}

      {error && <p className="notice error">{error}</p>}

      {employee && !loading && !error && (
        <>
          <div className="profile-header panel">
            <div className="profile-avatar">
              <UserRound size={30} />
            </div>

            <div>
              <h1>{employee.employee_name}</h1>
              <p>{employee.employee_id}</p>

              <p>
                Manager:{" "}
                {employee.manager_name || "Not assigned"}
                {employee.manager_id
                  ? ` (${employee.manager_id})`
                  : ""}
              </p>

              <p>
                <CalendarDays size={15} />
                Joined:{" "}
                {employee.date_of_joining || "Not available"}
              </p>
            </div>
          </div>

          {/* DATE FILTERS */}
          <section className="panel">
            <h2>Attendance Date Filters</h2>

            <div className="employee-filter-presets">
              {[
                ["week", "This Week"],
                ["month", "This Month"],
              ].map(([value, label]) => (
                <button
                  type="button"
                  key={value}
                  className={
                    filterType === value ? "active" : ""
                  }
                  onClick={() => selectPreset(value)}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="date-filter employee-date-filter">
              <label>
                From
                <input
                  type="date"
                  min={DATA_START}
                  max={DATA_END}
                  value={fromDate}
                  onChange={(e) => {
                    setFilterType("custom");
                    setFromDate(e.target.value);
                  }}
                />
              </label>

              <label>
                To
                <input
                  type="date"
                  min={DATA_START}
                  max={DATA_END}
                  value={toDate}
                  onChange={(e) => {
                    setFilterType("custom");
                    setToDate(e.target.value);
                  }}
                />
              </label>

              <button
                type="button"
                className="refresh-btn"
                disabled={
                  !fromDate ||
                  !toDate ||
                  fromDate > toDate ||
                  fromDate < DATA_START ||
                  toDate > DATA_END
                }
                onClick={() =>
                  applyDates({
                    from: fromDate,
                    to: toDate,
                  })
                }
              >
                Apply
              </button>
            </div>
          </section>

          {/* EMPLOYEE SUMMARY METRICS */}
          <section className="profile-stats">
            {stats.map(([label, value]) => (
              <div className="stat-card" key={label}>
                <div className="stat-top">{label}</div>
                <div className="stat-value">{value}</div>
              </div>
            ))}
          </section>

          {/* DAILY ACTIVITY LOGS */}
          <section className="panel">
            <h2>Daily Activity Logs</h2>

            <p className="panel-subtitle">
              Attendance records from {appliedDates.from} to{" "}
              {appliedDates.to}
            </p>

            <div className="table-scroll">
              <table className="attendance-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Status</th>
                    <th>Login Time</th>
                    <th>Logout Time</th>
                    <th>Total Hours Worked</th>
                  </tr>
                </thead>

                <tbody>
                  {(attendance?.records || []).map((record) => (
                    <tr key={record.attendance_date}>
                      <td>{record.attendance_date}</td>

                      <td>
                        <span
                          className={`status-pill ${String(
                            record.status || ""
                          ).toLowerCase()}`}
                        >
                          {record.status}
                        </span>
                      </td>

                      <td>
                        {record.check_in?.slice(11, 16) || "—"}
                      </td>

                      <td>
                        {record.check_out?.slice(11, 16) || "—"}
                      </td>

                      <td>
                        {record.working_hours ?? "—"}
                      </td>
                    </tr>
                  ))}

                  {(attendance?.records || []).length === 0 && (
                    <tr>
                      <td colSpan={5}>
                        No attendance records found for this period.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="pagination">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
              >
                Previous
              </button>

              <span>
                Page {page} of {Math.max(1, totalPages)}
              </span>

              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </button>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
