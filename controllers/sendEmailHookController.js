const { Webhook } = require("standardwebhooks");
const { Resend } = require("resend");
const { supabaseAdmin } = require("../config/supabase");


// ========================================
// VERIFY SUPABASE WEBHOOK SIGNATURE
// ========================================

function verifyEmailHook(req, res, next) {

    const secret =
        process.env.SUPABASE_SEND_EMAIL_HOOK_SECRET || "";

    if (!secret.startsWith("v1,whsec_")) {

        return res.status(503).json({
            error: {
                http_code: 503,
                message: "Email service unavailable"
            }
        });

    }

    if (!Buffer.isBuffer(req.rawBody)) {

        return res.status(400).json({
            error: {
                http_code: 400,
                message: "Invalid request body"
            }
        });

    }

    try {

        const webhook = new Webhook(
            secret.replace(/^v1,whsec_/, "")
        );

        const payload = webhook.verify(
            req.rawBody.toString("utf8"),
            {
                "webhook-id":
                    req.get("webhook-id") || "",

                "webhook-timestamp":
                    req.get("webhook-timestamp") || "",

                "webhook-signature":
                    req.get("webhook-signature") || ""
            }
        );

        req.verifiedEmailHook = payload;

        return next();

    } catch {

        return res.status(401).json({
            error: {
                http_code: 401,
                message: "Invalid webhook signature"
            }
        });

    }

}


// ========================================
// SEND SECURE RECOVERY EMAIL
// ========================================

async function sendEmailHook(req, res) {

    try {

        const { user, email_data } =
            req.verifiedEmailHook || {};

        if (
            !user?.id ||
            !user?.email ||
            !email_data
        ) {
            return res.status(400).json({
                error: {
                    http_code: 400,
                    message: "Invalid email request"
                }
            });
        }

        // Only password recovery is supported
        if (email_data.email_action_type !== "recovery") {

            return res.status(400).json({
                error: {
                    http_code: 400,
                    message: "Unsupported email action"
                }
            });

        }

        const email = user.email.trim().toLowerCase();

        const { data: member, error } =
            await supabaseAdmin
                .from("profile")
                .select("id,email,status")
                .eq("id", user.id)
                .maybeSingle();

        if (error) {
            throw new Error("Member lookup failed");
        }

        const { data: authData, error: authError } =
            await supabaseAdmin.auth.admin.getUserById(user.id);

        if (authError || !authData?.user) {
            throw new Error("Auth lookup failed");
        }

        const authUser = authData.user;

        // Recovery eligibility
        if (
            !member ||
            member.status !== "ACTIVE" ||
            member.email?.toLowerCase() !== email ||
            authUser.email?.toLowerCase() !== email ||
            authUser.app_metadata?.recovery_email_verified !== true ||
            authUser.app_metadata?.recovery_verified_address !== email
        ) {

            // Do not deliver a recovery token
            return res.status(200).json({});

        }

        const tokenHash = email_data.token_hash;

        if (
            typeof tokenHash !== "string" ||
            !tokenHash ||
            tokenHash.length > 512
        ) {
            throw new Error("Invalid recovery token");
        }

        const resetUrl = new URL(
            "https://ultrons.in/reset-password.html"
        );

        resetUrl.hash = new URLSearchParams({
            token_hash: tokenHash,
            type: "recovery"
        }).toString();

        const resend = new Resend(
            process.env.RESEND_API_KEY
        );

        const { error: emailError } =
            await resend.emails.send({

                from: process.env.RECOVERY_EMAIL_FROM,

                to: email,

                subject: "Reset your ULTRON password",

                text: [
                    "ULTRON Password Reset",
                    "",
                    "Click the link below to reset your password:",
                    "",
                    resetUrl.toString(),
                    "",
                    "If you did not request this, ignore this email.",
                    "",
                    "Never share your recovery link.",
                    "",
                    "ULTRON Security Team"
                ].join("\n")

            });

        if (emailError) {
            throw new Error("Recovery email delivery failed");
        }

        return res.status(200).json({});

    } catch {

        console.error("Secure recovery email failed");

        return res.status(503).json({
            error: {
                http_code: 503,
                message: "Email service unavailable"
            }
        });

    }

}


module.exports = {
    verifyEmailHook,
    sendEmailHook
};