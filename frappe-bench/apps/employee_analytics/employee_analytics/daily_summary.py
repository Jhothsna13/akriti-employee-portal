
import frappe
from frappe.utils import getdate


def refresh_daily_summary(attendance_date):
    """Recalculate summary statistics for one attendance date."""

    if not attendance_date:
        return

    attendance_date = getdate(attendance_date)

    frappe.db.sql("""
        INSERT INTO employee_daily_summary (
            attendance_date,
            total_records,
            present_days,
            absent_days,
            leave_days,
            holiday_days,
            total_working_hours,
            completed_shifts
        )
        SELECT
            %s,
            COUNT(*),
            COALESCE(SUM(status = 'Present'), 0),
            COALESCE(SUM(status = 'Absent'), 0),
            COALESCE(SUM(status = 'Leave'), 0),
            COALESCE(SUM(status = 'Holiday'), 0),
            COALESCE(SUM(
                CASE
                    WHEN status = 'Present'
                         AND check_out IS NOT NULL
                    THEN working_hours
                    ELSE 0
                END
            ), 0),
            COALESCE(SUM(
                CASE
                    WHEN status = 'Present'
                         AND check_out IS NOT NULL
                         AND working_hours IS NOT NULL
                    THEN 1
                    ELSE 0
                END
            ), 0)
        FROM `tabEmployee Activity Log`
        WHERE attendance_date = %s
        ON DUPLICATE KEY UPDATE
            total_records = VALUES(total_records),
            present_days = VALUES(present_days),
            absent_days = VALUES(absent_days),
            leave_days = VALUES(leave_days),
            holiday_days = VALUES(holiday_days),
            total_working_hours = VALUES(total_working_hours),
            completed_shifts = VALUES(completed_shifts)
    """, (attendance_date, attendance_date))


def on_attendance_change(doc, method=None):
    """Refresh summary when attendance is inserted or updated."""

    refresh_daily_summary(doc.attendance_date)

    previous = doc.get_doc_before_save()

    if previous and previous.attendance_date != doc.attendance_date:
        refresh_daily_summary(previous.attendance_date)


def on_attendance_delete(doc, method=None):
    """Refresh summary after an attendance record is deleted."""

    refresh_daily_summary(doc.attendance_date)
