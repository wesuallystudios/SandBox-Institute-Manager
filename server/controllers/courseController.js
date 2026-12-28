const { callGoogleScript } = require("../services/googleSheetsService");

// GET ALL COURSES
async function getCourses(req, res) {
  try {
    const courses = await callGoogleScript("getCourses");

    res.json({
      success: true,
      courses,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
}

// CREATE COURSE
async function createCourse(req, res) {
  try {
    const result = await callGoogleScript("createCourse", {
      courseName: req.body.courseName,
      description: req.body.description,
    });

    res.status(201).json({
      success: true,
      result,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
}

// UPDATE COURSE
async function updateCourse(req, res) {
  try {
    const { courseId } = req.params;
    const { courseName, description, isActive } = req.body;

    const result = await callGoogleScript("updateCourse", {
      courseId,
      ...(courseName !== undefined && { courseName }),
      ...(description !== undefined && { description }),
      ...(isActive !== undefined && { isActive }),
    });

    res.json({
      success: true,
      result,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
}

module.exports = {
  getCourses,
  createCourse,
  updateCourse,
};
