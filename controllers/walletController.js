const { supabaseAdmin } = require("../config/supabase");

// ==========================================
// ULTRON V14 - WALLET CONTROLLER
// SIMULATION ONLY - NO REAL FUNDS
// ==========================================

const WALLET_NAMES = {
    DEPOSIT: "Deposit Wallet",
    IGNITE: "Ignite Income Wallet",
    INFINITY: "Infinity Income Wallet",
    PULSE: "Pulse Income Wallet",
    SYNERGY: "Synergy Income Wallet",
    PRESTIGE: "Prestige Income Wallet",
    WITHDRAWAL: "Withdrawal Wallet"
};

const WALLET_ORDER = Object.keys(WALLET_NAMES);

// Exact decimal arithmetic using BigInt

function toUnits(value) {
    const text = String(value);

    if (!/^\d+(\.\d{1,8})?$/.test(text)) {
        throw new Error("Invalid wallet amount");
    }

    const [whole, fraction = ""] = text.split(".");

    return (
        BigInt(whole) * 100000000n +
        BigInt(fraction.padEnd(8, "0"))
    );
}

function fromUnits(value) {
    if (value < 0n) {
        throw new Error("Invalid wallet balance");
    }

    const whole = value / 100000000n;

    const fraction = (value % 100000000n)
        .toString()
        .padStart(8, "0");

    return `${whole}.${fraction}`;
}

// ==========================================
// GET MEMBER WALLET BALANCES
// ==========================================

async function getWalletBalances(req, res) {
    try {
        const userId = req.member.id;

        const { data, error } = await supabaseAdmin
            .from("member_wallets")
            .select(`
                id,
                wallet_type,
                balance::text,
                locked_balance::text,
                currency,
                is_simulation,
                updated_at
            `)
            .eq("user_id", userId)
            .eq("is_simulation", true);

        if (error) {
            throw error;
        }

        if (
            !data ||
            data.length !== WALLET_ORDER.length ||
            !WALLET_ORDER.every(type =>
                data.some(wallet => wallet.wallet_type === type)
            )
        ) {
            return res.status(503).json({
                success: false,
                message: "Wallet initialization incomplete"
            });
        }

        const wallets = data.map(wallet => {
            const balance = toUnits(wallet.balance);
            const locked = toUnits(wallet.locked_balance);

            return {
                id: wallet.id,
                wallet_type: wallet.wallet_type,
                wallet_name: WALLET_NAMES[wallet.wallet_type],
                balance: fromUnits(balance),
                locked_balance: fromUnits(locked),
                available_balance: fromUnits(balance - locked),
                currency: wallet.currency,
                is_simulation: true,
                updated_at: wallet.updated_at
            };
        });

        wallets.sort(
            (a, b) =>
                WALLET_ORDER.indexOf(a.wallet_type) -
                WALLET_ORDER.indexOf(b.wallet_type)
        );

        return res.json({
            success: true,
            member_id: req.member.member_id,
            currency: "USDT",
            is_simulation: true,
            notice: "Simulation only - No real funds",
            wallets
        });

    } catch (error) {
        console.error("Wallet balance retrieval failed");

        return res.status(503).json({
            success: false,
            message: "Wallet service unavailable"
        });
    }
}

// ==========================================
// GET MEMBER WALLET TRANSACTIONS
// ==========================================

async function getWalletTransactions(req, res) {
    try {
        const userId = req.member.id;

        const walletType = req.query.wallet_type;

        if (
            walletType !== undefined &&
            !WALLET_ORDER.includes(walletType)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid wallet type"
            });
        }

        let walletQuery = supabaseAdmin
            .from("member_wallets")
            .select("id, wallet_type")
            .eq("user_id", userId)
            .eq("is_simulation", true);

        if (walletType) {
            walletQuery = walletQuery.eq(
                "wallet_type",
                walletType
            );
        }

        const {
            data: wallets,
            error: walletError
        } = await walletQuery;

        if (walletError) {
            throw walletError;
        }

        if (!wallets || wallets.length === 0) {
            return res.status(503).json({
                success: false,
                message: "Wallet unavailable"
            });
        }

        const walletIds = wallets.map(wallet => wallet.id);

        const walletMap = new Map(
            wallets.map(wallet => [
                wallet.id,
                wallet.wallet_type
            ])
        );

        const { data, error } = await supabaseAdmin
            .from("wallet_transactions")
            .select(`
                id,
                wallet_id,
                transaction_type,
                amount::text,
                balance_before::text,
                balance_after::text,
                reference_type,
                reference_id,
                description,
                created_at
            `)
            .in("wallet_id", walletIds)
            .eq("is_simulation", true)
            .order("created_at", { ascending: false })
            .order("id", { ascending: false })
            .limit(100);

        if (error) {
            throw error;
        }

        const transactions = (data || []).map(transaction => ({
            ...transaction,
            wallet_type: walletMap.get(transaction.wallet_id),
            wallet_name: WALLET_NAMES[
                walletMap.get(transaction.wallet_id)
            ],
            currency: "USDT",
            is_simulation: true
        }));

        // MEMBER TRANSACTION SUMMARY

let transactionSummary = null;

  if (!walletType) {

    const {
        data: summaryData,
        error: summaryError
    } = await supabaseAdmin.rpc(
        "get_member_transaction_summary",
        {
            p_user_id: userId
        }
    );

    if (summaryError) {

        console.error(
            "Transaction summary retrieval failed",
            summaryError.code
        );

    } else {

        transactionSummary = summaryData;

    }
    }

   return res.json({
       success: true,
       is_simulation: true,
       notice: "Simulation only - No real funds",
       total_returned: transactions.length,
       summary: transactionSummary,
       transactions
 });

    } catch (error) {
        console.error("Wallet transaction retrieval failed");

        return res.status(503).json({
            success: false,
            message: "Transaction service unavailable"
        });
    }
}

// ==========================================
// ULTRON - INCOME WALLET TRANSFER
// SIMULATION ONLY - NO REAL FUNDS
// ==========================================

async function transferWalletIncome(req, res) {

    try {

        const userId = req.member.id;

        const {
            source_wallet,
            amount,
            idempotency_key
        } = req.body || {};

        const allowedWallets = [
            "IGNITE",
            "INFINITY",
            "PULSE",
            "SYNERGY",
            "PRESTIGE"
        ];

        // Validate source wallet

        if (!allowedWallets.includes(source_wallet)) {

            return res.status(400).json({
                success: false,
                message: "Invalid source wallet"
            });

        }

        // Validate transfer amount

        if (
            typeof amount !== "string" ||
            !/^\d{1,16}(\.\d{1,8})?$/.test(amount)
        ) {

            return res.status(400).json({
                success: false,
                message: "Invalid transfer amount"
            });

        }

        const amountUnits = toUnits(amount);

        if (amountUnits < 500000000n) {

            return res.status(400).json({
                success: false,
                message: "Minimum transfer is 5 USDT"
            });

        }

        // Validate idempotency key

        if (
            typeof idempotency_key !== "string" ||
            !/^[a-zA-Z0-9:_-]{16,80}$/.test(
                idempotency_key
            )
        ) {

            return res.status(400).json({
                success: false,
                message: "Invalid request key"
            });

        }

        // Execute secure database transfer

        const { data, error } = await supabaseAdmin.rpc(
            "transfer_simulated_income",
            {
                p_user_id: userId,
                p_source_wallet: source_wallet,
                p_amount: fromUnits(amountUnits),
                p_idempotency_key:
                    `${userId}:${idempotency_key}`
            }
        );

        // Handle database errors

        if (error) {

            const knownErrors = {
                "Insufficient balance": 400,
                "Invalid source wallet": 400,
                "Invalid transfer amount": 400,
                "Invalid request key": 400,
                "Member is not active": 403,
                "Request key conflict": 409
            };

            if (
                Object.prototype.hasOwnProperty.call(
                    knownErrors,
                    error.message
                )
            ) {

                return res
                    .status(knownErrors[error.message])
                    .json({
                        success: false,
                        message: error.message
                    });

            }

            throw error;

        }

        // Verify simulation response

        if (
            !data ||
            data.success !== true ||
            data.is_simulation !== true
        ) {

            throw new Error(
                "Invalid transfer response"
            );

        }

        return res.json({
            ...data,
            success: true,
            is_simulation: true,
            currency: "USDT",
            notice: "Simulation only - No real funds"
        });

    } catch (error) {

        console.error(
            "Wallet transfer failed",
            error.code || "TRANSFER_ERROR"
        );

        return res.status(503).json({
            success: false,
            message: "Wallet transfer service unavailable"
        });

    }

}

// ==========================================
// ULTRON - MEMBER INCOME CAPPING
// SIMULATION ONLY - NO REAL FUNDS
// ==========================================

async function getIncomeCap(req, res) {

    try {

        const userId = req.member.id;

        const { data, error } = await supabaseAdmin
            .rpc("get_simulated_income_cap", {
                p_user_id: userId
            })
            .single();

        if (error) {
            throw error;
        }

        if (!data) {
            throw new Error("Income cap data unavailable");
        }

        return res.json({

            success: true,

            member_id: req.member.member_id,

            currency: "USDT",

            is_simulation: true,

            cap_rate: 250,

            total_deposit: data.total_deposit,

            maximum_income: data.maximum_income,

            lifetime_income: data.lifetime_income,

            remaining_income: data.remaining_income

        });

    } catch (error) {

        console.error(
            "Income cap retrieval failed",
            error.code || "INCOME_CAP_ERROR"
        );

        return res.status(503).json({

            success: false,

            message: "Income cap service unavailable"

        });

    }

}

// ==========================================
// MEMBER INCOME ANALYTICS
// SIMULATION ONLY - NO REAL FUNDS
// ==========================================

async function getIncomeAnalytics(req, res) {

    try {

        const period = req.query.period || "7";

        if (!["7", "30", "365"].includes(period)) {

            return res.status(400).json({
                success: false,
                message: "Invalid analytics period"
            });

        }

        const { data, error } = await supabaseAdmin.rpc(
            "get_simulated_income_analytics",
            {
                p_user_id: req.member.id,
                p_period: Number(period)
            }
        );

        if (error) {
            throw error;
        }

        const expectedPoints =
            period === "365" ? 12 : Number(period);

        if (
            !data ||
            data.success !== true ||
            data.is_simulation !== true ||
            data.currency !== "USDT" ||
            data.period !== Number(period) ||
            !Array.isArray(data.points) ||
            data.points.length !== expectedPoints
        ) {

            throw new Error(
                "Invalid income analytics response"
            );

        }

        return res.json({
            ...data,
            member_id: req.member.member_id,
            notice: "Simulation only - No real funds"
        });

    } catch (error) {

        console.error(
            "Income analytics retrieval failed",
            error.code || "ANALYTICS_ERROR"
        );

        return res.status(503).json({
            success: false,
            message: "Income analytics unavailable"
        });

    }

}

// ==========================================
// CONTROLLER EXPORTS
// ==========================================

// PULSE INCOME DASHBOARD

async function getPulseDetails(req, res) {

    try {

        const { data, error } = await supabaseAdmin.rpc(
            "get_member_pulse_details",
            {
                p_user_id: req.member.id
            }
        );

        if (error) {
            throw error;
        }

        if (!data || data.is_simulation !== true) {
            throw new Error("Pulse data unavailable");
        }

        return res.json({
            success: true,
            member_id: req.member.member_id,
            currency: "USDT",
            is_simulation: true,
            eligible_deposit: data.eligible_deposit,
            weekly_rate: data.weekly_rate,
            estimated_credit: data.estimated_credit,
            lifetime_income: data.lifetime_income,
            wallet_balance: data.wallet_balance,
            income_week: data.income_week
        });

    } catch (error) {

        console.error(
            "Pulse dashboard retrieval failed",
            error.code || "PULSE_ERROR"
        );

        return res.status(503).json({
            success: false,
            message: "Pulse service unavailable"
        });
    }
}

// MEMBER INCOME WALLET DETAILS

async function getIncomeWalletDetails(req, res) {

    try {

        const { data, error } = await supabaseAdmin.rpc(
            "get_member_income_wallet_details",
            {
                p_user_id: req.member.id
            }
        );

        if (error) {
            throw error;
        }

        if (!data || typeof data !== "object") {
            throw new Error("Income details unavailable");
        }

        return res.json({
            success: true,
            member_id: req.member.member_id,
            currency: "USDT",
            is_simulation: true,
            wallets: data
        });

    } catch (error) {

        console.error(
            "Income wallet details failed",
            error.code || "INCOME_WALLET_ERROR"
        );

        return res.status(503).json({
            success: false,
            message: "Income details unavailable"
        });

    }
}

module.exports = {
    getWalletBalances,
    getWalletTransactions,
    transferWalletIncome,
    getIncomeCap,
    getIncomeAnalytics,
    getPulseDetails,
    getIncomeWalletDetails
};