import { useCallback, useEffect, useState } from "react";
import { getCourses, createCourse, updateCourse } from "../services/api";

import styles from "./Settings.module.css";

const initialForm = {
  courseName: "",
  description: "",
};

const Settings = () => {
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");

  const [showForm, setShowForm] = useState(false);
  const [editingCourse, setEditingCourse] = useState(null);
  const [formData, setFormData] = useState(initialForm);

  const [courseToToggle, setCourseToToggle] = useState(null);
  const [statusUpdating, setStatusUpdating] = useState(false);

  const loadCourses = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const data = await getCourses();
      setCourses(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message || "Unable to load courses.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCourses();
  }, [loadCourses]);

  const activeCount = courses.filter((course) => course.isActive).length;

  const inactiveCount = courses.length - activeCount;

  const filteredCourses = courses.filter((course) => {
    const matchesSearch = course.courseName
      .toLowerCase()
      .includes(search.toLowerCase());

    const matchesStatus =
      statusFilter === "All" ||
      (statusFilter === "Active" && course.isActive) ||
      (statusFilter === "Inactive" && !course.isActive);

    return matchesSearch && matchesStatus;
  });

  const openAddForm = () => {
    setEditingCourse(null);
    setFormData(initialForm);
    setShowForm(true);
  };

  const openEditForm = (course) => {
    setEditingCourse(course);

    setFormData({
      courseName: course.courseName,
      description: course.description || "",
    });

    setShowForm(true);
  };

  const closeForm = () => {
    if (saving) return;

    setShowForm(false);
    setEditingCourse(null);
    setFormData(initialForm);
  };

  const handleFormChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (saving) return;

    try {
      setSaving(true);
      setError("");

      const payload = {
        courseName: formData.courseName.trim(),
        description: formData.description.trim(),
      };

      if (editingCourse) {
        await updateCourse(editingCourse.courseId, payload);
      } else {
        await createCourse(payload);
      }

      setShowForm(false);
      setEditingCourse(null);
      setFormData(initialForm);

      await loadCourses();
    } catch (err) {
      setError(err.message || "Unable to save course.");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = (course) => {
    setCourseToToggle(course);
  };

  const closeStatusConfirm = () => {
    if (statusUpdating) return;
    setCourseToToggle(null);
  };

  const confirmToggleStatus = async () => {
    if (!courseToToggle || statusUpdating) return;

    try {
      setStatusUpdating(true);
      setError("");

      await updateCourse(courseToToggle.courseId, {
        isActive: !courseToToggle.isActive,
      });

      setCourseToToggle(null);
      await loadCourses();
    } catch (err) {
      setError(err.message || "Unable to update course status.");
    } finally {
      setStatusUpdating(false);
    }
  };

  return (
    <div className={styles.page}>
      {/* SUMMARY CARDS */}
      <div className={styles.summaryGrid}>
        <div className={styles.summaryCard}>
          <div>
            <p>Total Courses</p>
            <h3>{courses.length}</h3>
          </div>

          <span className={styles.summaryIcon}>▤</span>
        </div>

        <div className={styles.summaryCard}>
          <div>
            <p>Active Courses</p>
            <h3>{activeCount}</h3>
          </div>

          <span className={`${styles.summaryIcon} ${styles.activeIcon}`}>
            ✓
          </span>
        </div>

        <div className={styles.summaryCard}>
          <div>
            <p>Inactive Courses</p>
            <h3>{inactiveCount}</h3>
          </div>

          <span className={`${styles.summaryIcon} ${styles.inactiveIcon}`}>
            ◷
          </span>
        </div>
      </div>

      {/* COURSE MANAGEMENT */}
      <section className={styles.section}>
        <div className={styles.sectionHeader}>
          <div>
            <h2>Course Management</h2>
            <p>Manage the courses offered by your institute.</p>
          </div>

          <button
            type="button"
            className={styles.addButton}
            onClick={openAddForm}
          >
            <span>+</span> Add Course
          </button>
        </div>

        {/* FILTERS */}
        <div className={styles.toolbar}>
          <div className={styles.searchBox}>
            <span>⌕</span>

            <input
              type="text"
              placeholder="Search courses..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <select
            className={styles.filterSelect}
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="All">All Courses</option>
            <option value="Active">Active</option>
            <option value="Inactive">Inactive</option>
          </select>
        </div>

        {error && <div className={styles.errorMessage}>{error}</div>}

        {/* COURSE TABLE */}
        {loading ? (
          <div className={styles.emptyState}>Loading courses...</div>
        ) : filteredCourses.length === 0 ? (
          <div className={styles.emptyState}>
            <h3>No courses found</h3>
            <p>Try changing your search or add a new course.</p>
          </div>
        ) : (
          <div className={styles.tableWrapper}>
            <table className={styles.courseTable}>
              <thead>
                <tr>
                  <th>COURSE</th>
                  <th>DESCRIPTION</th>
                  <th>STATUS</th>
                  <th>ACTIONS</th>
                </tr>
              </thead>

              <tbody>
                {filteredCourses.map((course) => (
                  <tr key={course.courseId}>
                    <td>
                      <div className={styles.courseName}>
                        {course.courseName}
                      </div>

                      <span className={styles.courseId}>{course.courseId}</span>
                    </td>

                    <td>
                      <span className={styles.description}>
                        {course.description || "No description added"}
                      </span>
                    </td>

                    <td>
                      <span
                        className={`${styles.status} ${
                          course.isActive
                            ? styles.statusActive
                            : styles.statusInactive
                        }`}
                      >
                        {course.isActive ? "Active" : "Inactive"}
                      </span>
                    </td>

                    <td>
                      <div className={styles.actions}>
                        <button
                          type="button"
                          className={styles.editButton}
                          onClick={() => openEditForm(course)}
                        >
                          Edit
                        </button>

                        <button
                          type="button"
                          className={
                            course.isActive
                              ? styles.deactivateButton
                              : styles.activateButton
                          }
                          onClick={() => handleToggleStatus(course)}
                        >
                          {course.isActive ? "Deactivate" : "Activate"}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* ADD / EDIT COURSE MODAL */}
      {showForm && (
        <div className={styles.overlay} onMouseDown={closeForm}>
          <div
            className={styles.modal}
            onMouseDown={(e) => e.stopPropagation()}
          >
            <div className={styles.modalHeader}>
              <div>
                <h2>{editingCourse ? "Edit Course" : "Add New Course"}</h2>

                <p>
                  {editingCourse
                    ? "Update the course information."
                    : "Enter the details of the new course."}
                </p>
              </div>

              <button
                type="button"
                className={styles.closeButton}
                onClick={closeForm}
                disabled={saving}
              >
                ×
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className={styles.formGroup}>
                <label>Course Name *</label>

                <input
                  type="text"
                  name="courseName"
                  value={formData.courseName}
                  onChange={handleFormChange}
                  placeholder="Enter course name"
                  required
                  maxLength={100}
                  disabled={saving}
                />
              </div>

              <div className={styles.formGroup}>
                <label>Description</label>

                <textarea
                  name="description"
                  value={formData.description}
                  onChange={handleFormChange}
                  placeholder="Enter course description"
                  rows={4}
                  maxLength={500}
                  disabled={saving}
                />
              </div>

              <div className={styles.modalActions}>
                <button
                  type="button"
                  className={styles.cancelButton}
                  onClick={closeForm}
                  disabled={saving}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className={styles.saveButton}
                  disabled={saving}
                >
                  {saving
                    ? "Saving..."
                    : editingCourse
                      ? "Save Changes"
                      : "Create Course"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ACTIVATE / DEACTIVATE CONFIRMATION MODAL */}
      {courseToToggle && (
        <div className={styles.overlay} onMouseDown={closeStatusConfirm}>
          <div
            className={styles.confirmModal}
            onMouseDown={(e) => e.stopPropagation()}
          >
            <div className={styles.confirmIcon}>
              {courseToToggle.isActive ? "!" : "✓"}
            </div>

            <h2>
              {courseToToggle.isActive
                ? "Deactivate Course?"
                : "Activate Course?"}
            </h2>

            <p>
              Are you sure you want to{" "}
              {courseToToggle.isActive ? "deactivate" : "activate"}{" "}
              <strong>{courseToToggle.courseName}</strong>?
            </p>

            {courseToToggle.isActive && (
              <p className={styles.confirmNote}>
                Existing student records associated with this course will remain
                unchanged.
              </p>
            )}

            <div className={styles.confirmActions}>
              <button
                type="button"
                className={styles.cancelButton}
                onClick={closeStatusConfirm}
                disabled={statusUpdating}
              >
                Cancel
              </button>

              <button
                type="button"
                className={
                  courseToToggle.isActive
                    ? styles.confirmDeactivateButton
                    : styles.confirmActivateButton
                }
                onClick={confirmToggleStatus}
                disabled={statusUpdating}
              >
                {statusUpdating
                  ? "Please wait..."
                  : courseToToggle.isActive
                    ? "Deactivate Course"
                    : "Activate Course"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Settings;
