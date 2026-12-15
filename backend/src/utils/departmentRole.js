// นโยบายตัวอย่าง ปรับได้ตามโครงสร้างองค์กร:
// IT: admin, manager, user
// engineer: engineer, manager, user
export const ROLE_BY_DEPARTMENT = {
  it: ["admin", "manager", "user"],
  engineer: ["engineer", "manager", "user"]
};

export function isValidDepartmentRole(department, role) {
  return ROLE_BY_DEPARTMENT[department]?.includes(role) ?? false;
}
