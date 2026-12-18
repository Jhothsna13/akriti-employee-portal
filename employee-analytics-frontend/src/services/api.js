
import axios from "axios";

const api = axios.create({
  baseURL: "/api/method",
  withCredentials: true,
});


export async function getDashboardSummary(fromDate, toDate) {
  const response = await api.get(
    "/employee_analytics.api.get_dashboard_summary",
    {
      params: {
        from_date: fromDate,
        to_date: toDate,
      },
    }
  );

  return response.data.message;
}



export async function searchEmployees(query) {
  const response = await api.get(
    "/employee_analytics.api.search_employees",
    {
      params: { query },
    }
  );

  return response.data.message;
}


export async function getEmployeeDetails(
  employeeId,
  fromDate,
  toDate
) {
  const response = await api.get(
    "/employee_analytics.api.get_employee_details",
    {
      params: {
        employee_id: employeeId,
        from_date: fromDate,
        to_date: toDate,
      },
    }
  );

  return response.data.message;
}

export async function getEmployeeAttendance(
  employeeId,
  page = 1,
  fromDate,
  toDate
) {
  const response = await api.get(
    "/employee_analytics.api.get_employee_attendance",
    {
      params: {
        employee_id: employeeId,
        page,
        page_size: 10,
        from_date: fromDate,
        to_date: toDate,
      },
    }
  );

  return response.data.message;
}

export async function getManagerHierarchy(managerId, maxDepth = 5) {
  const response = await api.get(
    "/employee_analytics.api.get_manager_hierarchy",
    {
      params: {
        manager_id: managerId,
        max_depth: maxDepth,
      },
    }
  );

  return response.data.message;
}


export async function getManagerDirectReports(
  managerId,
  page = 1,
  pageSize = 20
) {
  const response = await api.get(
    "/employee_analytics.api.get_manager_direct_reports",
    {
      params: {
        manager_id: managerId,
        page,
        page_size: pageSize,
      },
    }
  );

  return response.data.message;
}
export const getLoggedInUser = async () => {
  const response = await api.get("/frappe.auth.get_logged_user");
  return response.data.message;
};


export const getDailyActivityLogs = async (
  date,
  employeeId = "",
  page = 1
) => {
  const response = await api.get(
    "/employee_analytics.api.get_daily_activity_logs",
    {
      params: {
        date,
        employee_id: employeeId || undefined,
        page,
        page_size: 20,
      },
    }
  );

  return response.data.message;
};

export const getTopLevelManagers = async () => {
  const response = await api.get(
    "/employee_analytics.api.get_top_level_managers"
  );

  return response.data.message;
};


export default api;
