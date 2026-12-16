const { createClient } = require("@supabase/supabase-js");
const { supabaseAdmin } = require("../config/supabase");

async function resetPassword(req, res) {

    res.set("Cache-Control", "no-store");

    const {
        token_hash,
        password,
        confirm_password
    } = req.body || {};

    if (
        typeof token_hash !== "string" ||
        !token_hash ||
        token_hash.length > 512 ||
        typeof password !== "string" ||
        password.length < 8 ||
        Buffer.byteLength(password, "utf8") > 72 ||
        password !== confirm_password
    ) {
        return res.status(400).json({
            success: false,
            message: "Invalid token or password."
        });
    }

    try {

        const client = createClient(
            process.env.SUPABASE_URL,
            process.env.SUPABASE_ANON_KEY,
            {
                auth: {
                    autoRefreshToken: false,
                    persistSession: false,
                    detectSessionInUrl: false
                }
            }
        );

        const { data, error } =
            await client.auth.verifyOtp({
                token_hash,
                type: "recovery"
            });

        if (error || !data?.user || !data?.session) {

            return res.status(400).json({
                success: false,
                message: "Invalid or expired recovery link."
            });

        }

        const user = data.user;

        const email =
            (user.email || "").toLowerCase();

        const { data: member, error: memberError } =
            await supabaseAdmin
                .from("profile")
                .select("id,email,status")
                .eq("id", user.id)
                .maybeSingle();

        if (
            memberError ||
            !member ||
            member.status !== "ACTIVE" ||
            !email ||
            member.email?.toLowerCase() !== email ||
            user.app_metadata?.recovery_email_verified !== true ||
            user.app_metadata?.recovery_verified_address !== email
        ) {

            await client.auth.signOut({
                scope: "local"
            });

            return res.status(403).json({
                success: false,
                message: "Password recovery is not permitted."
            });

        }

        const { error: updateError } =
            await client.auth.updateUser({
                password
            });

        if (updateError) {

            await client.auth.signOut({
                scope: "local"
            });

            return res.status(400).json({
                success: false,
                message: "Password update failed. Request a new recovery link."
            });

        }

        const { error: logoutError } =
            await client.auth.signOut({
                scope: "global"
            });

        if (logoutError) {

            console.error(
                "Password reset session revocation failed"
            );

            return res.status(200).json({
                success: true,
                message: "Password changed. Session revocation could not be confirmed."
            });

        }

        return res.status(200).json({
            success: true,
            message: "Password reset successfully. Please login."
        });

    } catch {

        console.error("Password reset failed");

        return res.status(503).json({
            success: false,
            message: "Password recovery unavailable. Request a new link."
        });

    }

}

module.exports = {
    resetPassword
};