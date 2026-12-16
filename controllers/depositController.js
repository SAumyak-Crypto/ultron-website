const { supabaseAdmin } = require("../config/supabase");

// ==========================================
// ULTRON V15 - DEPOSIT CONTROLLER
// SIMULATION ONLY - NO REAL FUNDS
// ==========================================

// SUBMIT DEPOSIT

async function submitDeposit(req, res) {
    try {
        const {
    amount,
    currency,
    wallet_address,
    transaction_hash
} = req.body || {};

if (!["USDT", "UTR"].includes(currency)) {
    return res.status(400).json({
        success: false,
        message: "Unsupported cryptocurrency"
    });
}

        if (
    typeof amount !== "string" ||
    !/^\d{1,16}$/.test(amount)
) {
    return res.status(400).json({
        success: false,
        message: "Deposit amount must be a whole number"
    });
}

const units = BigInt(amount);

if (units < 5n) {
    return res.status(400).json({
        success: false,
        message: `Minimum deposit is 5 ${currency}`
    });
}

        const address =
            typeof wallet_address === "string"
                ? wallet_address.trim().toLowerCase()
                : "";

        const hash =
            typeof transaction_hash === "string"
                ? transaction_hash.trim().toLowerCase()
                : "";

            if (!/^0x[0-9a-f]{40}$/.test(address)) {
            return res.status(400).json({
            success: false,
            message: "Invalid test wallet address"
             });
            }

        if (!/^0x[0-9a-f]{64}$/.test(hash)) {
        return res.status(400).json({
        success: false,
        message: "Invalid test transaction hash"
           });
             }

                const simulationAddress =
                  "sim-wallet-" + address.slice(2);

                    const simulationHash =
                   "sim-tx-" + hash.slice(2);

        if (req.body.is_simulation !== true) {
            return res.status(400).json({
                success: false,
                message: "Simulation confirmation required"
            });
        }

        const { data, error } = await supabaseAdmin
            .from("deposits")
            .insert({
                user_id: req.member.id,
                amount,
                currency: currency,
                network: "BEP20",
                wallet_address: simulationAddress,
                transaction_hash: simulationHash,
                status: "PENDING",
                is_simulation: true
            })
            .select(
               "id, amount::text, currency, network, " +
"conversion_rate::text, converted_amount::text, " +
"settlement_currency, " +
                "wallet_address, transaction_hash, " +
                "status, is_simulation, created_at"
            )
            .single();

        if (error) {
            if (error.code === "23505") {
                return res.status(409).json({
                    success: false,
                    message: "Wallet address or transaction hash already submitted"
                });
            }

            console.error(
                "Deposit submission error:",
                error.code
            );

            return res.status(503).json({
                success: false,
                message: "Deposit service unavailable"
            });
        }

        return res.status(201).json({
            success: true,
            message: "Deposit submitted successfully",
            is_simulation: true,
            notice: "Simulation only - No real funds",
            deposit: data
        });

    } catch (error) {
        console.error(
            "Deposit controller error:",
            error.name
        );

        return res.status(500).json({
            success: false,
            message: "Unable to submit deposit"
        });
    }
}

// MEMBER DEPOSIT HISTORY

async function getDepositHistory(req, res) {
    try {
        const { data, error } = await supabaseAdmin
            .from("deposits")
            .select(
                "id, amount::text, currency, network, " +
"conversion_rate::text, converted_amount::text, " +
"settlement_currency, " +
                "wallet_address, transaction_hash, " +
                "status, rejection_reason, " +
                "is_simulation, created_at, reviewed_at"
            )
            .eq("user_id", req.member.id)
            .eq("is_simulation", true)
            .order("created_at", {
                ascending: false
            })
            .order("id", {
                ascending: false
            })
            .limit(100);

        if (error) {
            console.error(
                "Deposit history error:",
                error.code
            );

            return res.status(503).json({
                success: false,
                message: "Deposit history unavailable"
            });
        }

        return res.json({
            success: true,
            is_simulation: true,
            notice: "Simulation only - No real funds",
            total_returned: data.length,
            deposits: data
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Unable to load deposit history"
        });
    }
}

module.exports = {
    submitDeposit,
    getDepositHistory
};