const {
    createAuthClient
} = require("./authController");

async function changePassword(req, res) {

    res.set("Cache-Control", "no-store");

    const {
        current_password,
        new_password,
        confirm_password
    } = req.body || {};

    if (
        typeof current_password !== "string" ||
        current_password.length < 8 ||
        Buffer.byteLength(current_password, "utf8") > 72 ||
        typeof new_password !== "string" ||
        new_password.length < 8 ||
        Buffer.byteLength(new_password, "utf8") > 72 ||
        new_password !== confirm_password ||
        current_password === new_password
    ) {
        return res.status(400).json({
            success: false,
            message: "Invalid password details."
        });
    }

    try {

        const client = createAuthClient();

        const { data, error } =
            await client.auth.signInWithPassword({

                email: req.member.email,
                password: current_password

            });

        if (
            error ||
            !data?.session ||
            data.user?.id !== req.member.id
        ) {
            return res.status(401).json({
                success: false,
                message: "Current password is incorrect."
            });
        }

        const { error: updateError } =
            await client.auth.updateUser({
                password: new_password
            });

        if (updateError) {

            await client.auth.signOut({
                scope: "local"
            });

            return res.status(400).json({
                success: false,
                message: "Password update failed."
            });
        }

        const { error: logoutError } =
            await client.auth.signOut({
                scope: "global"
            });

        if (logoutError) {
            console.error(
                "Password change session revocation failed"
            );
        }

        return res.status(200).json({
            success: true,
            session_revocation_confirmed: !logoutError,
            message: logoutError
                ? "Password changed. Session revocation could not be confirmed."
                : "Password changed successfully. Please login again."
        });

    } catch {

        console.error("Change password failed");

        return res.status(503).json({
            success: false,
            message: "Password update unavailable."
        });

    }

}

module.exports = {
    changePassword
};