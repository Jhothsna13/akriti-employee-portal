
import { useEffect, useState } from "react";
import { Users, UserRound, ArrowLeft } from "lucide-react";
import { getManagerDirectReports } from "../services/api";
export default function ManagerHierarchy({ managerId, onBack, onSelectEmployee }) {
  const [data, setData] = useState(null);
  const [page, setPage] = useState(1);
  const [currentManager, setCurrentManager] = useState(managerId);
const [managerHistory, setManagerHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadHierarchy() {
      setLoading(true);
      setError("");

      try {
        const result = await getManagerDirectReports(currentManager, page, 20);

        if (!cancelled) setData(result);
      } catch {
        if (!cancelled) {
          setError("Unable to load manager hierarchy.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadHierarchy();

    return () => {
      cancelled = true;
    };
  }, [currentManager, page]);

function openManager(employeeId) {
  setManagerHistory((previous) => [
    ...previous,
    currentManager,
  ]);

  setCurrentManager(employeeId);
  setPage(1);
}

function goToPreviousManager() {
  if (managerHistory.length === 0) {
    onBack();
    return;
  }

  const previousManager =
    managerHistory[managerHistory.length - 1];

  setManagerHistory((previous) =>
    previous.slice(0, -1)
  );

  setCurrentManager(previousManager);
  setPage(1);
}


const visibleReports = data?.employees || [];
const totalPages = data?.total_pages || 1;

  return (
    <div className="hierarchy-page">
      
<button
  className="back-button"
  onClick={goToPreviousManager}
>
  <ArrowLeft size={17} />
  {managerHistory.length > 0
    ? "Back to Previous Manager"
    : "Back to Dashboard"}
</button>


      <h1>Manager Hierarchy</h1>
      <p className="subtitle">Reporting structure and team relationships</p>

      {loading && <p className="notice">Loading hierarchy...</p>}
      {error && <p className="notice error">{error}</p>}

      {data && !loading && (
        <>
          <div className="panel hierarchy-manager">
            <UserRound size={28} />
            <div>
              <h2>{data.manager.employee_name}</h2>
              <p>{data.manager.employee_id}</p>
            </div>
          </div>

          <div className="hierarchy-stats">
            <div className="stat-card">
              <div className="stat-top">Direct Reports</div>
              <div className="stat-value">{data.total}</div>
            </div>
            <div className="stat-card">
              <div className="stat-top">Showing on this Page</div>
              <div className="stat-value">{visibleReports.length}</div>
            </div>
          </div>

          <div className="panel">
            <h2>Reporting Employees</h2>
            <p className="panel-subtitle">
              Select an employee to view their profile
            </p>

            <div className="hierarchy-list">
              
{visibleReports.map((employee) => (
  <div
    key={employee.employee_id}
    className="hierarchy-employee hierarchy-employee-row"
  >
    <Users size={17} />

    <div className="hierarchy-employee-info">
      <strong>{employee.employee_name}</strong>
      <small>{employee.employee_id}</small>
    </div>

    <div className="hierarchy-actions">
      {Number(employee.direct_reports) > 0 && (
  <button onClick={() => openManager(employee.employee_id)}>
    View Team
  </button>
)}

      <button
        type="button"
        className="hierarchy-action-btn secondary"
        onClick={() => onSelectEmployee(employee.employee_id)}
      >
        View Profile
      </button>
    </div>
  </div>
))}
              {visibleReports.length === 0 && (
                <p className="empty-results">No reporting employees found.</p>
              )}
            </div>

{data.total > 0 && (
  <div className="hierarchy-pagination">
    <button
      disabled={page === 1}
      onClick={() => setPage((p) => p - 1)}
    >
      Previous
    </button>

    <span>
      Page {page} of {totalPages}
    </span>

    <button
      disabled={page >= totalPages}
      onClick={() => setPage((p) => p + 1)}
    >
      Next
    </button>
  </div>
)}

          </div>
        </>
      )}
    </div>
  );
}
