
import random
from datetime import date, datetime, time, timedelta

import frappe


END_DATE = date(2026, 11, 17)


def generate_attendance(employee_limit=10, days=7):
    random.seed(42)

    employees = frappe.get_all(
        "Employee",
        fields=["name", "date_of_joining"],
        order_by="name asc",
        limit_page_length=employee_limit,
    )

    start_date = END_DATE - timedelta(days=days - 1)
    created = 0
    skipped = 0

    for employee in employees:
        employee_id = employee["name"]
        joining_date = employee["date_of_joining"]

        for offset in range(days):
            current_date = start_date + timedelta(days=offset)

            if joining_date and current_date < joining_date:
                continue

            if frappe.db.exists(
                "Employee Activity Log",
                {
                    "employee": employee_id,
                    "attendance_date": current_date,
                },
            ):
                skipped += 1
                continue

            if current_date.weekday() >= 5:
                status = "Holiday"
            else:
                status = random.choices(
                    ["Present", "Absent", "Leave"],
                    weights=[90, 6, 4],
                )[0]

            check_in = None
            check_out = None

            if status == "Present":
                start_minutes = random.randint(8 * 60 + 30, 10 * 60)
                duration_minutes = random.randint(7 * 60, 9 * 60)

                check_in = datetime.combine(
                    current_date, time.min
                ) + timedelta(minutes=start_minutes)

                check_out = check_in + timedelta(
                    minutes=duration_minutes
                )

            doc = frappe.get_doc({
                "doctype": "Employee Activity Log",
                "employee": employee_id,
                "attendance_date": current_date,
                "status": status,
                "check_in": check_in,
                "check_out": check_out,
            })

            doc.insert(ignore_permissions=True)
            created += 1

            if created % 100 == 0:
                frappe.db.commit()
                print(f"Created {created} attendance records")

    frappe.db.commit()

    print(f"Completed: {created} new records, {skipped} skipped")
