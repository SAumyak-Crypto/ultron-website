const { supabaseAdmin } = require("../config/supabase");


// ========================================
// ULTRON - DUAL CURRENCY WITHDRAWAL
// USDT + UTR
// FIXED CONVERSION RATE 1:1
// SIMULATION ONLY - NO REAL FUNDS
// ========================================

const SUPPORTED_CURRENCIES = ["USDT", "UTR"];

const MIN_WITHDRAWAL_UNITS = 500000000n;

const MAX_WITHDRAWAL_UNITS =
    1000000000000000000000000n;


// ========================================
// EXACT AMOUNT VALIDATION
// ========================================

function toWithdrawalUnits(value) {

    const text = String(value ?? "");

    if (!/^\d{1,16}(\.\d{1,8})?$/.test(text)) {
        return null;
    }

    const [whole, fraction = ""] = text.split(".");

    return (
        BigInt(whole) * 100000000n +
        BigInt(fraction.padEnd(8, "0"))
    );
}


// ========================================
// RPC ERROR HANDLER
// ========================================

function handleRpcError(res, error) {

    if (error.code === "42501") {
        return res.status(403).json({
            success: false,
            message: "Access denied"
        });
    }

    const allowedMessages = [

        "Invalid withdrawal amount",
        "Invalid withdrawal currency",
        "Invalid BEP20 wallet address",
        "Insufficient available balance",
        "Invalid request key",
        "Request key conflict",
        "Member is not active",
        "Withdrawal request not found",
        "Invalid withdrawal action",
        "Admin remark is too long",
        "Invalid status filter",
        "Invalid pagination",
        "Search is too long"

    ];

    if (allowedMessages.includes(error.message)) {

        return res.status(400).json({
            success: false,
            message: error.message
        });

    }

    console.error("Withdrawal RPC error:", {
    code: error.code,
    message: error.message,
    details: error.details,
    hint: error.hint
   });

    return res.status(500).json({
        success: false,
        message: "Withdrawal operation failed"
    });
}


// ========================================
// MEMBER WITHDRAWAL DASHBOARD
// ========================================

async function getWithdrawalDashboard(req, res) {

    try {

        res.set("Cache-Control", "no-store");

        const { data, error } = await supabaseAdmin.rpc(
            "get_simulated_withdrawal_dashboard",
            {
                p_user_id: req.member.id
            }
        );

        if (error) {
            return handleRpcError(res, error);
        }

        if (
            !data ||
            data.success !== true ||
            data.is_simulation !== true
        ) {
            return res.status(500).json({
                success: false,
                message: "Invalid withdrawal dashboard response"
            });
        }

        return res.status(200).json(data);

    } catch (error) {

        return res.status(500).json({
            success: false,
            message: "Unable to load withdrawal dashboard"
        });

    }
}


// ========================================
// MEMBER DUAL CURRENCY WITHDRAWAL REQUEST
// ========================================

async function requestWithdrawal(req, res) {

    try {

        res.set("Cache-Control", "no-store");

        const {
            amount,
            currency = "USDT",
            wallet_address,
            idempotency_key
        } = req.body || {};


        // VALIDATE CURRENCY

        const selectedCurrency =
            typeof currency === "string"
                ? currency.trim().toUpperCase()
                : "";

        if (
            !SUPPORTED_CURRENCIES.includes(
                selectedCurrency
            )
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid withdrawal currency"
            });
        }


        // VALIDATE EXACT AMOUNT

        const amountText = String(amount ?? "");

        const amountUnits =
            toWithdrawalUnits(amountText);

        if (
            amountUnits === null ||
            amountUnits < MIN_WITHDRAWAL_UNITS ||
            amountUnits >= MAX_WITHDRAWAL_UNITS
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid withdrawal amount"
            });
        }


        // VALIDATE BEP20 WALLET ADDRESS

        if (
            typeof wallet_address !== "string" ||
            !/^0x[0-9a-fA-F]{40}$/.test(
                wallet_address.trim()
            ) ||
            /^0x0{40}$/.test(
                wallet_address.trim()
            )
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid BEP20 wallet address"
            });
        }


        // VALIDATE IDEMPOTENCY KEY

        if (
            typeof idempotency_key !== "string" ||
            !idempotency_key.trim() ||
            idempotency_key.length > 128
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid request key"
            });
        }


        // CALL DUAL CURRENCY DATABASE FUNCTION

        const { data, error } = await supabaseAdmin.rpc(

            "request_simulated_withdrawal",

            {
                p_user_id: req.member.id,

                p_amount: amountText,

                p_wallet_address:
                    wallet_address.trim(),

                p_idempotency_key:
                    idempotency_key.trim(),

                p_currency: selectedCurrency
            }

        );

        if (error) {
            return handleRpcError(res, error);
        }

        if (
            !data ||
            data.is_simulation !== true
        ) {
            return res.status(500).json({
                success: false,
                message: "Invalid withdrawal response"
            });
        }

        return res.status(
            data.success
                ? (data.duplicate ? 200 : 201)
                : 409
        ).json(data);

    } catch (error) {

        return res.status(500).json({
            success: false,
            message: "Unable to create withdrawal request"
        });

    }
}


// ========================================
// ADMIN WITHDRAWAL LIST
// ========================================

async function getAdminWithdrawals(req, res) {

    try {

        res.set("Cache-Control", "no-store");

        const status = String(
            req.query.status || "ALL"
        ).trim().toUpperCase();

        const search = String(
            req.query.search || ""
        ).trim();

        const currency = String(
            req.query.currency ?? "ALL"
        ).trim().toUpperCase();

        const limit = Number(
            req.query.limit ?? 50
        );

        const offset = Number(
            req.query.offset ?? 0
        );

        if (
            ![
                "ALL",
                "PENDING",
                "APPROVED",
                "REJECTED"
           ].includes(status) ||

  ![
    "ALL",
    "USDT",
    "UTR"
  ].includes(currency) ||

  search.length > 128 ||

            !Number.isInteger(limit) ||
            limit < 1 ||
            limit > 100 ||

            !Number.isInteger(offset) ||
            offset < 0 ||
            offset > 2147483647
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid search or filter"
            });
        }


        const { data, error } = await supabaseAdmin.rpc(

            "get_simulated_admin_withdrawals",

            {
                 p_status: status,
                 p_search: search || null,
                 p_limit: limit,
                 p_offset: offset,
                 p_currency: currency
             }

        );

        if (error) {
            return handleRpcError(res, error);
        }

        if (
            !data ||
            data.success !== true ||
            data.is_simulation !== true
        ) {
            return res.status(500).json({
                success: false,
                message: "Invalid admin withdrawal response"
            });
        }

        return res.status(200).json(data);

    } catch (error) {

        return res.status(500).json({
            success: false,
            message: "Unable to load withdrawal requests"
        });

    }
}


// ========================================
// ADMIN APPROVE / REJECT WITHDRAWAL
// ========================================

async function reviewWithdrawal(req, res) {

    try {

        res.set("Cache-Control", "no-store");

        const {
            request_id,
            action,
            admin_remark,
            transaction_hash
        } = req.body || {};

        const uuidPattern =
            /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

        // VALIDATE REQUEST ID

        if (
            typeof request_id !== "string" ||
            !uuidPattern.test(request_id)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid withdrawal request"
            });
        }

        // VALIDATE ADMIN ACTION

        const reviewAction =
            String(action || "")
                .trim()
                .toUpperCase();

        if (
            !["APPROVE", "REJECT"].includes(reviewAction)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid withdrawal action"
            });
        }

        // VALIDATE ADMIN REMARK

        if (
            admin_remark != null &&
            (
                typeof admin_remark !== "string" ||
                admin_remark.length > 1000
            )
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid admin remark"
            });
        }

        // MANUAL TRANSACTION HASH

        let manualHash = null;

        if (reviewAction === "APPROVE") {

            if (
                typeof transaction_hash !== "string" ||
                !/^0x[0-9a-fA-F]{64}$/.test(
                    transaction_hash.trim()
                )
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Valid transaction hash is required"
                });
            }

            manualHash =
                transaction_hash.trim().toLowerCase();

        }

        // PROCESS WITHDRAWAL

        const { data, error } = await supabaseAdmin.rpc(

            "review_simulated_withdrawal",

            {
                p_request_id: request_id,

                p_admin_id: req.admin.id,

                p_action: reviewAction,

                p_admin_remark:
                    admin_remark?.trim() || null,

                p_transaction_hash: manualHash
            }

        );

        if (error) {

            if (
                error.code === "23505" &&
                error.message?.includes(
                    "uq_simulated_withdrawal_transaction_hash"
                )
            ) {
                return res.status(409).json({
                    success: false,
                    message: "Transaction hash already used"
                });
            }

            if (
                error.message ===
                "Valid transaction hash is required"
            ) {
                return res.status(400).json({
                    success: false,
                    message: error.message
                });
            }

            return handleRpcError(res, error);
        }

        if (
            !data ||
            data.is_simulation !== true
        ) {
            return res.status(500).json({
                success: false,
                message: "Invalid withdrawal review response"
            });
        }

        return res.status(
            data.success ? 200 : 409
        ).json(data);

    } catch (error) {

        return res.status(500).json({
            success: false,
            message: "Unable to process withdrawal"
        });

    }
}
// ========================================
// EXPORT CONTROLLERS
// ========================================

module.exports = {

    getWithdrawalDashboard,
    requestWithdrawal,
    getAdminWithdrawals,
    reviewWithdrawal

};