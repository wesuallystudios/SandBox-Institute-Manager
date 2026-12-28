const express = require("express");
const router = express.Router();

const {
  getCourses,
  createCourse,
  updateCourse,
} = require("../controllers/courseController");

// GET ALL COURSES
router.get("/", getCourses);

// CREATE COURSE
router.post("/", createCourse);

// UPDATE COURSE
router.put("/:courseId", updateCourse);

module.exports = router;
