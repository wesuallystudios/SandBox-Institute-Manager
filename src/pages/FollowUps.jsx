import { useEffect, useMemo, useState } from "react";
import styles from "./FollowUps.module.css";

const todayKey = () => {
  const now = new Date();

  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
};

const dateKey = (value) => {
  if (!value) return "";

  const raw = String(value).trim();

  // Preserve date-only values without timezone conversion
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
    return raw;
  }

  // Convert timestamps into the user's local calendar date
  const parsed = new Date(raw);

  if (Number.isNaN(parsed.getTime())) return "";

  const year = parsed.getFullYear();
  const month = String(parsed.getMonth() + 1).padStart(2, "0");
  const day = String(parsed.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

const formatDate = (value) => {
  const key = dateKey(value);

  if (!key) return "—";

  const [year, month, day] = key.split("-").map(Number);

  return new Date(year, month - 1, day).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const FollowUps = ({
  enquiries,
  currentEmployee,
  onAddFollowUp,
  onUpdateFollowUpStatus,
  initialFilter,
  openAddForm,
}) => {
  const [activeFilter, setActiveFilter] = useState("All");
  useEffect(() => {
    setActiveFilter(initialFilter || "All");
    setSearch("");
  }, [initialFilter]);

  useEffect(() => {
    if (openAddForm) {
      resetForm();
      setShowForm(true);
    }
  }, [openAddForm]);
  const [search, setSearch] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [showReopenConfirm, setShowReopenConfirm] = useState(false);
  const [historyStudent, setHistoryStudent] = useState(null);
  const [selectedStudentId, setSelectedStudentId] = useState("");

  const [followUpDate, setFollowUpDate] = useState(todayKey());
  const [details, setDetails] = useState("");
  const [nextFollowUpDate, setNextFollowUpDate] = useState("");

  const [saving, setSaving] = useState(false);
  const [updatingId, setUpdatingId] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const today = todayKey();

  // Collect all follow-ups
  const allFollowUps = useMemo(() => {
    return enquiries
      .flatMap((student) =>
        (student.followUps || []).map((item) => ({
          ...item,
          studentId: item.studentId || student.id,
          studentName: student.name,
          course: student.course,
          employeeName: item.employeeName || "—",

          status:
            item.status || (item.nextFollowUpDate ? "Pending" : "Completed"),
        })),
      )
      .sort((a, b) => {
        const aDate = dateKey(
          a.nextFollowUpDate || a.followUpDate || a.createdAt,
        );

        const bDate = dateKey(
          b.nextFollowUpDate || b.followUpDate || b.createdAt,
        );

        return bDate.localeCompare(aDate);
      });
  }, [enquiries]);

  // Show one current row per student. All older conversations remain available
  // through the student's History dialog.
  const latestFollowUps = useMemo(() => {
    const latestByStudent = new Map();

    allFollowUps.forEach((item) => {
      const key = item.studentId;
      const current = latestByStudent.get(key);
      const itemTime =
        new Date(item.createdAt || item.followUpDate || 0).getTime() || 0;
      const currentTime = current
        ? new Date(current.createdAt || current.followUpDate || 0).getTime() ||
          0
        : -1;

      if (!current || itemTime >= currentTime) {
        latestByStudent.set(key, item);
      }
    });

    return [...latestByStudent.values()].sort((a, b) => {
      const aDate = dateKey(
        a.nextFollowUpDate || a.followUpDate || a.createdAt,
      );
      const bDate = dateKey(
        b.nextFollowUpDate || b.followUpDate || b.createdAt,
      );
      return bDate.localeCompare(aDate);
    });
  }, [allFollowUps]);

  // Summary counts reflect each student's latest follow-up, not every historic conversation.
  const counts = useMemo(() => {
    const pending = latestFollowUps.filter((item) => item.status === "Pending");

    return {
      All: latestFollowUps.length,

      Today: pending.filter((item) => dateKey(item.nextFollowUpDate) === today)
        .length,

      Upcoming: pending.filter((item) => {
        const next = dateKey(item.nextFollowUpDate);
        return next && next > today;
      }).length,

      Overdue: pending.filter((item) => {
        const next = dateKey(item.nextFollowUpDate);
        return next && next < today;
      }).length,

      Pending: pending.length,

      Completed: latestFollowUps.filter((item) => item.status === "Completed")
        .length,

      Cancelled: latestFollowUps.filter((item) => item.status === "Cancelled")
        .length,
    };
  }, [latestFollowUps, today]);

  // Search and filtering apply to the one current row per student.
  const visibleFollowUps = latestFollowUps.filter((item) => {
    const next = dateKey(item.nextFollowUpDate);

    const matchesFilter =
      activeFilter === "All" ||
      (activeFilter === "Today" &&
        item.status === "Pending" &&
        next === today) ||
      (activeFilter === "Upcoming" &&
        item.status === "Pending" &&
        next &&
        next > today) ||
      (activeFilter === "Overdue" &&
        item.status === "Pending" &&
        next &&
        next < today) ||
      item.status === activeFilter;

    const query = search.trim().toLowerCase();

    const matchesSearch =
      !query ||
      [
        item.studentName,
        item.studentId,
        item.course,
        item.followUpDetails,
        item.employeeName,
      ].some((value) =>
        String(value || "")
          .toLowerCase()
          .includes(query),
      );

    return matchesFilter && matchesSearch;
  });

  const resetForm = () => {
    setSelectedStudentId("");
    setFollowUpDate(todayKey());
    setDetails("");
    setNextFollowUpDate("");
    setError("");
  };

  // Save follow-up after any required confirmation.
  const saveFollowUp = async (scheduleNextFollowUp = true) => {
    if (saving) return;

    setSaving(true);
    setError("");
    setNotice("");
    setShowReopenConfirm(false);

    try {
      await onAddFollowUp({
        studentId: selectedStudentId,
        employeeId: currentEmployee.id,
        followUpDate,
        followUpDetails: details.trim(),
        // Choosing "No" saves this conversation without reopening/scheduling.
        nextFollowUpDate: scheduleNextFollowUp ? nextFollowUpDate : "",
      });

      resetForm();
      setShowForm(false);
      setNotice("Follow-up saved successfully.");

      window.setTimeout(() => setNotice(""), 3500);
    } catch (err) {
      setError(
        err.message || "Unable to save this follow-up. Please try again.",
      );
    } finally {
      setSaving(false);
    }
  };

  // Validate the form and ask before reopening a completed student's follow-up.
  const handleSubmit = (event) => {
    event.preventDefault();

    if (saving) return;

    if (!selectedStudentId) {
      setError("Please select a student.");
      return;
    }

    if (!details.trim()) {
      setError("Please enter the follow-up conversation details.");
      return;
    }

    if (nextFollowUpDate && nextFollowUpDate < followUpDate) {
      setError(
        "The next follow-up date cannot be earlier than the conversation date.",
      );
      return;
    }

    const latestStudentFollowUp = allFollowUps
      .filter((item) => item.studentId === selectedStudentId)
      .sort((a, b) => {
        const aTime = new Date(a.createdAt || a.followUpDate || 0).getTime();
        const bTime = new Date(b.createdAt || b.followUpDate || 0).getTime();
        return bTime - aTime;
      })[0];

    setError("");

    if (nextFollowUpDate && latestStudentFollowUp?.status === "Completed") {
      setShowReopenConfirm(true);
      return;
    }

    saveFollowUp(true);
  };

  // Update follow-up status
  const handleStatusChange = async (item, status) => {
    if (updatingId) return;

    setUpdatingId(item.followUpId);
    setError("");
    setNotice("");

    try {
      await onUpdateFollowUpStatus(item.followUpId, status);

      setNotice(`Follow-up marked as ${status.toLowerCase()}.`);

      window.setTimeout(() => setNotice(""), 3500);
    } catch (err) {
      setError(err.message || "Unable to update follow-up status.");
    } finally {
      setUpdatingId("");
    }
  };

  return (
    <div className={styles.page}>
      {/* Page heading */}
      {/* Page actions */}
      <div className={styles.pageActions}>
        <button
          className={styles.primaryButton}
          onClick={() => {
            resetForm();
            setShowForm(true);
          }}
        >
          <span>+</span> Add Follow-up
        </button>
      </div>

      {notice && <div className={styles.successNotice}>✓ {notice}</div>}

      {error && <div className={styles.formError}>{error}</div>}

      {/* Summary cards */}
      <div className={styles.summaryGrid}>
        {[
          { label: "Students with Follow-ups", value: counts.All, key: "All" },
          { label: "Due Today", value: counts.Today, key: "Today" },
          { label: "Upcoming", value: counts.Upcoming, key: "Upcoming" },
          { label: "Overdue", value: counts.Overdue, key: "Overdue" },
        ].map((card) => (
          <button
            type="button"
            key={card.key}
            className={`${styles.summaryCard} ${
              activeFilter === card.key ? styles.summaryActive : ""
            }`}
            onClick={() => setActiveFilter(card.key)}
          >
            <span>{card.label}</span>
            <strong>{card.value}</strong>
          </button>
        ))}
      </div>

      {/* Follow-up records */}
      <section className={styles.listCard}>
        <div className={styles.listHeader}>
          <div>
            <h3>Follow-up Records</h3>
            <p>
              One current entry per student. Open History to view all previous
              conversations.
            </p>
          </div>

          <input
            className={styles.search}
            type="search"
            placeholder="Search student, course or details..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>

        {/* Filters */}
        <div className={styles.filterRow}>
          {[
            "All",
            "Today",
            "Upcoming",
            "Overdue",
            "Pending",
            "Completed",
            "Cancelled",
          ].map((filter) => (
            <button
              type="button"
              key={filter}
              className={`${styles.filterButton} ${
                activeFilter === filter ? styles.filterActive : ""
              }`}
              onClick={() => setActiveFilter(filter)}
            >
              {filter}
              {["Pending", "Completed", "Cancelled"].includes(filter)
                ? ` (${counts[filter]})`
                : ""}
            </button>
          ))}
        </div>

        {visibleFollowUps.length === 0 ? (
          <div className={styles.emptyState}>
            <span>◷</span>
            <strong>No follow-ups found</strong>
            <p>Try another filter or add a follow-up for a student.</p>
          </div>
        ) : (
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>STUDENT</th>
                  <th>CONVERSATION DATE</th>
                  <th>FOLLOW-UP DETAILS</th>
                  <th>HANDLED BY</th>
                  <th>NEXT FOLLOW-UP</th>
                  <th>STATUS</th>
                  <th>HISTORY / ACTIONS</th>
                </tr>
              </thead>

              <tbody>
                {visibleFollowUps.map((item) => {
                  const next = dateKey(item.nextFollowUpDate);

                  const dueClass =
                    item.status !== "Pending"
                      ? styles.normalDue
                      : next && next < today
                        ? styles.overdue
                        : next === today
                          ? styles.dueToday
                          : styles.normalDue;

                  return (
                    <tr
                      key={
                        item.followUpId ||
                        item.id ||
                        `${item.studentId}-${item.createdAt}-${item.followUpDate}`
                      }
                    >
                      <td>
                        <strong>{item.studentName || "Unknown student"}</strong>
                        <span className={styles.subText}>{item.studentId}</span>
                      </td>

                      <td>{formatDate(item.followUpDate || item.createdAt)}</td>

                      <td className={styles.detailsCell}>
                        {item.followUpDetails || "—"}
                      </td>

                      <td>{item.employeeName || "—"}</td>

                      <td>
                        {next ? (
                          <span className={`${styles.dueBadge} ${dueClass}`}>
                            {formatDate(next)}
                          </span>
                        ) : (
                          "—"
                        )}
                      </td>

                      <td>
                        <span
                          className={`${styles.statusBadge} ${
                            item.status === "Pending"
                              ? styles.pendingStatus
                              : item.status === "Completed"
                                ? styles.completedStatus
                                : styles.cancelledStatus
                          }`}
                        >
                          {item.status}
                        </span>
                      </td>

                      <td>
                        <div className={styles.actionButtons}>
                          {item.status === "Pending" ? (
                            <>
                              <button
                                type="button"
                                className={styles.completeButton}
                                disabled={updatingId === item.followUpId}
                                onClick={() =>
                                  handleStatusChange(item, "Completed")
                                }
                              >
                                {updatingId === item.followUpId
                                  ? "Updating..."
                                  : "Complete"}
                              </button>

                              <button
                                type="button"
                                className={styles.cancelFollowUpButton}
                                disabled={updatingId === item.followUpId}
                                onClick={() =>
                                  handleStatusChange(item, "Cancelled")
                                }
                              >
                                Cancel
                              </button>
                            </>
                          ) : null}
                          <button
                            type="button"
                            className={styles.historyButton}
                            onClick={() => setHistoryStudent(item)}
                            aria-label={`View follow-up history for ${item.studentName || item.studentId}`}
                            title="View history"
                          >
                            <svg
                              viewBox="0 0 24 24"
                              width="17"
                              height="17"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="1.8"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              aria-hidden="true"
                              focusable="false"
                            >
                              <path d="M3 12a9 9 0 1 0 2.64-6.36L3 8" />
                              <path d="M3 3v5h5" />
                              <path d="M12 7v5l3 2" />
                            </svg>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Complete follow-up history for the selected student */}
      {historyStudent && (
        <div
          className={styles.modalBackdrop}
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setHistoryStudent(null);
          }}
        >
          <section
            className={styles.historyModal}
            role="dialog"
            aria-modal="true"
            aria-labelledby="followup-history-title"
          >
            <div className={styles.modalHeader}>
              <div>
                <h3 id="followup-history-title">Follow-up History</h3>
                <p>
                  {historyStudent.studentName} · {historyStudent.studentId}
                </p>
              </div>
              <button
                type="button"
                className={styles.closeButton}
                onClick={() => setHistoryStudent(null)}
                aria-label="Close history"
              >
                ×
              </button>
            </div>

            <div className={styles.historyList}>
              {allFollowUps
                .filter((entry) => entry.studentId === historyStudent.studentId)
                .sort((a, b) => {
                  const aTime =
                    new Date(a.createdAt || a.followUpDate || 0).getTime() || 0;
                  const bTime =
                    new Date(b.createdAt || b.followUpDate || 0).getTime() || 0;
                  return aTime - bTime;
                })
                .map((entry, index) => (
                  <article
                    className={styles.historyEntry}
                    key={entry.followUpId || `${entry.studentId}-${index}`}
                  >
                    <div className={styles.historyEntryTop}>
                      <strong>Conversation {index + 1}</strong>
                      <span
                        className={`${styles.statusBadge} ${
                          entry.status === "Pending"
                            ? styles.pendingStatus
                            : entry.status === "Completed"
                              ? styles.completedStatus
                              : styles.cancelledStatus
                        }`}
                      >
                        {entry.status}
                      </span>
                    </div>
                    <div className={styles.historyMeta}>
                      <span>
                        Conversation date:{" "}
                        <strong>
                          {formatDate(entry.followUpDate || entry.createdAt)}
                        </strong>
                      </span>
                      <span>
                        Handled by: <strong>{entry.employeeName || "—"}</strong>
                      </span>
                      <span>
                        Next follow-up:{" "}
                        <strong>{formatDate(entry.nextFollowUpDate)}</strong>
                      </span>
                    </div>
                    <p className={styles.historyDetails}>
                      {entry.followUpDetails || "No conversation details."}
                    </p>
                  </article>
                ))}
            </div>
          </section>
        </div>
      )}

      {/* Add Follow-up modal */}
      {showForm && (
        <div
          className={styles.modalBackdrop}
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !saving) {
              setShowForm(false);
            }
          }}
        >
          <section
            className={styles.modal}
            role="dialog"
            aria-modal="true"
            aria-labelledby="followup-title"
          >
            <div className={styles.modalHeader}>
              <div>
                <h3 id="followup-title">Add Follow-up</h3>
                <p>Record the conversation and schedule the next contact.</p>
              </div>

              <button
                type="button"
                className={styles.closeButton}
                onClick={() => setShowForm(false)}
                disabled={saving}
                aria-label="Close"
              >
                ×
              </button>
            </div>

            <form onSubmit={handleSubmit} className={styles.form}>
              <label>
                Student <span>*</span>
                <select
                  value={selectedStudentId}
                  onChange={(event) => setSelectedStudentId(event.target.value)}
                  disabled={saving}
                >
                  <option value="">Select a student</option>

                  {enquiries.map((student) => (
                    <option key={student.id} value={student.id}>
                      {student.name} ({student.id})
                    </option>
                  ))}
                </select>
              </label>

              <div className={styles.dateGrid}>
                <label>
                  Conversation date <span>*</span>
                  <input
                    type="date"
                    value={followUpDate}
                    max={todayKey()}
                    onChange={(event) => setFollowUpDate(event.target.value)}
                    disabled={saving}
                    required
                  />
                </label>

                <label>
                  Next follow-up date
                  <input
                    type="date"
                    value={nextFollowUpDate}
                    min={followUpDate}
                    onChange={(event) =>
                      setNextFollowUpDate(event.target.value)
                    }
                    disabled={saving}
                  />
                </label>
              </div>

              <label>
                Conversation details <span>*</span>
                <textarea
                  rows="5"
                  value={details}
                  onChange={(event) => setDetails(event.target.value)}
                  placeholder="What was discussed? What was the student's response?"
                  disabled={saving}
                  required
                />
              </label>

              <div className={styles.employeeNote}>
                Handled by: <strong>{currentEmployee.name}</strong>
              </div>

              {error && <p className={styles.formError}>{error}</p>}

              <div className={styles.formActions}>
                <button
                  type="button"
                  className={styles.cancelButton}
                  onClick={() => setShowForm(false)}
                  disabled={saving}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className={styles.primaryButton}
                  disabled={saving}
                >
                  {saving ? "Saving..." : "Save Follow-up"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      {/* Confirm reopening a completed student's follow-up */}
      {showReopenConfirm && (
        <div
          className={styles.modalBackdrop}
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !saving) {
              setShowReopenConfirm(false);
            }
          }}
        >
          <section
            className={styles.confirmationModal}
            role="dialog"
            aria-modal="true"
            aria-labelledby="reopen-followup-title"
          >
            <div className={styles.modalHeader}>
              <div>
                <h3 id="reopen-followup-title">Reopen follow-up?</h3>
                <p>
                  This student's previous follow-up is marked as Completed. A
                  new follow-up date has been scheduled. Do you want to reopen
                  the follow-up status as Pending?
                </p>
              </div>
            </div>

            <div className={styles.confirmationActions}>
              <button
                type="button"
                className={styles.cancelButton}
                onClick={() => saveFollowUp(false)}
                disabled={saving}
              >
                {saving ? "Saving..." : "No"}
              </button>
              <button
                type="button"
                className={styles.primaryButton}
                onClick={() => saveFollowUp(true)}
                disabled={saving}
              >
                {saving ? "Saving..." : "Yes, reopen"}
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
};

export default FollowUps;
