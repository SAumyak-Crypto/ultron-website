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

        return res.json({
            success: true,
            is_simulation: true,
            notice: "Simulation only - No real funds",
            total_returned: transactions.length,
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

module.exports = {
    getWalletBalances,
    getWalletTransactions
};