const { supabaseAdmin } = require("../config/supabase");

const NETWORK_BATCH_SIZE = 500;

async function getMemberNetwork(req, res) {

    res.set("Cache-Control", "no-store");

    try {

        const memberId = req.member.member_id;

        const data = [];
        const seenMembers = new Set();

        let offset = 0;

        // LOAD NETWORK IN BATCHES

        while (true) {

            const { data: batch, error } = await supabaseAdmin
                .rpc("get_member_network", {
                    p_member_id: memberId
                })
                .order("network_level", { ascending: true })
                .order("created_at", { ascending: true })
                .order("member_id", { ascending: true })
                .range(
                    offset,
                    offset + NETWORK_BATCH_SIZE - 1
                );

            if (error || !Array.isArray(batch)) {

                console.error(
                    "ULTRON Network RPC Error:",
                    error
                );

                return res.status(503).json({
                    success: false,
                    message: "Network service unavailable"
                });
            }

            if (batch.length === 0) {
                break;
            }

            for (const member of batch) {

                if (seenMembers.has(member.member_id)) {

                    return res.status(503).json({
                        success: false,
                        message: "Network changed. Please retry."
                    });
                }

                seenMembers.add(member.member_id);

                data.push(member);
            }

            offset += batch.length;
        }

        // LEVEL-WISE STATISTICS

       // SIMULATED TEAM BUSINESS SNAPSHOT

const {
    data: businessSnapshot,
    error: businessError
} = await supabaseAdmin.rpc(
    "get_simulated_team_business_snapshot",
    {
        p_member_id: memberId
    }
);

if (
    businessError ||
    !businessSnapshot ||
    !Array.isArray(businessSnapshot.levels) ||
    businessSnapshot.levels.length !== 5
) {

    console.error(
        "ULTRON Team Business Error:",
        businessError
    );

    return res.status(503).json({

        success: false,

        message: "Team business service unavailable"

    });
}

const businessData = businessSnapshot.levels;

const businessSummary = businessSnapshot;

const levels = [];

        for (let level = 1; level <= 5; level++) {

            const members = data.filter(
                member => member.network_level === level
            );

           const levelBusiness = businessData.find(
    item => item.network_level === level
);

if (!levelBusiness) {
    throw new Error("Missing level business data");
}

levels.push({
    level: level,

    total_members: members.length,

    active_members: members.filter(
        member => member.status === "ACTIVE"
    ).length,

    blocked_members: members.filter(
        member => member.status === "BLOCKED"
    ).length,

    approved_deposits: levelBusiness.approved_deposits,

    simulated_business: levelBusiness.simulated_business
});
        }

        // NETWORK RESPONSE

        return res.status(200).json({

            success: true,

            member_id: memberId,

            total_members: data.length,

            direct_members: levels[0].total_members,

            active_members: data.filter(
                member => member.status === "ACTIVE"
            ).length,

            blocked_members: data.filter(
                member => member.status === "BLOCKED"
            ).length,

            direct_business: businessSummary.direct_business,

total_team_business: businessSummary.total_team_business,

lifetime_team_business: businessSummary.lifetime_team_business,

business_currency: "USDT",

is_simulation: true,

levels: levels,

members: data

        });

    } catch (error) {

        console.error(
            "ULTRON Network Controller Error:",
            error.message
        );

        return res.status(500).json({

            success: false,

            message: "Unable to load referral network"

        });
    }
}

module.exports = {
    getMemberNetwork
};