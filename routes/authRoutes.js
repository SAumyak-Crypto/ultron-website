const express = require("express");
const rateLimit = require("express-rate-limit");

const {
    getMemberProfile,
    loginMember,
    loginAdmin,
    recordAdminActivity,
    logoutMember,
    registerMember,
    checkRegistration
} = require("../controllers/authController");

const { supabaseAdmin } = require("../config/supabase");

const {
    requireMember,
    requireAdmin,
    requireSuperAdmin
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

router.post(
    "/admin/login",
    loginLimiter,
    (req, res, next) => {

        if (
            process.env.NODE_ENV === "production" ||
            process.env.ENABLE_TEST_ADMIN !== "true" ||
            req.socket.remoteAddress !== "127.0.0.1"
        ) {
            return res.status(403).json({
                success: false,
                message: "Admin access disabled"
            });
        }

        return loginAdmin(req, res, next);
    }
);

router.get("/admin/me", requireAdmin, (req, res) => {

    res.set("Cache-Control", "no-store");

    return res.status(200).json({
        success: true,
        admin: {
            admin_id: req.admin.admin_id,
            full_name: req.admin.full_name,
            role: req.admin.role,
            status: req.admin.status
        }
    });

});

router.post(
    "/admin/logout",
    requireAdmin,
    async (req, res) => {

        res.set("Cache-Control", "no-store");

        try {

            const { error } = await supabaseAdmin
                .from("revoked_sessions")
                .insert({
                    session_id: req.sessionId,
                    user_id: req.user.id
                });

            if (error && error.code !== "23505") {
                return res.status(503).json({
                    success: false,
                    message: "Logout service unavailable"
                });
            }

            await recordAdminActivity(
                req.admin.id,
                "ADMIN_LOGOUT",
                {
                    admin_id: req.admin.admin_id,
                    role: req.admin.role
                }
            );

            return res.status(200).json({
                success: true,
                message: "Admin logout successful"
            });

        } catch (error) {

            return res.status(503).json({
                success: false,
                message: "Admin logout failed"
            });

        }
    }
);


router.get(
    "/admin/audit-logs",
    requireAdmin,
    requireSuperAdmin,
    async (req, res) => {

        res.set("Cache-Control", "no-store");

        try {

            const { data, error } = await supabaseAdmin
                .from("admin_audit_logs")
                .select("id, action, details, created_at")
                .order("created_at", { ascending: false })
                .limit(100);

            if (error) {
                throw new Error("Audit lookup failed");
            }

            return res.status(200).json({
                success: true,
                logs: data
            });

        } catch (error) {

            return res.status(503).json({
                success: false,
                message: "Audit logs unavailable"
            });

        }
    }
);

module.exports = router;