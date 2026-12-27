const express = require("express");

const router = express.Router();

router.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Productivity Assistant API is running",
    timestamp: new Date().toISOString(),
  });
});

module.exports = router;