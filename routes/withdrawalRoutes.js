const express = require("express");

const router = express.Router();

const {
    requireMember,
    requireAdmin
} = require("../middleware/authMiddleware");

const {
    getWithdrawalDashboard,
    requestWithdrawal,
    getAdminWithdrawals,
    reviewWithdrawal
} = require("../controllers/withdrawalController");


// ========================================
// MEMBER WITHDRAWAL DASHBOARD
// ========================================

router.get(
    "/withdrawal/dashboard",
    requireMember,
    getWithdrawalDashboard
);


// ========================================
// MEMBER WITHDRAWAL REQUEST
// ========================================

router.post(
    "/withdrawal/request",
    requireMember,
    requestWithdrawal
);


// ========================================
// ADMIN WITHDRAWAL MANAGEMENT
// ========================================

router.get(
    "/admin/withdrawals",
    requireAdmin,
    getAdminWithdrawals
);


// ========================================
// ADMIN WITHDRAWAL APPROVE / REJECT
// ========================================

router.post(
    "/admin/withdrawals/review",
    requireAdmin,
    reviewWithdrawal
);


// ========================================
// EXPORT ROUTER
// ========================================

module.exports = router;