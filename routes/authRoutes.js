const express = require("express");
const rateLimit = require("express-rate-limit");

const {
    getMemberProfile,
    loginMember,
    logoutMember,
    registerMember,
    checkRegistration
} = require("../controllers/authController");

const {
    requireMember
} = require("../middleware/authMiddleware");

const router = express.Router();

const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 5,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    skipSuccessfulRequests: true,
    message: {
        success: false,
        message: "Too many login attempts. Try again after 15 minutes."
    }
});

const registrationLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: {
        success: false,
        message: "Too many registration requests. Try again later."
    }
});

router.post("/login", loginLimiter, loginMember);

router.post(
    "/register/validate",
    registrationLimiter,
    checkRegistration
);

router.get("/me", requireMember, getMemberProfile);

router.post("/logout", requireMember, logoutMember);

router.post(
    "/register/test",
    registrationLimiter,
    registerMember
);

module.exports = router;