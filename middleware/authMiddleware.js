const { supabase, supabaseAdmin } = require("../config/supabase");

async function requireMember(req, res, next) {
    try {
        const authorization = req.headers.authorization || "";

        if (!authorization.startsWith("Bearer ")) {
            return res.status(401).json({
                success: false,
                message: "Authentication required"
            });
        }

        const token = authorization.slice(7).trim();

        const { data, error } = await supabase.auth.getUser(token);

        if (error || !data.user) {
            return res.status(401).json({
                success: false,
                message: "Invalid or expired session"
            });
        }

        // VERIFIED TOKEN SESSION ID
        let sessionId;

        try {
            const parts = token.split(".");

            if (parts.length !== 3) {
                throw new Error("Invalid token");
            }

            const payload = JSON.parse(
                Buffer.from(parts[1], "base64url").toString("utf8")
            );

            sessionId = payload.session_id;

            const uuidPattern =
                /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

            if (
                typeof sessionId !== "string" ||
                !uuidPattern.test(sessionId) ||
                payload.sub !== data.user.id
            ) {
                throw new Error("Invalid session");
            }

        } catch {
            return res.status(401).json({
                success: false,
                message: "Invalid session information"
            });
        }

        // ACTIVE SESSION CHECK

const {
    data: sessionActive,
    error: activeSessionError
} = await supabaseAdmin.rpc(
    "is_auth_session_active",
    {
        p_user_id: data.user.id,
        p_session_id: sessionId
    }
);

if (activeSessionError) {

    return res.status(503).json({
        success: false,
        message: "Session verification unavailable"
    });

}

if (sessionActive !== true) {

    return res.status(401).json({
        success: false,
        message: "Session expired. Please login again."
    });

}

        // SESSION REVOCATION CHECK
        const { data: revokedSession, error: sessionError } =
            await supabaseAdmin
                .from("revoked_sessions")
                .select("session_id")
                .eq("session_id", sessionId)
                .maybeSingle();

        if (sessionError) {
            return res.status(503).json({
                success: false,
                message: "Session verification unavailable"
            });
        }

        if (revokedSession) {
            return res.status(401).json({
                success: false,
                message: "Session revoked. Please login again."
            });
        }

        // MEMBER PROFILE VERIFICATION
        const { data: profile, error: profileError } =
            await supabaseAdmin
                .from("profile")
                .select("id, member_id, full_name, email, mobile, country, status, created_at")
                .eq("id", data.user.id)
                .maybeSingle();

        if (profileError) {
            return res.status(503).json({
                success: false,
                message: "Account verification unavailable"
            });
        }

        if (!profile || profile.status !== "ACTIVE") {
            return res.status(403).json({
                success: false,
                message: "Account access denied"
            });
        }

        req.user = data.user;
        req.member = profile;
        req.sessionId = sessionId;

        next();

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Authentication failed"
        });
    }
}

async function requireAdmin(req, res, next) {

    res.set("Cache-Control", "no-store");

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

    try {

        const authorization =
            req.headers.authorization || "";

        if (!authorization.startsWith("Bearer ")) {
            return res.status(401).json({
                success: false,
                message: "Admin authentication required"
            });
        }

        const token = authorization.slice(7).trim();

        const { data, error } =
            await supabase.auth.getUser(token);

        if (error || !data?.user) {
            return res.status(401).json({
                success: false,
                message: "Invalid or expired session"
            });
        }

        const payload = JSON.parse(
            Buffer.from(
                token.split(".")[1],
                "base64url"
            ).toString("utf8")
        );

        const sessionId = payload.session_id;

        const uuidPattern =
            /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

        if (
            !uuidPattern.test(sessionId || "") ||
            payload.sub !== data.user.id
        ) {
            return res.status(401).json({
                success: false,
                message: "Invalid session"
            });
        }

        const {
            data: revokedSession,
            error: sessionError
        } = await supabaseAdmin
            .from("revoked_sessions")
            .select("session_id")
            .eq("session_id", sessionId)
            .maybeSingle();

        if (sessionError) {
            throw new Error("Session verification failed");
        }

        if (revokedSession) {
            return res.status(401).json({
                success: false,
                message: "Session revoked"
            });
        }

        const {
            data: admin,
            error: adminError
        } = await supabaseAdmin
            .from("admin_users")
            .select("id, admin_id, full_name, email, role, status")
            .eq("id", data.user.id)
            .maybeSingle();

        if (adminError) {
            throw new Error("Admin verification failed");
        }

        if (
            !admin ||
            admin.status !== "ACTIVE" ||
            !["SUPER_ADMIN", "ADMIN"].includes(admin.role)
        ) {
            return res.status(403).json({
                success: false,
                message: "Admin access denied"
            });
        }

        req.user = data.user;
        req.admin = admin;
        req.sessionId = sessionId;

        next();

    } catch (error) {

        return res.status(503).json({
            success: false,
            message: "Admin verification unavailable"
        });

    }
}

function requireSuperAdmin(req, res, next) {

    if (
        !req.admin ||
        req.admin.status !== "ACTIVE" ||
        req.admin.role !== "SUPER_ADMIN"
    ) {

        return res.status(403).json({
            success: false,
            message: "Super Admin permission required"
        });

    }

    next();

}


module.exports = {
    requireMember,
    requireAdmin,
    requireSuperAdmin
};