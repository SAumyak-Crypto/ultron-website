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

// ==========================================
// ULTRON RANK & ACHIEVEMENT DASHBOARD
// ==========================================

async function getMemberRankDashboard(req, res) {

    res.set("Cache-Control", "no-store");

    try {

        const userId = req.member?.id;

        const memberId = req.member?.member_id;

        // VERIFY AUTHENTICATION

        if (!userId || !memberId) {

            return res.status(401).json({

                success: false,

                message: "Authentication required"

            });

        }

        // LOAD COMPLETE RANK DASHBOARD

        const {
            data: rankData,
            error: rankError
        } = await supabaseAdmin.rpc(

            "get_simulated_rank_dashboard",

            {
                p_user_id: userId
            }

        );

        // VERIFY DATABASE RESPONSE

        if (
            rankError ||
            !rankData ||
            rankData.success !== true ||
            rankData.is_simulation !== true ||
            !Array.isArray(rankData.rank_collection) ||
            !Array.isArray(rankData.achievement_history)
        ) {

            console.error(
                "ULTRON Rank Dashboard RPC Error:",
                rankError?.message
            );

            return res.status(503).json({

                success: false,

                message: "Rank service unavailable"

            });

        }

        // VERIFY MEMBER OWNERSHIP

        if (rankData.member_id !== memberId) {

            return res.status(503).json({

                success: false,

                message: "Unable to verify member data"

            });

        }

        // RETURN COMPLETE RANK INFORMATION

        return res.status(200).json({

            success: true,

            member_id: memberId,

            // CURRENT RANK

            current_rank:
                rankData.current_rank,

            current_rank_name:
                rankData.current_rank_name,

            // NEXT RANK

            next_rank:
                rankData.next_rank,

            next_rank_name:
                rankData.next_rank_name,

            next_rank_target:
                rankData.next_rank_target,

            next_rank_reward:
                rankData.next_rank_reward,

            // TEAM BUSINESS

            total_team_business:
                rankData.total_team_business,

            qualified_business:
                rankData.qualified_business,

            strongest_leg_business:
                rankData.strongest_leg_business,

            other_legs_business:
                rankData.other_legs_business,

            total_business_legs:
                rankData.total_business_legs,

            // QUALIFICATION

            minimum_legs_completed:
                rankData.minimum_legs_completed,

            remaining_business_legs:
                rankData.remaining_business_legs,

            own_approved_deposit:
                rankData.own_approved_deposit,

            own_deposit_qualified:
                rankData.own_deposit_qualified,

            minimum_own_deposit:
                rankData.minimum_own_deposit,

            // PROGRESS DETAILS

            remaining_business:
                rankData.remaining_business,

            strongest_leg_required:
                rankData.strongest_leg_required,

            other_legs_required:
                rankData.other_legs_required,

            progress_percentage:
                rankData.progress_percentage,

            // PRESTIGE INCOME

            prestige_wallet_balance:
                rankData.wallet_balance,

            total_prestige_reward:
                rankData.total_prestige_reward,

            remaining_income_cap:
                rankData.remaining_income_cap,

            // RANK ACHIEVEMENTS

            maximum_rank_achieved:
                rankData.maximum_rank_achieved,

            total_ranks:
                rankData.total_ranks,

            total_achievements:
                rankData.total_achievements,

            rank_collection:
                rankData.rank_collection,

            achievement_history:
                rankData.achievement_history,

            // SYSTEM SETTINGS

            network_depth:
                rankData.network_depth,

            matching_rule:
                rankData.matching_rule,

            minimum_business_legs:
                rankData.minimum_business_legs,

            currency: "USDT",

            is_simulation: true

        });

    } catch (error) {

        console.error(
            "ULTRON Rank Dashboard Error:",
            error.message
        );

        return res.status(500).json({

            success: false,

            message: "Unable to load rank dashboard"

        });

    }

}

// ==========================================
// CONTROLLER EXPORTS
// ==========================================

module.exports = {
    getMemberNetwork,
    getMemberRankDashboard
};