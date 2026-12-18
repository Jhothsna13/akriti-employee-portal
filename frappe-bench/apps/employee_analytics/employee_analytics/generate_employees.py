
import random
import frappe
from datetime import date, timedelta

FIRST_NAMES = [
    "Aarav", "Priya", "Rahul", "Ananya",
    "Arjun", "Sneha", "Kiran", "Divya",
    "Rohan", "Meera", "Vikram", "Pooja"
]

LAST_NAMES = [
    "Sharma", "Reddy", "Rao", "Patel",
    "Kumar", "Gupta", "Singh", "Iyer"
]


def generate_employees(count=100):
    random.seed(42)

    today = date.today()
    created = 0

    for i in range(1, count + 1):
        employee_id = f"EMP{i:05d}"

        if frappe.db.exists("Employee", employee_id):
            continue

        first_name = random.choice(FIRST_NAMES)
        last_name = random.choice(LAST_NAMES)

        joining_date = today - timedelta(
            days=random.randint(365, 1825)
        )

        # Earlier employees can manage later employees.
        manager = None

        if i > 10:
            candidate = f"EMP{random.randint(1, min(i - 1, 10)):05d}"

            if frappe.db.exists("Employee", candidate):
                manager = candidate

        employee = frappe.get_doc({
            "doctype": "Employee",
            "employee_id": employee_id,
            "employee_name": f"{first_name} {last_name}",
            "date_of_joining": joining_date,
            "manager": manager
        })

        employee.insert(ignore_permissions=True)
        created += 1

        if created % 100 == 0:
            frappe.db.commit()
            print(f"Created {created} employees")

    frappe.db.commit()

    print(f"Completed. New employees created: {created}")
