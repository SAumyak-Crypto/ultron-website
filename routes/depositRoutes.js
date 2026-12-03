const express = require("express");
const rateLimit = require("express-rate-limit");

const {
    requireMember
} = require("../middleware/authMiddleware");

const {
    submitDeposit,
    getDepositHistory
} = require("../controllers/depositController");

const router = express.Router();

// PREVENT RESPONSE CACHING

router.use((req, res, next) => {
    res.setHeader("Cache-Control", "no-store");
    next();
});

// MEMBER AUTHENTICATION

router.use(requireMember);

// DEPOSIT SUBMISSION RATE LIMIT

const depositLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 20,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        success: false,
        message: "Too many deposit requests. Try again later."
    }
});

// DEPOSIT ROUTES

router.post(
    "/submit",
    depositLimiter,
    submitDeposit
);

router.get(
    "/history",
    getDepositHistory
);

module.exports = router;