const { supabaseAdmin } = require("../config/supabase");

const NETWORK_BATCH_SIZE = 500;

async function getAdminMemberNetwork(req, res) {

    res.set("Cache-Control", "no-store");

    const memberId = String(
        req.params.memberId || ""
    ).trim().toUpperCase();

    if (!/^UL[0-9]{6}$/.test(memberId)) {

        return res.status(400).json({
            success: false,
            message: "Invalid Member ID"
        });
    }

    try {

        // FIND TARGET MEMBER

        const { data: member, error: memberError } =
            await supabaseAdmin
                .from("profile")
                .select(`
                    member_id,
                    full_name,
                    referral_id,
                    status,
                    created_at
                `)
                .eq("member_id", memberId)
                .maybeSingle();

        if (memberError) {
            throw new Error("Member lookup failed");
        }

        if (!member) {

            return res.status(404).json({
                success: false,
                message: "Member not found"
            });
        }

        // LOAD NETWORK DATA

        const members = [];
        const seenMembers = new Set();

        let offset = 0;

        while (true) {

            const { data: batch, error } =
                await supabaseAdmin
                    .rpc("get_member_network", {
                        p_member_id: memberId
                    })
                    .order("network_level", {
                        ascending: true
                    })
                    .order("created_at", {
                        ascending: true
                    })
                    .order("member_id", {
                        ascending: true
                    })
                    .range(
                        offset,
                        offset + NETWORK_BATCH_SIZE - 1
                    );

            if (error || !Array.isArray(batch)) {
                throw new Error("Network lookup failed");
            }

            if (batch.length === 0) {
                break;
            }

            for (const item of batch) {

                if (seenMembers.has(item.member_id)) {

                    return res.status(503).json({
                        success: false,
                        message: "Network changed. Please retry."
                    });
                }

                seenMembers.add(item.member_id);
                members.push(item);
            }

            offset += batch.length;
        }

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
    throw new Error("Team business lookup failed");
}

const businessData = businessSnapshot.levels;
const businessSummary = businessSnapshot;

        // LEVEL-WISE STATISTICS

       const levels = [];

for (let level = 1; level <= 5; level++) {

    const levelMembers = members.filter(
        item => item.network_level === level
    );

    const levelBusiness = businessData.find(
        item => item.network_level === level
    );

    if (!levelBusiness) {
        throw new Error("Missing level business data");
    }

    levels.push({
        level: level,

        total_members: levelMembers.length,

        active_members: levelMembers.filter(
            item => item.status === "ACTIVE"
        ).length,

        blocked_members: levelMembers.filter(
            item => item.status === "BLOCKED"
        ).length,

        approved_deposits: levelBusiness.approved_deposits,

        simulated_business: levelBusiness.simulated_business
    });
}

        // ADMIN NETWORK RESPONSE

        return res.status(200).json({

            success: true,

            member: member,

            statistics: {

                direct_members: levels[0].total_members,

                total_members: members.length,

                active_members: members.filter(
                    item => item.status === "ACTIVE"
                ).length,

                blocked_members: members.filter(
                    item => item.status === "BLOCKED"
                ).length

            },

direct_business: businessSummary.direct_business,

total_team_business: businessSummary.total_team_business,

lifetime_team_business: businessSummary.lifetime_team_business,

business_currency: "USDT",

is_simulation: true,

levels: levels,

members: members

        });

    } catch (error) {

        console.error(
            "ULTRON Admin Network Error:",
            error.message
        );

        return res.status(503).json({

            success: false,

            message: "Admin network service unavailable"

        });
    }
}

module.exports = {
    getAdminMemberNetwork
};