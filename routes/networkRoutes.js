const express = require("express");

const {
    requireMember
} = require("../middleware/authMiddleware");

const {
    getMemberNetwork,
    getMemberRankDashboard
} = require("../controllers/networkController");

const router = express.Router();

// ==========================================
// DISABLE RESPONSE CACHING
// ==========================================

router.use((req, res, next) => {

    res.set("Cache-Control", "no-store");

    next();

});

// ==========================================
// MEMBER AUTHENTICATION
// ==========================================

router.use(requireMember);

// ==========================================
// MEMBER NETWORK
// ==========================================

router.get("/", getMemberNetwork);

// ==========================================
// RANK & ACHIEVEMENT DASHBOARD
// ==========================================

router.get("/rank", getMemberRankDashboard);

module.exports = router;