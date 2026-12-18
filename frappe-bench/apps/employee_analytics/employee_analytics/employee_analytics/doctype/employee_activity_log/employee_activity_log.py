# Copyright (c) 2026, Jhothsna and contributors
# For license information, please see license.txt


import frappe
from frappe.model.document import Document
from frappe.utils import time_diff_in_seconds, getdate, get_datetime


class EmployeeActivityLog(Document):

    def validate(self):
        self.validate_attendance()
        self.validate_duplicate()
        self.calculate_working_hours()

    def validate_attendance(self):
        if self.status in ("Absent", "Leave", "Holiday"):
            if self.check_in or self.check_out:
                frappe.throw(
                    "Absent, Leave, and Holiday records cannot have check-in or check-out times."
                )
            return

        if self.check_out and not self.check_in:
            frappe.throw("Check-in is required when check-out is provided.")

        if self.check_in and getdate(self.check_in) != getdate(self.attendance_date):
            frappe.throw("Check-in date must match attendance date.")

        if self.check_out and getdate(self.check_out) != getdate(self.attendance_date):
            frappe.throw("Check-out date must match attendance date.")

        if self.check_in and self.check_out:
            if get_datetime(self.check_out) < get_datetime(self.check_in):
                frappe.throw("Check-out cannot be earlier than check-in.")

    def validate_duplicate(self):
        existing = frappe.db.exists(
            "Employee Activity Log",
            {
                "employee": self.employee,
                "attendance_date": self.attendance_date,
                "name": ["!=", self.name or ""],
            },
        )
        if existing:
            frappe.throw("Attendance already exists for this employee on this date.")

    def calculate_working_hours(self):
        self.working_hours = 0

        if self.status == "Present" and self.check_in and self.check_out:
            seconds = time_diff_in_seconds(self.check_out, self.check_in)
            self.working_hours = round(seconds / 3600, 2)
