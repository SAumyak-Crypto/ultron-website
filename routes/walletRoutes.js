const express = require("express");

const {
    requireMember
} = require("../middleware/authMiddleware");

const {
    getWalletBalances,
    getWalletTransactions,
    transferWalletIncome,
    getIncomeCap,
    getIncomeAnalytics
} = require("../controllers/walletController");

const router = express.Router();

// Prevent caching of private wallet information

router.use((req, res, next) => {
    res.set("Cache-Control", "no-store");
    next();
});

// Member authentication required

router.use(requireMember);

// Wallet balances

router.get(
    "/balances",
    getWalletBalances
);

// Wallet transaction history

router.get(
    "/transactions",
    getWalletTransactions
);

// Income wallet transfer
// SIMULATION ONLY - NO REAL FUNDS

router.post(
    "/transfer",
    transferWalletIncome
);

// ==========================================
// MEMBER INCOME CAPPING
// ==========================================

router.get(
    "/income-cap",
    getIncomeCap
);

// MEMBER INCOME ANALYTICS

router.get(
    "/income-analytics",
    getIncomeAnalytics
);

module.exports = router;