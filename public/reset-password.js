"use strict";

const resetForm =
    document.getElementById("reset-password-form");

const resetMessage =
    document.getElementById("reset-password-message");

const resetButton =
    document.getElementById("reset-submit-button");

const newPassword =
    document.getElementById("reset-new-password");

const confirmPassword =
    document.getElementById("reset-confirm-password");

const params = new URLSearchParams(
    window.location.hash.slice(1)
);

let recoveryToken = params.get("token_hash");

const recoveryType = params.get("type");

// Remove recovery token from browser URL

window.history.replaceState(
    null,
    "",
    window.location.pathname
);

if (
    recoveryToken &&
    recoveryToken.length <= 512 &&
    recoveryType === "recovery"
) {

    resetForm.hidden = false;

    resetMessage.textContent =
        "Enter your new password.";

} else {

    recoveryToken = null;

    resetForm.hidden = true;

    resetMessage.textContent =
        "Invalid recovery link. Please request a new link.";

}

let submitting = false;

resetForm.addEventListener("submit", async event => {

    event.preventDefault();

    if (submitting || !recoveryToken) {
        return;
    }

    const password = newPassword.value;

    const confirmation = confirmPassword.value;

    if (
        password.length < 8 ||
        new TextEncoder().encode(password).length > 72
    ) {

        resetMessage.textContent =
            "Password must be at least 8 characters and no more than 72 bytes.";

        return;

    }

    if (password !== confirmation) {

        resetMessage.textContent =
            "Passwords do not match.";

        return;

    }

    submitting = true;

    resetButton.disabled = true;

    resetButton.textContent = "PLEASE WAIT...";

    resetMessage.textContent =
        "Updating your password...";

    try {

        const response = await fetch(
            "/api/auth/reset-password",
            {
                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                cache: "no-store",

                body: JSON.stringify({
                    token_hash: recoveryToken,
                    password,
                    confirm_password: confirmation
                })
            }
        );

        const result = await response.json();

        resetMessage.textContent =
            result.message || "Password reset failed.";

        recoveryToken = null;

        resetForm.reset();

        resetForm.hidden = true;

    } catch {

        recoveryToken = null;

        resetForm.reset();

        resetForm.hidden = true;

        resetMessage.textContent =
            "Unable to confirm password reset. Try login or request a new link.";

    } finally {

        submitting = false;

        resetButton.disabled = false;

        resetButton.textContent = "RESET PASSWORD";

    }

});