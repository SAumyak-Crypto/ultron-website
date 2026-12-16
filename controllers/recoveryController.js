const crypto = require("node:crypto");
const { Resend } = require("resend");
const { supabaseAdmin } = require("../config/supabase");

function hashRecoveryCode(userId, email, code) {

    const secret = process.env.RECOVERY_OTP_SECRET;

    if (!secret || !/^[a-f0-9]{64}$/i.test(secret)) {
        throw new Error("Recovery secret not configured");
    }

    return crypto
        .createHmac("sha256", secret)
        .update(`${userId}:${email}:${code}`)
        .digest("hex");

}

async function sendRecoveryOTP(req, res) {

    res.set("Cache-Control", "no-store");

    try {

        const userId = req.member.id;
        const email = req.member.email.trim().toLowerCase();

        if (req.user.email?.toLowerCase() !== email) {
            return res.status(403).json({
                success: false,
                message: "Account email mismatch"
            });
        }

        if (
            req.user.app_metadata?.recovery_email_verified === true &&
            req.user.app_metadata?.recovery_verified_address === email
        ) {
            return res.status(200).json({
                success: true,
                message: "Your email is already verified."
            });
        }

        const code = crypto.randomInt(
            100000, 1000000
        ).toString();

        const codeHash = hashRecoveryCode(
            userId, email, code
        );

        const now = new Date();

        const expiresAt = new Date(
            now.getTime() + 10 * 60 * 1000
        ).toISOString();

        const { error: deleteError } =
            await supabaseAdmin
                .from("recovery_email_verifications")
                .delete()
                .eq("user_id", userId)
                .lte(
                    "created_at",
                    new Date(now.getTime() - 60000).toISOString()
                );

        if (deleteError) {
            throw new Error("OTP preparation failed");
        }

        const { error: saveError } =
            await supabaseAdmin
                .from("recovery_email_verifications")
                .insert({
                    user_id: userId,
                    email: email,
                    code_hash: codeHash,
                    expires_at: expiresAt,
                    attempts: 0
                });

        if (saveError?.code === "23505") {
            return res.status(429).json({
                success: false,
                message: "Please wait 60 seconds before requesting another code."
            });
        }

        if (saveError) {
            throw new Error("OTP storage failed");
        }

        const resend = new Resend(
            process.env.RESEND_API_KEY
        );

        const { error: emailError } =
            await resend.emails.send({

                from: process.env.RECOVERY_EMAIL_FROM,

                to: [email],

                subject: "ULTRON Email Verification",

                text:
                    `Your ULTRON verification code is: ${code}\n\n` +
                    "This code is valid for 10 minutes.\n" +
                    "Do not share this code with anyone.\n\n" +
                    "ULTRON Security Team"

            });

                 if (emailError) {
                 console.error(
                "Resend error:",
                 emailError.name,
                emailError.message
                );

    throw new Error("Email delivery failed");
 }

        return res.status(200).json({
            success: true,
            message: "Verification code sent to your registered email."
        });

    } catch (error) {

        console.error(
        "Recovery OTP request failed:",
         error.message
        );

        return res.status(503).json({
            success: false,
            message: "Unable to send verification code. Please try again later."
        });

    }

}

async function verifyRecoveryOTP(req, res) {

    res.set("Cache-Control", "no-store");

    try {

        const code = req.body?.code;

        if (
            typeof code !== "string" ||
            !/^[0-9]{6}$/.test(code)
        ) {
            return res.status(400).json({
                success: false,
                message: "Enter a valid 6-digit verification code."
            });
        }

        const userId = req.member.id;

        const email =
            req.member.email.trim().toLowerCase();

        if (req.user.email?.toLowerCase() !== email) {

            return res.status(403).json({
                success: false,
                message: "Account email mismatch"
            });

        }

        const codeHash = hashRecoveryCode(
            userId,
            email,
            code
        );

        const { data: verified, error: verifyError } =
            await supabaseAdmin.rpc(
                "consume_recovery_otp",
                {
                    p_user_id: userId,
                    p_email: email,
                    p_code_hash: codeHash
                }
            );

        if (verifyError) {
            throw new Error("OTP verification failed");
        }

        if (verified !== true) {

            return res.status(400).json({
                success: false,
                message: "Invalid or expired verification code."
            });

        }

        const { data, error: userError } =
            await supabaseAdmin.auth.admin.getUserById(
                userId
            );

        if (
            userError ||
            !data?.user ||
            data.user.email?.toLowerCase() !== email
        ) {
            throw new Error("Account verification failed");
        }

        const { error: updateError } =
            await supabaseAdmin.auth.admin.updateUserById(
                userId,
                {
                    app_metadata: {
                        recovery_email_verified: true,
                        recovery_verified_address: email
                    }
                }
            );

        if (updateError) {
            throw new Error("Verification update failed");
        }

        return res.status(200).json({
            success: true,
            verified: true,
            message: "Email verified successfully."
        });

    } catch (error) {

        console.error("Recovery verification failed");

        return res.status(503).json({
            success: false,
            message: "Verification unavailable. Please request a new code."
        });

    }

}

module.exports = {
    hashRecoveryCode,
    sendRecoveryOTP,
    verifyRecoveryOTP
};