const express = require("express");
const rateLimit = require("express-rate-limit");

const {
    getMemberProfile,
    loginMember,
    loginAdmin,
    recordAdminActivity,
    logoutMember,
    registerMember,
    checkRegistration,
    requestPasswordReset

} = require("../controllers/authController");

const { supabaseAdmin } = require("../config/supabase");

const {
    requireMember,
    requireAdmin,
    requireSuperAdmin
} = require("../middleware/authMiddleware");

const {
    sendRecoveryOTP,
    verifyRecoveryOTP
} = require("../controllers/recoveryController");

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

const passwordResetLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 3,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: {
        success: false,
        message: "Too many password reset requests. Try again after 15 minutes."
    }
});

const recoverySendLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 3,
    keyGenerator: req => req.member.id,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: {
        success: false,
        message: "Too many verification requests. Try again later."
    }
});

const recoveryVerifyLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    keyGenerator: req => req.member.id,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: {
        success: false,
        message: "Too many verification attempts. Try again later."
    }
});

router.post(
    "/recovery/send-otp",
    requireMember,
    recoverySendLimiter,
    sendRecoveryOTP
);

router.post(
    "/recovery/verify-otp",
    requireMember,
    recoveryVerifyLimiter,
    verifyRecoveryOTP
);

router.get(
    "/recovery/status",
    requireMember,
    (req, res) => {

        res.set("Cache-Control", "no-store");

        const email =
            req.member.email.trim().toLowerCase();

        const verified =
            req.user.email?.toLowerCase() === email &&
            req.user.app_metadata?.recovery_email_verified === true &&
            req.user.app_metadata?.recovery_verified_address === email;

        return res.status(200).json({
            success: true,
            verified: verified
        });

    }
);

router.post("/login", loginLimiter, loginMember);

router.post(
    "/forgot-password",
    passwordResetLimiter,
    requestPasswordReset
);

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

       const isProduction =
    process.env.NODE_ENV === "production";

    const isLocalRequest =
    ["127.0.0.1", "::1", "::ffff:127.0.0.1"]
        .includes(req.ip);

    const directAdminEnabled =
    process.env.ENABLE_DIRECT_ADMIN === "true";

   const adminAccessEnabled = isProduction
    ? process.env.ENABLE_PRODUCTION_ADMIN === "true" &&
      (
          isLocalRequest ||
          (directAdminEnabled && req.secure)
      )
    : process.env.ENABLE_TEST_ADMIN === "true" &&
      isLocalRequest;

if (!adminAccessEnabled) {
    return res.status(403).json({
        success: false,
        message: "Admin access disabled"
    });
}

        next();
    },
    loginAdmin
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

// ADMIN MEMBER DIRECTORY

router.get(
    "/admin/members",
    requireAdmin,
    requireSuperAdmin,
    async (req, res) => {

        res.set("Cache-Control", "no-store");

        try {

            const { data, error } = await supabaseAdmin
                .from("profile")
.select(`
    member_id,
    full_name,
    referral_id,
    country,
    status,
    created_at
`)
.order("created_at", {
    ascending: false
})
.order("member_id", {
    ascending: true
})
.limit(100);

            if (error) {

                throw new Error("Member lookup failed");

            }

            return res.status(200).json({

                success: true,

                members: data || []

            });

        } catch (error) {

            return res.status(503).json({

                success: false,

                message: "Member directory unavailable"

            });

        }

    }
);

// ADMIN MEMBER STATISTICS

router.get(
    "/admin/members/statistics",
    requireAdmin,
    requireSuperAdmin,
    async (req, res) => {

        res.set("Cache-Control", "no-store");

        try {

            const IST_OFFSET = 330 * 60 * 1000;

            const todayIST = new Date(
                Date.now() + IST_OFFSET
            ).toISOString().slice(0, 10);

            const start = new Date(
                `${todayIST}T00:00:00+05:30`
            );

            const end = new Date(
                start.getTime() + 86400000
            );

            const results = await Promise.all([

                supabaseAdmin
                    .from("profile")
                    .select("member_id", {
                        count: "exact",
                        head: true
                    }),

                supabaseAdmin
                    .from("profile")
                    .select("member_id", {
                        count: "exact",
                        head: true
                    })
                    .eq("status", "ACTIVE"),

                supabaseAdmin
                    .from("profile")
                    .select("member_id", {
                        count: "exact",
                        head: true
                    })
                    .eq("status", "BLOCKED"),

                supabaseAdmin
                    .from("profile")
                    .select("member_id", {
                        count: "exact",
                        head: true
                    })
                    .gte("created_at", start.toISOString())
                    .lt("created_at", end.toISOString())

            ]);

            if (
                results.some(result =>
                    result.error ||
                    !Number.isSafeInteger(result.count) ||
                    result.count < 0
                )
            ) {

                throw new Error("Statistics lookup failed");

            }

            return res.status(200).json({

                success: true,

                statistics: {

                    total: results[0].count,

                    active: results[1].count,

                    blocked: results[2].count,

                    today: results[3].count

                }

            });

        } catch (error) {

            return res.status(503).json({

                success: false,

                message: "Member statistics unavailable"

            });

        }

    }
);

// ADMIN TEST MEMBER DETAILS

router.get(
    "/admin/members/details/:memberId",
    requireAdmin,
    requireSuperAdmin,
    async (req, res) => {

        res.set("Cache-Control", "no-store");

        const memberId = String(
            req.params.memberId
        ).trim().toUpperCase();

        if (!/^UL[0-9]{6}$/.test(memberId)) {

            return res.status(400).json({
                success: false,
                message: "Invalid Member ID"
            });

        }

        try {

            const { data, error } = await supabaseAdmin
                   .from("profile")
                   .select(`
                    member_id,
                    full_name,
                    referral_id,
                    country,
                    status,
                     created_at,
                     updated_at
                    `)
                     .eq("member_id", memberId)
                      .maybeSingle();

            if (error) {
                throw new Error("Member lookup failed");
            }

            if (!data) {

                return res.status(404).json({
                    success: false,
                    message: "Member not found"
                });

            }

            return res.status(200).json({
                success: true,
                member: data
            });

        } catch (error) {

            return res.status(503).json({
                success: false,
                message: "Member details unavailable"
            });

        }

    }
);

// TEST ACCOUNT STATUS VALIDATION

function validateTestAccountStatus(req, res, next) {

    const memberId = String(
        req.params.memberId || ""
    ).trim().toUpperCase();

    const status = req.body?.status;

    if (!/^UL[0-9]{6}$/.test(memberId)) {

        return res.status(400).json({
            success: false,
            message: "Invalid Member ID"
        });

    }

    if (!["ACTIVE", "BLOCKED"].includes(status)) {

        return res.status(400).json({
            success: false,
            message: "Invalid account status"
        });

    }

    req.targetMemberId = memberId;

    req.targetMemberStatus = status;

    next();

}

// MEMBER STATUS UPDATE API

router.patch(
    "/admin/members/:memberId/status",

    requireAdmin,
    requireSuperAdmin,
    validateTestAccountStatus,

    async (req, res) => {

        res.set("Cache-Control", "no-store");

        try {

            const { data, error } = await supabaseAdmin.rpc(
                "update_member_status",
                {
                    p_admin_id: req.admin.id,
                    p_member_id: req.targetMemberId,
                    p_status: req.targetMemberStatus
                }
            );

            if (error || !data?.success) {

                if (error?.message === "Member not found") {
                    return res.status(404).json({
                        success: false,
                        message: "Member not found"
                    });
                }

                if (error?.message === "Permission denied") {
                    return res.status(403).json({
                        success: false,
                        message: "Permission denied"
                    });
                }

                throw new Error("Account status update failed");
            }

            return res.status(200).json({

                success: true,

                changed: data.changed,

                member_id: data.member_id,

                status: data.status,

                message: data.changed
                    ? "Member status updated successfully"
                    : "Account status unchanged"

            });

        } catch (error) {

            console.error(
                "ULTRON Member Status Error:",
                error.message
            );

            return res.status(503).json({

                success: false,

                message: "Account status update unavailable"

            });

        }

    }
);

module.exports = router;