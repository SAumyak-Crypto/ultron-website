const express = require("express");

const {
    requireAdmin,
    requireSuperAdmin
} = require("../middleware/authMiddleware");

const {
    getAdminMemberNetwork
} = require("../controllers/adminNetworkController");

const router = express.Router();

// DISABLE RESPONSE CACHE

router.use((req, res, next) => {

    res.set("Cache-Control", "no-store");

    next();

});

// LOCAL TEST SECURITY

router.use((req, res, next) => {

    if (
        process.env.NODE_ENV === "production" ||
        process.env.ENABLE_TEST_ADMIN !== "true" ||
        req.socket.remoteAddress !== "127.0.0.1"
    ) {

        return res.status(403).json({

            success: false,

            message: "Admin network access disabled"

        });
    }

    next();

});

// ADMIN AUTHENTICATION

router.use(requireAdmin);

router.use(requireSuperAdmin);

// ADMIN NETWORK DETAILS

router.get(
    "/:memberId",
    getAdminMemberNetwork
);

module.exports = router;