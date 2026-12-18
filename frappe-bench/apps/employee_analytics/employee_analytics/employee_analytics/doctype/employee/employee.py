# Copyright (c) 2026, Jhothsna and contributors
# For license information, please see license.txt


import frappe
from frappe.model.document import Document


class Employee(Document):

    def validate(self):
        self.validate_manager()

    def validate_manager(self):
        if not self.manager:
            return

        if self.manager == self.name or self.manager == self.employee_id:
            frappe.throw("An employee cannot be their own manager.")

        if not frappe.db.exists("Employee", self.manager):
            frappe.throw("The selected manager does not exist.")

        visited = set()
        current = self.manager

        while current:
            if current == self.name or current == self.employee_id:
                frappe.throw("Circular manager hierarchy is not allowed.")

            if current in visited:
                frappe.throw("Circular manager hierarchy detected.")

            visited.add(current)

            current = frappe.db.get_value("Employee", current, "manager")

