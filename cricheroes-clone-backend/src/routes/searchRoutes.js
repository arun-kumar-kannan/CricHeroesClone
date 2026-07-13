const express = require("express");
const { query } = require("express-validator");
const searchController = require("../controllers/searchController");
const { optionalAuth } = require("../middlewares/authMiddleware");
const validate = require("../middlewares/validateMiddleware");

const router = express.Router();

const searchValidator = [
  query("query")
    .trim()
    .isLength({ min: 2 })
    .withMessage("query must be at least 2 characters."),
  query("type")
    .optional()
    .isIn(["All", "Player", "Team", "Tournament", "Match"]),
];

router.get(
  "/",
  optionalAuth,
  searchValidator,
  validate,
  searchController.globalSearch,
);

module.exports = router;
