import { useState } from "react";
import styles from "./Sidebar.module.css";

const Sidebar = ({ activePage, setActivePage }) => {
  const [collapsed, setCollapsed] = useState(false);

  const menuItems = [
    { name: "Dashboard", icon: "▦" },
    { name: "All Enquiries", icon: "▤" },
    { name: "Follow-ups", icon: "◷" },
    { name: "Admissions", icon: "✓" },
  ];

  const handleNavigation = (page) => {
    setActivePage(page);
  };

  return (
    <aside className={`${styles.sidebar} ${collapsed ? styles.collapsed : ""}`}>
      {/* BRAND */}
      <div className={styles.sidebarTop}>
        <div className={styles.sidebarBrand}>
          <img
            src={
              collapsed
                ? "/images/sandbox-mark.png"
                : "/images/sandbox-logo.png"
            }
            alt="SandBox Design School"
            className={collapsed ? styles.brandMark : styles.brandFull}
          />
        </div>

        <button
          type="button"
          className={styles.collapseButton}
          onClick={() => setCollapsed(!collapsed)}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            {collapsed ? (
              <path d="m9 18 6-6-6-6" />
            ) : (
              <path d="m15 18-6-6 6-6" />
            )}
          </svg>
        </button>
      </div>

      {/* WORKSPACE NAVIGATION */}
      <div className={styles.sidebarSection}>
        {!collapsed && <p className={styles.sidebarLabel}>WORKSPACE</p>}

        <nav className={styles.sidebarNav}>
          {menuItems.map((item) => (
            <button
              type="button"
              key={item.name}
              title={collapsed ? item.name : ""}
              className={`${styles.navItem} ${
                activePage === item.name ? styles.active : ""
              }`}
              onClick={() => handleNavigation(item.name)}
            >
              <span className={styles.navIcon}>{item.icon}</span>

              {!collapsed && (
                <span className={styles.navText}>{item.name}</span>
              )}
            </button>
          ))}
        </nav>
      </div>

      {/* PREFERENCES */}
      <div className={styles.sidebarSection}>
        {!collapsed && <p className={styles.sidebarLabel}>PREFERENCES</p>}

        <button
          type="button"
          title={collapsed ? "Settings" : ""}
          className={`${styles.navItem} ${
            activePage === "Settings" ? styles.active : ""
          }`}
          onClick={() => handleNavigation("Settings")}
        >
          <span className={styles.navIcon}>⚙</span>

          {!collapsed && <span className={styles.navText}>Settings</span>}
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;
