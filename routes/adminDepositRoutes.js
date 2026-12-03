
const express = require("express");
const rateLimit = require("express-rate-limit");

const {
    requireAdmin,
    requireSuperAdmin
} = require("../middleware/authMiddleware");

const {
    getAdminDeposits,
    getAdminDepositDetails,
    reviewAdminDeposit
} = require("../controllers/adminDepositController");

const router = express.Router();

router.use((req, res, next) => {

    res.set("Cache-Control", "no-store");

    next();

});

router.use(requireAdmin);
router.use(requireSuperAdmin);

const reviewLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 30,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: {
        success: false,
        message: "Too many deposit review requests"
    }
});

// DEPOSIT LIST

router.get(
    "/",
    getAdminDeposits
);

// DEPOSIT DETAILS

router.get(
    "/:depositId",
    getAdminDepositDetails
);

// APPROVE OR REJECT

router.patch(
    "/:depositId/review",
    reviewLimiter,
    reviewAdminDeposit
);

module.exports = router;
