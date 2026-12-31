const express = require("express");

const {
    requireMember
} = require("../middleware/authMiddleware");

const {
    getWalletBalances,
    getWalletTransactions,
    transferWalletIncome,
    getIncomeCap,
    getIncomeAnalytics,
    getPulseDetails,
    getIncomeWalletDetails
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

// MEMBER PULSE INCOME DETAILS

router.get(
    "/pulse-details",
    getPulseDetails
);

// MEMBER INCOME WALLET DETAILS

router.get(
    "/income-wallet-details",
    getIncomeWalletDetails
);

// OFFICIAL PROJECT WALLET

router.get("/project-wallet", (req, res) => {

    const projectAddress =
        "0x6aBA5db327c7897616e6bc0d537D3E22ad9d0221";

    res.set("Cache-Control", "private, no-store");

    return res.json({
        success: true,
        network: "BNB Smart Chain (BEP-20)",
        address: projectAddress,
        tokens: ["USDT", "UTR"]
    });

});

// ORIGINAL PROJECT WALLET QR CODE

router.get("/project-wallet-qr", (req, res) => {

    const path = require("node:path");

    const imagePath = path.join(
        __dirname,
        "..",
        "private",
        "project-wallet.webp"
    );

    res.set("Cache-Control", "private, no-store");

    return res.sendFile(imagePath, error => {

        if (error && !res.headersSent) {

            return res.status(404).json({
                success: false,
                message: "Wallet QR unavailable"
            });

        }

    });

});

module.exports = router;