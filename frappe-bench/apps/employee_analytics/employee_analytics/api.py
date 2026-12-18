
import frappe
from frappe.utils import flt, getdate

@frappe.whitelist()
def get_dashboard_summary(from_date=None, to_date=None):
    frappe.only_for(("System Manager", "Analytics Executive"))

    from frappe.utils import getdate, add_days, nowdate

    if not to_date:
        to_date = add_days(nowdate(), -1)

    if not from_date:
        from_date = add_days(to_date, -29)

    from_date = getdate(from_date)
    to_date = getdate(to_date)

    if from_date > to_date:
        frappe.throw("From date cannot be after To date")

    result = frappe.db.sql("""
        SELECT
            COALESCE(SUM(total_records), 0) AS total_attendance_records,
            COALESCE(SUM(present_days), 0) AS present_days,
            COALESCE(SUM(absent_days), 0) AS absent_days,
            COALESCE(SUM(leave_days), 0) AS leave_days,
            COALESCE(SUM(holiday_days), 0) AS holiday_days,
            COALESCE(SUM(total_working_hours), 0) AS total_working_hours,
            COALESCE(SUM(completed_shifts), 0) AS completed_shifts
        FROM employee_daily_summary
        WHERE attendance_date BETWEEN %s AND %s
    """, (from_date, to_date), as_dict=True)[0]

    total_employees = frappe.db.count("Employee")

    present = int(result["present_days"])
    absent = int(result["absent_days"])
    leave = int(result["leave_days"])
    holiday = int(result["holiday_days"])
    total_records = int(result["total_attendance_records"])

    eligible_days = present + absent + leave

    attendance_percentage = (
        round(present * 100 / eligible_days, 2)
        if eligible_days else 0
    )

    completed_shifts = int(result["completed_shifts"])

    average_working_hours = (
        round(
            float(result["total_working_hours"]) / completed_shifts,
            2
        )
        if completed_shifts else 0
    )

    return {
        "total_employees": total_employees,
        "total_attendance_records": total_records,
        "present_days": present,
        "absent_days": absent,
        "leave_days": leave,
        "holiday_days": holiday,
        "attendance_percentage": attendance_percentage,
        "average_working_hours": average_working_hours,
        "from_date": str(from_date),
        "to_date": str(to_date),
    }


@frappe.whitelist()
def search_employees(query=None):
    frappe.only_for(("System Manager", "Analytics Executive"))

    query = (query or "").strip()

    if len(query) < 2:
        return []

    escaped = (
        query.replace("\\", "\\\\")
        .replace("%", "\\%")
        .replace("_", "\\_")
    )
    search_term = f"%{escaped}%"

    employees = frappe.db.sql(
        """
        SELECT
            e.name AS employee_id,
            e.employee_name,
            e.manager,
            m.employee_name AS manager_name,
            e.date_of_joining
        FROM `tabEmployee` e
        LEFT JOIN `tabEmployee` m
            ON e.manager = m.name
        WHERE e.employee_id LIKE %s
           OR e.employee_name LIKE %s
        ORDER BY
            CASE WHEN e.employee_id = %s THEN 0 ELSE 1 END,
            e.employee_name,
            e.name
        LIMIT 20
        """,
        (search_term, search_term, query),
        as_dict=True,
    )

    if not employees:
        return []

    # Read only matching employees' attendance records.
    employee_ids = [e.employee_id for e in employees]
    placeholders = ", ".join(["%s"] * len(employee_ids))

    averages = frappe.db.sql(
        f"""
        SELECT
            employee,

            ROUND(AVG(
                CASE
                    WHEN status = 'Present'
                         AND check_in IS NOT NULL
                         AND check_out IS NOT NULL
                    THEN working_hours
                END
            ), 2) AS overall_avg_hours,

            ROUND(AVG(
                CASE
                    WHEN status = 'Present'
                         AND check_in IS NOT NULL
                         AND check_out IS NOT NULL
                         AND attendance_date
                             BETWEEN '2026-11-01'
                                 AND '2026-11-17'
                    THEN working_hours
                END
            ), 2) AS monthly_avg_hours,

            TIME_FORMAT(
                SEC_TO_TIME(ROUND(AVG(
                    CASE
                        WHEN status = 'Present'
                             AND check_in IS NOT NULL
                             AND attendance_date
                                 BETWEEN '2026-11-01'
                                     AND '2026-11-17'
                        THEN TIME_TO_SEC(TIME(check_in))
                    END
                ))),
                '%%H:%%i'
            ) AS average_login_time

        FROM `tabEmployee Activity Log`
        WHERE employee IN ({placeholders})
        GROUP BY employee
        """,
        tuple(employee_ids),
        as_dict=True,
    )

    average_map = {row.employee: row for row in averages}

    for employee in employees:
        avg = average_map.get(employee.employee_id)

        employee["overall_average_working_hours"] = (
            float(avg.overall_avg_hours)
            if avg and avg.overall_avg_hours is not None
            else None
        )

        employee["monthly_average_working_hours"] = (
            float(avg.monthly_avg_hours)
            if avg and avg.monthly_avg_hours is not None
            else None
        )

        employee["average_daily_login_time"] = (
            avg.average_login_time
            if avg else None
        )

        if employee.date_of_joining:
            employee["date_of_joining"] = str(
                employee.date_of_joining
            )

    return employees





@frappe.whitelist()
def get_employee_details(employee_id, from_date=None, to_date=None):
    """Return an employee profile and attendance summary."""

    frappe.only_for(("System Manager", "Analytics Executive"))

    from datetime import date, timedelta

    employee_id = (employee_id or "").strip()

    if not employee_id:
        frappe.throw("Employee ID is required.")

    if not frappe.db.exists("Employee", employee_id):
        frappe.throw("Employee not found.", frappe.DoesNotExistError)

    employee = frappe.db.get_value(
        "Employee",
        employee_id,
        ["employee_id", "employee_name", "manager", "date_of_joining"],
        as_dict=True,
    )

    # Default to the last 30 days of the generated dataset.
    end_date = date(2026, 11, 17)
    start_date = end_date - timedelta(days=29)

    from_date = getdate(from_date or start_date)
    to_date = getdate(to_date or end_date)

    if from_date > to_date:
        frappe.throw("From Date cannot be after To Date.")

    summary = frappe.db.sql(
        """
        SELECT
            COUNT(*) AS total_days,
            SUM(CASE WHEN status = 'Present'
                THEN 1 ELSE 0 END) AS present_days,
            SUM(CASE WHEN status = 'Absent'
                THEN 1 ELSE 0 END) AS absent_days,
            SUM(CASE WHEN status = 'Leave'
                THEN 1 ELSE 0 END) AS leave_days,
            SUM(CASE WHEN status = 'Holiday'
                THEN 1 ELSE 0 END) AS holiday_days,
            AVG(CASE WHEN status = 'Present'
                AND check_out IS NOT NULL
                THEN working_hours ELSE NULL END) AS avg_working_hours,
            AVG(CASE WHEN status = 'Present'
                AND check_in IS NOT NULL
                THEN TIME_TO_SEC(TIME(check_in))
                ELSE NULL END) AS avg_check_in_seconds,
            AVG(CASE WHEN status = 'Present'
                AND check_out IS NOT NULL
                THEN TIME_TO_SEC(TIME(check_out))
                ELSE NULL END) AS avg_check_out_seconds
        FROM `tabEmployee Activity Log`
        WHERE employee = %s
          AND attendance_date BETWEEN %s AND %s
        """,
        (employee_id, from_date, to_date),
        as_dict=True,
    )[0]

    # Overall and monthly employee averages.
    # Only completed Present records contribute to working hours.
    averages = frappe.db.sql(
        """
        SELECT
            AVG(
                CASE
                    WHEN status = 'Present'
                         AND check_in IS NOT NULL
                         AND check_out IS NOT NULL
                    THEN working_hours
                    ELSE NULL
                END
            ) AS overall_avg_hours,

            AVG(
                CASE
                    WHEN status = 'Present'
                         AND check_in IS NOT NULL
                         AND check_out IS NOT NULL
                         AND attendance_date BETWEEN %s AND %s
                    THEN working_hours
                    ELSE NULL
                END
            ) AS monthly_avg_hours

        FROM `tabEmployee Activity Log`
        WHERE employee = %s
        """,
        (
            to_date.replace(day=1),
            to_date,
            employee_id,
        ),
        as_dict=True,
    )[0]

    present = int(summary.present_days or 0)
    absent = int(summary.absent_days or 0)
    eligible = present + absent

    def format_average_time(seconds):
        if seconds is None:
            return None

        total_minutes = round(float(seconds) / 60)
        hours, minutes = divmod(total_minutes, 60)

        return f"{hours % 24:02d}:{minutes:02d}"

    manager_name = None

    if employee.manager:
        manager_name = frappe.db.get_value(
            "Employee", employee.manager, "employee_name"
        )

    return {
        "employee": {
            "employee_id": employee.employee_id,
            "employee_name": employee.employee_name,
            "manager_id": employee.manager,
            "manager_name": manager_name,
            "date_of_joining": str(employee.date_of_joining)
                if employee.date_of_joining else None,
        },
        "summary": {
            "total_days": int(summary.total_days or 0),
            "present_days": present,
            "absent_days": absent,
            "leave_days": int(summary.leave_days or 0),
            "holiday_days": int(summary.holiday_days or 0),
            "attendance_percentage": round(
                present * 100 / eligible, 2
            ) if eligible else 0,
            "average_working_hours": round(
                flt(summary.avg_working_hours), 2
            ),

            "overall_average_working_hours": round(
                flt(averages.overall_avg_hours), 2
            ),
            "monthly_average_working_hours": round(
                flt(averages.monthly_avg_hours), 2
            ),

            "average_check_in": format_average_time(
                summary.avg_check_in_seconds
            ),
            "average_check_out": format_average_time(
                summary.avg_check_out_seconds
            ),
        },
        "from_date": str(from_date),
        "to_date": str(to_date),
    }


@frappe.whitelist()
def get_employee_attendance(
    employee_id, from_date=None, to_date=None, page=1, page_size=20
):
    """Return paginated daily attendance records."""

    frappe.only_for(("System Manager", "Analytics Executive"))

    if not frappe.db.exists("Employee", employee_id):
        frappe.throw("Employee not found.", frappe.DoesNotExistError)

    from datetime import date, timedelta

    end_date = date(2026, 11, 17)
    start_date = end_date - timedelta(days=29)

    from_date = getdate(from_date or start_date)
    to_date = getdate(to_date or end_date)

    if from_date > to_date:
        frappe.throw("From Date cannot be after To Date.")

    page = max(1, int(page))
    page_size = min(100, max(1, int(page_size)))
    offset = (page - 1) * page_size

    total = frappe.db.sql(
        """
        SELECT COUNT(*)
        FROM `tabEmployee Activity Log`
        WHERE employee = %s
          AND attendance_date BETWEEN %s AND %s
        """,
        (employee_id, from_date, to_date),
    )[0][0]

    records = frappe.db.sql(
        """
        SELECT
            attendance_date,
            status,
            check_in,
            check_out,
            working_hours,
            remarks
        FROM `tabEmployee Activity Log`
        WHERE employee = %s
          AND attendance_date BETWEEN %s AND %s
        ORDER BY attendance_date DESC
        LIMIT %s OFFSET %s
        """,
        (employee_id, from_date, to_date, page_size, offset),
        as_dict=True,
    )

    return {
        "employee_id": employee_id,
        "total": total,
        "page": page,
        "page_size": page_size,
        "records": records,
    }


@frappe.whitelist()
def get_manager_hierarchy(manager_id, max_depth=10):
    """Return a manager's reporting hierarchy."""

    frappe.only_for(("System Manager", "Analytics Executive"))

    manager_id = (manager_id or "").strip()
    max_depth = min(20, max(1, int(max_depth)))

    if not frappe.db.exists("Employee", manager_id):
        frappe.throw("Manager employee not found.")

    manager = frappe.db.get_value(
        "Employee",
        manager_id,
        ["employee_id", "employee_name", "manager"],
        as_dict=True,
    )

    # Find all descendants using a recursive SQL query.
    # UNION (not UNION ALL) prevents revisiting the same
    # employee at the same depth, while the depth limit
    # ensures the query terminates.
    reports = frappe.db.sql(
        """
        WITH RECURSIVE reporting_tree AS (
            SELECT
                employee_id,
                employee_name,
                manager,
                1 AS depth
            FROM `tabEmployee`
            WHERE manager = %s

            UNION ALL

            SELECT
                e.employee_id,
                e.employee_name,
                e.manager,
                rt.depth + 1
            FROM `tabEmployee` e
            INNER JOIN reporting_tree rt
                ON e.manager = rt.employee_id
            WHERE rt.depth < %s
        )
        SELECT
            employee_id,
            employee_name,
            manager AS manager_id,
            depth
        FROM reporting_tree
        ORDER BY depth, employee_name
        """,
        (manager_id, max_depth),
        as_dict=True,
    )

    direct_reports = [
        report for report in reports
        if report.depth == 1
    ]

    return {
        "manager": {
            "employee_id": manager.employee_id,
            "employee_name": manager.employee_name,
            "reports_to": manager.manager,
        },
        "direct_reports_count": len(direct_reports),
        "total_reports_count": len(reports),
        "direct_reports": direct_reports,
        "all_reports": reports,
        "max_depth": max_depth,
    }


@frappe.whitelist()
def get_manager_direct_reports(manager_id, page=1, page_size=20):
    frappe.only_for(("System Manager", "Analytics Executive"))

    page = max(1, frappe.utils.cint(page))
    page_size = min(100, max(1, frappe.utils.cint(page_size)))

    manager = frappe.db.get_value(
        "Employee",
        {"employee_id": manager_id},
        ["employee_id", "employee_name"],
        as_dict=True
    )

    if not manager:
        frappe.throw("Manager not found")

    total = frappe.db.count(
        "Employee",
        {"manager": manager_id}
    )

    employees = frappe.get_all(
        "Employee",
        filters={"manager": manager_id},
        fields=["employee_id", "employee_name", "manager"],
        order_by="employee_id asc",
        start=(page - 1) * page_size,
        page_length=page_size
    )

    return {
        "manager": manager,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": max(1, (total + page_size - 1) // page_size),
        "employees": employees
    }


@frappe.whitelist()
def get_daily_activity_logs(
    date=None,
    employee_id=None,
    page=1,
    page_size=20
):
    frappe.only_for(("System Manager", "Analytics Executive"))

    from frappe.utils import getdate, nowdate

    page = max(int(page), 1)
    page_size = min(max(int(page_size), 1), 100)
    offset = (page - 1) * page_size

    selected_date = getdate(date) if date else getdate(nowdate())

    filters = {
        "attendance_date": selected_date
    }

    if employee_id:
        filters["employee"] = employee_id

    total = frappe.db.count(
        "Employee Activity Log",
        filters=filters
    )

    records = frappe.get_all(
        "Employee Activity Log",
        filters=filters,
        fields=[
            "employee",
            "attendance_date",
            "status",
            "check_in",
            "check_out",
            "working_hours",
            "remarks"
        ],
        order_by="employee asc",
        start=offset,
        page_length=page_size
    )

    return {
        "date": str(selected_date),
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size,
        "records": records
    }

@frappe.whitelist()
def get_top_level_managers():
    frappe.only_for(("System Manager", "Analytics Executive"))

    managers = frappe.db.sql("""
        SELECT
            e.employee_id,
            e.employee_name,
            (
                SELECT COUNT(*)
                FROM `tabEmployee` AS r
                WHERE r.manager = e.employee_id
            ) AS direct_reports
        FROM `tabEmployee` AS e
        WHERE e.manager IS NULL OR e.manager = ''
        ORDER BY e.employee_id
    """, as_dict=True)

    return {
        "total": len(managers),
        "managers": managers
    }
