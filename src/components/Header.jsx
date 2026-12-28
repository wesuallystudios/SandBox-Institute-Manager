import styles from "./Header.module.css";

const Header = ({
  currentEmployee,
  employees,
  onEmployeeChange,
  activePage,
  onLogout,
  loggedInAdmin,
}) => {
  const currentDate = new Date().toLocaleDateString("en-IN", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });

  const initials = currentEmployee?.name
    ? currentEmployee.name
        .split(" ")
        .filter(Boolean)
        .map((word) => word[0])
        .join("")
        .slice(0, 2)
        .toUpperCase()
    : "EM";

  const adminInitials = loggedInAdmin?.username
    ? loggedInAdmin.username.slice(0, 2).toUpperCase()
    : "AD";

  return (
    <header className={styles.dashboardHeader}>
      {/* PAGE INFORMATION */}
      <div className={styles.headerInfo}>
        <p className={styles.headerDate}>{currentDate}</p>

        <h1>{activePage}</h1>

        <p className={styles.headerSubtitle}>
          Here's what's happening with your admissions today.
        </p>
      </div>

      {/* HEADER ACTIONS */}
      <div className={styles.headerActions}>
        {/* EMPLOYEE SELECTOR */}
        <div className={styles.employeeSelector}>
          <div className={styles.employeeDetails}>
            <label htmlFor="employee-select">Working as</label>

            <select
              id="employee-select"
              value={currentEmployee?.id || ""}
              onChange={(e) => onEmployeeChange(e.target.value)}
              aria-label="Select employee"
            >
              {employees.map((employee) => (
                <option key={employee.id} value={employee.id}>
                  {employee.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* ADMIN IDENTITY */}
        <div className={styles.adminIdentity}>
          <div className={styles.adminAvatar}>{adminInitials}</div>

          <div className={styles.adminInfo}>
            <span>Logged in as</span>
            <strong>{loggedInAdmin?.username || "Admin"}</strong>
          </div>
        </div>

        {/* LOGOUT ICON */}
        <button
          type="button"
          className={styles.logoutButton}
          onClick={onLogout}
          title="Logout"
          aria-label="Logout"
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M10 17l5-5-5-5" />
            <path d="M15 12H3" />
            <path d="M12 3h5a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-5" />
          </svg>
        </button>
      </div>
    </header>
  );
};

export default Header;
