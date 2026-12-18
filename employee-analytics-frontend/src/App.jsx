import Login from "./components/Login";
import EmployeeSearch from "./components/EmployeeSearch";
import EmployeeProfile from "./components/EmployeeProfile";
import ManagerHierarchy from "./components/ManagerHierarchy";
import DailyActivityLogs from "./components/DailyActivityLogs";
import CompanyHierarchy from "./components/CompanyHierarchy";
import { useEffect, useState } from "react";
import {
  Users,
  CalendarCheck,
  Clock3,
  UserX,
  Activity,
  RefreshCw,
} from "lucide-react";
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { getDashboardSummary,getLoggedInUser } from "./services/api";
import "./App.css";

const COLORS = ["#16a34a", "#ef4444", "#f59e0b", "#6366f1"];

function App() {
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const [selectedManager, setSelectedManager] = useState(null);
  const [fromDate, setFromDate] = useState("2026-10-19");
const [toDate, setToDate] = useState("2026-11-17");
const [authLoading, setAuthLoading] = useState(true);
const [isAuthenticated, setIsAuthenticated] = useState(false);
const [activeView, setActiveView] = useState("dashboard");
useEffect(() => {
  let cancelled = false;

  async function checkAuthentication() {
    try {
      
const user = await getLoggedInUser();

if (cancelled) return;

const demoLoggedIn =
  sessionStorage.getItem("aakriti_ceo_login") === "true";


if (user === "Administrator" && demoLoggedIn) {
  setIsAuthenticated(true);
} else {
  setIsAuthenticated(false);
}

    } catch (error) {
      if (!cancelled) {
        console.error("Authentication check failed:", error);
        window.location.replace("/login");
      }
    } finally {
      if (!cancelled) {
        setAuthLoading(false);
      }
    }
  }

  checkAuthentication();

  return () => {
    cancelled = true;
  };
}, []);

  async function loadDashboard() {
    setLoading(true);
    setError("");

    try {
      const data = await getDashboardSummary(fromDate, toDate);
      setSummary(data);
    } catch (err) {
      console.error(err);
      setError(
        "Unable to load dashboard data. Check the Frappe connection."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadDashboard();
  }, []);

  const cards = summary
    ? [
        {
          title: "Total Employees",
          value: summary.total_employees?.toLocaleString(),
          icon: Users,
        },
        {
          title: "Attendance Rate",
          value: `${summary.attendance_percentage}%`,
          icon: CalendarCheck,
        },
        {
          title: "Average Working Hours",
          value: `${summary.average_working_hours} hrs`,
          icon: Clock3,
        },
        {
          title: "Total Absences",
          value: summary.absent_days?.toLocaleString(),
          icon: UserX,
        },
      ]
    : [];

  const chartData = summary
    ? [
        { name: "Present", value: summary.present_days },
        { name: "Absent", value: summary.absent_days },
        { name: "Leave", value: summary.leave_days },
        { name: "Holiday", value: summary.holiday_days },
      ]
    : [];

   function handleSelectEmployee(employeeId) {
  setSelectedEmployee(employeeId);
}
if (authLoading) {
  return (
    <div style={{ padding: "40px", textAlign: "center" }}>
      Checking login...
    </div>
  );
}

if (!isAuthenticated) {
  return <Login />
}
  return (
    <div className="app">
      
<aside className="sidebar">
  
<div className="brand">
  <img
    src="/aakriti-logo.png"
    alt="Aakriti Housing Logo"
    className="aakriti-logo"
  />

  <div className="brand-details">
    <h2>AAKRITI</h2>
    <p>Employee Analytics Portal</p>
  </div>
</div>

<button
  className={`nav-item ${activeView === "dashboard" ? "active" : ""}`}
  onClick={() => {
    setActiveView("dashboard");
    setSelectedEmployee(null);
    setSelectedManager(null);
  }}
>
  <Activity size={18} />
  Executive Dashboard
</button>

<button
  className={`nav-item ${
    activeView === "hierarchy" ? "active" : ""
  }`}
  onClick={() => {
    setActiveView("hierarchy");
    setSelectedEmployee(null);
    setSelectedManager(null);
  }}
>
  <Users size={18} />
  Manager Hierarchy
</button>


  

<button
  className={`nav-item ${activeView === "activity" ? "active" : ""}`}
  onClick={() => {
    setActiveView("activity");
    setSelectedEmployee(null);
    setSelectedManager(null);
  }}
>
  <Activity size={18} />
  Daily Activity Logs
</button>


  <div className="sidebar-footer">
    Employee Analytics Portal
  </div>
</aside>


      <main className="main">
        {selectedEmployee ? (
  <EmployeeProfile
    key={selectedEmployee}
    employeeId={selectedEmployee}
    onBack={() => setSelectedEmployee(null)}
  />

) : selectedManager ? (
  <ManagerHierarchy
    managerId={selectedManager}
    onBack={() => setSelectedManager(null)}
    onSelectEmployee={(id) => setSelectedEmployee(id)}
  />
) : activeView === "hierarchy" ? (
  <CompanyHierarchy
    onSelectManager={(id) => setSelectedManager(id)}
  />
) : activeView === "activity" ? (
  <DailyActivityLogs />
) : (
  <>

        <header className="header">
          <div>
            <p className="eyebrow">WORKFORCE INTELLIGENCE</p>
            <h1>Executive Dashboard</h1>
            <p className="subtitle">
              Employee attendance and productivity overview
            </p>
          </div>

<div className="date-filter">
  <label>
    From
    <input
      type="date"
      value={fromDate}
      min="2025-11-18"
      max="2026-11-17"
      onChange={(e) => setFromDate(e.target.value)}
    />
  </label>

  <label>
    To
    <input
      type="date"
      value={toDate}
      min="2025-11-18"
      max="2026-11-17"
      onChange={(e) => setToDate(e.target.value)}
    />
  </label>

  <button
    className="refresh-btn"
    onClick={loadDashboard}
    disabled={loading || !fromDate || !toDate || fromDate > toDate}
  >
    <RefreshCw size={16} />
    Apply
  </button>
</div>

          
        </header>

        {loading && <p className="notice">Loading analytics...</p>}
        {error && <p className="notice error">{error}</p>}

        {summary && !loading && (
          <>
            <section className="stats-grid">
              {cards.map((card) => {
                const Icon = card.icon;

                return (
                  <div className="stat-card" key={card.title}>
                    <div className="stat-top">
                      <span>{card.title}</span>
                      <Icon size={21} />
                    </div>
                    <div className="stat-value">{card.value}</div>
                  </div>
                );
              })}
            </section>

            <section className="charts-grid">
              <div className="panel">
                <h2>Attendance Distribution</h2>
                <p className="panel-subtitle">
                  Present, absent, leave and holiday records
                </p>

                <ResponsiveContainer width="100%" height={280}>
                  <PieChart>
                    <Pie
                      data={chartData}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={75}
                      outerRadius={105}
                      paddingAngle={3}
                    >
                      {chartData.map((item, index) => (
                        <Cell key={item.name} fill={COLORS[index]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>

                <div className="legend">
                  {chartData.map((item, index) => (
                    <div key={item.name}>
                      <span
                        className="legend-dot"
                        style={{ background: COLORS[index] }}
                      />
                      {item.name}: {item.value.toLocaleString()}
                    </div>
                  ))}
                </div>
              </div>

              

<div className="panel">
  <h2>Workforce Attendance Summary</h2>

  <p className="panel-subtitle">
    {summary.from_date} to {summary.to_date}
  </p>

  <p className="panel-subtitle">
    Combined attendance records of all employees
    during the selected date range.
  </p>

  <div className="overview-list">
    {[
      [
        "Total Employee Attendance Records",
        summary.total_attendance_records,
      ],
      [
        "Total Present Records",
        summary.present_days,
      ],
      [
        "Total Absent Records",
        summary.absent_days,
      ],
      [
        "Total Leave Records",
        summary.leave_days,
      ],
      [
        "Total Holiday Records",
        summary.holiday_days,
      ],
    ].map(([label, value]) => (
      <div key={label}>
        <span>{label}</span>
        <strong>
          {Number(value ?? 0).toLocaleString("en-IN")}
        </strong>
      </div>
    ))}
  </div>
</div>

     
            </section>
            <EmployeeSearch onSelectEmployee={handleSelectEmployee} />
          </>
        )}
        </>
)}
      </main>
    </div>
  );
}

export default App;
