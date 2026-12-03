
const { supabaseAdmin } = require("../config/supabase");

const UUID_PATTERN =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const DEPOSIT_FIELDS = `
    id,
    amount::text,
    currency,
    network,
    conversion_rate::text,
    converted_amount::text,
    settlement_currency,
    wallet_address,
    transaction_hash,
    status,
    is_simulation,
    created_at,
    reviewed_at,
    rejection_reason,
    member:profile!deposits_user_id_fkey(
        member_id,
        full_name,
        status
    )
`;

// ADMIN DEPOSIT LIST

async function getAdminDeposits(req, res) {

    try {

        const status = req.query.status || "PENDING";

        if (![
            "ALL",
            "PENDING",
            "APPROVED",
            "REJECTED"
        ].includes(status)) {

            return res.status(400).json({
                success: false,
                message: "Invalid deposit status"
            });

        }

        let query = supabaseAdmin
            .from("deposits")
            .select(DEPOSIT_FIELDS)
            .eq("is_simulation", true);

        if (status !== "ALL") {
            query = query.eq("status", status);
        }

        const { data, error } = await query
            .order("created_at", {
                ascending: false
            })
            .order("id", {
                ascending: false
            })
            .limit(100);

        if (error) {
            throw error;
        }

        return res.status(200).json({
            success: true,
            is_simulation: true,
            total_returned: data.length,
            deposits: data
        });

    } catch (error) {

        return res.status(503).json({
            success: false,
            message: "Deposit list unavailable"
        });

    }

}

// ADMIN DEPOSIT DETAILS

async function getAdminDepositDetails(req, res) {

    const depositId = req.params.depositId;

    if (!UUID_PATTERN.test(depositId || "")) {

        return res.status(400).json({
            success: false,
            message: "Invalid deposit ID"
        });

    }

    try {

        const { data, error } = await supabaseAdmin
            .from("deposits")
            .select(DEPOSIT_FIELDS)
            .eq("id", depositId)
            .eq("is_simulation", true)
            .maybeSingle();

        if (error) {
            throw error;
        }

        if (!data) {

            return res.status(404).json({
                success: false,
                message: "Deposit not found"
            });

        }

        return res.status(200).json({
            success: true,
            is_simulation: true,
            deposit: data
        });

    } catch (error) {

        return res.status(503).json({
            success: false,
            message: "Deposit details unavailable"
        });

    }

}

// ADMIN DEPOSIT REVIEW

async function reviewAdminDeposit(req, res) {

    const depositId = req.params.depositId;
    const action = req.body?.action;

    if (!UUID_PATTERN.test(depositId || "")) {

        return res.status(400).json({
            success: false,
            message: "Invalid deposit ID"
        });

    }

    if (!["APPROVED", "REJECTED"].includes(action)) {

        return res.status(400).json({
            success: false,
            message: "Invalid deposit action"
        });

    }

    let reason = null;

    if (action === "REJECTED") {

        if (typeof req.body?.reason !== "string") {

            return res.status(400).json({
                success: false,
                message: "Rejection reason required"
            });

        }

        reason = req.body.reason.trim();

        if (!reason || reason.length > 500) {

            return res.status(400).json({
                success: false,
                message: "Enter a valid rejection reason"
            });

        }

    }

    try {

        const { data, error } = await supabaseAdmin.rpc(
            "review_simulated_deposit",
            {
                p_admin_id: req.admin.id,
                p_deposit_id: depositId,
                p_action: action,
                p_reason: reason
            }
        );

        if (error) {

            const knownErrors = {
                "Unauthorized admin": 403,
                "Deposit not found": 404,
                "Deposit already reviewed": 409,
                "Member is not active": 409,
                "Invalid deposit action": 400,
                "Valid rejection reason required": 400
            };

            if (
                error.code === "P0001" &&
                Object.hasOwn(knownErrors, error.message)
            ) {

                return res.status(
                    knownErrors[error.message]
                ).json({
                    success: false,
                    message: error.message
                });

            }

            throw error;

        }

        if (
            !data?.success ||
            data.is_simulation !== true ||
            data.status !== action
        ) {
            throw new Error("Invalid review response");
        }

        return res.status(200).json({
            success: true,
            is_simulation: true,
            deposit_id: data.deposit_id,
            status: data.status,
            transaction_id: data.transaction_id,
            message: action === "APPROVED"
                ? "Simulated deposit approved successfully"
                : "Deposit rejected successfully"
        });

    } catch (error) {

        return res.status(503).json({
            success: false,
            message: "Deposit review unavailable. Check current status before retrying."
        });

    }

}

module.exports = {
    getAdminDeposits,
    getAdminDepositDetails,
    reviewAdminDeposit
};
