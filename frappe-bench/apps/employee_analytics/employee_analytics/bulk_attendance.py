
import random
import uuid
from datetime import date, datetime, time, timedelta

import frappe


END_DATE = date(2026, 11, 17)


def bulk_generate_attendance(employee_limit=100, days=30, batch_size=2000):
    random.seed(42)

    employees = frappe.get_all(
        "Employee",
        fields=["name", "date_of_joining"],
        order_by="name asc",
        limit_page_length=employee_limit,
    )

    start_date = END_DATE - timedelta(days=days - 1)

    now = datetime.now()
    batch = []
    inserted = 0
    processed = 0

    def save_batch():
        nonlocal inserted

        if not batch:
            return

        frappe.db.sql("""
            INSERT IGNORE INTO `tabEmployee Activity Log`
            (
                name, creation, modified, modified_by,
                owner, docstatus, idx,
                employee, attendance_date, status,
                check_in, check_out, working_hours
            )
            VALUES
            (
                %s, %s, %s, %s,
                %s, %s, %s,
                %s, %s, %s,
                %s, %s, %s
            )
        """, batch, as_dict=False) if False else None

        # MariaDB executemany inserts a batch efficiently.
        query = """
            INSERT IGNORE INTO `tabEmployee Activity Log`
            (
                name, creation, modified, modified_by,
                owner, docstatus, idx,
                employee, attendance_date, status,
                check_in, check_out, working_hours
            )
            VALUES (%s, %s, %s, %s, %s, %s, %s,
                    %s, %s, %s, %s, %s, %s)
        """

        frappe.db._cursor.executemany(query, batch)
        inserted += max(frappe.db._cursor.rowcount, 0)
        frappe.db.commit()

        print(f"Processed {processed:,} records; inserted {inserted:,}")
        batch.clear()

    for employee in employees:
        joining_date = employee.date_of_joining

        for offset in range(days):
            current_date = start_date + timedelta(days=offset)

            if joining_date and current_date < joining_date:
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
            working_hours = 0.0

            if status == "Present":
                start_minutes = random.randint(510, 600)
                duration_minutes = random.randint(420, 540)

                check_in = datetime.combine(
                    current_date, time.min
                ) + timedelta(minutes=start_minutes)

                check_out = check_in + timedelta(
                    minutes=duration_minutes
                )

                working_hours = round(
                    (check_out - check_in).total_seconds() / 3600,
                    2,
                )

            batch.append((
                uuid.uuid4().hex[:20],
                now, now, "Administrator",
                "Administrator", 0, 0,
                employee.name, current_date, status,
                check_in, check_out, working_hours,
            ))

            processed += 1

            if len(batch) >= batch_size:
                save_batch()

    save_batch()

    print(
        f"Completed. Processed: {processed:,}, "
        f"Newly inserted: {inserted:,}"
    )
