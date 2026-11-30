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

        next();

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Authentication failed"
        });
    }
}

module.exports = {
    requireMember
};