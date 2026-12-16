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

   const isProduction =
    process.env.NODE_ENV === "production";

const isLocalRequest =
    ["127.0.0.1", "::1", "::ffff:127.0.0.1"]
        .includes(req.ip);

const adminAccessEnabled = isProduction
    ? process.env.ENABLE_PRODUCTION_ADMIN === "true" &&
      isLocalRequest
    : process.env.ENABLE_TEST_ADMIN === "true" &&
      isLocalRequest;

if (!adminAccessEnabled) {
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