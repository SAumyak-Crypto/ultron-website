const { z } = require("zod");
const { createClient } = require("@supabase/supabase-js");
const { supabaseAdmin } = require("../config/supabase");

function createAuthClient() {
    return createClient(
        process.env.SUPABASE_URL,
        process.env.SUPABASE_ANON_KEY,
        {
            auth: {
                autoRefreshToken: false,
                persistSession: false,
                detectSessionInUrl: false
            }
        }
    );
}

const registrationSchema = z.object({

    referral_id: z.string()
        .trim()
        .regex(/^UL[0-9]{6}$/, "Invalid Referral ID"),

    full_name: z.string()
        .trim()
        .min(3)
        .max(100),

    mobile: z.string()
    .trim()
    .regex(/^\+?[0-9]{10,15}$/, "Invalid mobile number")
    .transform(value => value.replace(/^\+/, "")),

    email: z.string()
        .trim()
        .email()
        .max(254)
        .toLowerCase(),

    country: z.string()
        .trim()
        .min(2)
        .max(100),

    password: z.string()
        .min(8)
        .max(72),

    confirm_password: z.string()
        .min(8)
        .max(72)

}).strict().refine(
    (data) => data.password === data.confirm_password,
    {
        message: "Passwords do not match",
        path: ["confirm_password"]
    }
);
const loginSchema = z.object({

    member_id: z.string()
        .trim()
        .toUpperCase()
        .regex(/^UL[0-9]{6}$/, "Invalid Member ID"),

    password: z.string()
        .min(8)
        .max(72)

}).strict();

async function findMemberById(memberId) {
    const { data, error } = await supabaseAdmin
        .from("profile")
        .select("id, member_id, email, full_name, status")
        .eq("member_id", memberId)
        .maybeSingle();

    if (error) {
        throw new Error("Member lookup failed");
    }

    return data;
}

async function verifyMemberPassword(member, password) {

    if (!member || member.status !== "ACTIVE") {
        return null;
    }

    const authClient = createAuthClient();

    const { data, error } =
        await authClient.auth.signInWithPassword({
            email: member.email,
            password: password
        });

    if (error || !data.user || !data.session) {
        return null;
    }

    if (data.user.id !== member.id) {
        return null;
    }

    return data.session;
}

async function loginMember(req, res) {
    try {
        const result = loginSchema.safeParse(req.body);

        if (!result.success) {
            return res.status(400).json({
                success: false,
                message: "Invalid login details"
            });
        }

        const { member_id, password } = result.data;

        const member = await findMemberById(member_id);

        const session = await verifyMemberPassword(
            member,
            password
        );

        if (!session) {
            return res.status(401).json({
                success: false,
                message: "Invalid Member ID or Password"
            });
        }

        res.set("Cache-Control", "no-store");

        return res.status(200).json({
            success: true,
            message: "Login successful",
            access_token: session.access_token,
            expires_at: session.expires_at,
            member: {
                member_id: member.member_id,
                full_name: member.full_name,
                status: member.status
            }
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Login service unavailable"
        });
    }
}

function validateRegistration(input) {
    const result = registrationSchema.safeParse(input);

    if (!result.success) {
        return {
            success: false,
            message: "Invalid registration details"
        };
    }

    return {
        success: true,
        data: result.data
    };
}

async function checkDuplicateMember(email, mobile) {
    const { data: emailMember, error: emailError } =
        await supabaseAdmin
            .from("profile")
            .select("id")
            .eq("email", email)
            .maybeSingle();

    if (emailError) {
        throw new Error("Email verification failed");
    }

    const { data: mobileMember, error: mobileError } =
        await supabaseAdmin
            .from("profile")
            .select("id")
            .eq("mobile", mobile)
            .maybeSingle();

    if (mobileError) {
        throw new Error("Mobile verification failed");
    }

    return {
        emailExists: !!emailMember,
        mobileExists: !!mobileMember
    };
}

async function checkRegistration(req, res) {
    try {
        const result = validateRegistration(req.body);

        if (!result.success) {
            return res.status(400).json({
                success: false,
                message: "Invalid registration details"
            });
        }

        const referral = await findMemberById(
            result.data.referral_id
        );

        if (!referral || referral.status !== "ACTIVE") {
            return res.status(400).json({
                success: false,
                message: "Invalid or inactive Referral ID"
            });
        }

        const duplicate = await checkDuplicateMember(
            result.data.email,
            result.data.mobile
        );

        if (duplicate.emailExists || duplicate.mobileExists) {
            return res.status(400).json({
                success: false,
                message: "Registration details unavailable"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Registration details validated"
        });

    } catch (error) {
        return res.status(503).json({
            success: false,
            message: "Registration validation unavailable"
        });
    }
}

async function getMemberProfile(req, res) {

    res.set("Cache-Control", "no-store");

    return res.status(200).json({
        success: true,
        member: {
            member_id: req.member.member_id,
            full_name: req.member.full_name,
            email: req.member.email,
            mobile: req.member.mobile,
            country: req.member.country,
            status: req.member.status,
            created_at: req.member.created_at
        }
    });
}

async function logoutMember(req, res) {
    try {
        const { error } = await supabaseAdmin
            .from("revoked_sessions")
            .insert({
                session_id: req.sessionId,
                user_id: req.user.id
            });

        if (error && error.code !== "23505") {
            return res.status(503).json({
                success: false,
                message: "Logout service unavailable"
            });
        }

        res.set("Cache-Control", "no-store");

        return res.status(200).json({
            success: true,
            message: "Logout successful"
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Logout failed"
        });
    }
}

const standaloneRegistrationSchema = z.object({

    full_name: z.string()
        .trim()
        .min(3)
        .max(100),

    mobile: z.string()
        .trim()
        .regex(/^\+?[0-9]{10,15}$/)
        .transform(value => value.replace(/^\+/, "")),

    email: z.string()
        .trim()
        .email()
        .max(254)
        .toLowerCase(),

    country: z.string()
        .trim()
        .min(2)
        .max(100),

    password: z.string()
        .min(8)
        .max(72),

    confirm_password: z.string()
        .min(8)
        .max(72)

}).strict().refine(
    data => data.password === data.confirm_password,
    {
        message: "Passwords do not match",
        path: ["confirm_password"]
    }
);

async function registerMember(req, res) {

    res.set("Cache-Control", "no-store");

    const isProduction =
    process.env.NODE_ENV === "production";

const isLocalRequest =
    ["127.0.0.1", "::1", "::ffff:127.0.0.1"]
        .includes(req.ip);

const registrationEnabled = isProduction
    ? process.env.ENABLE_PUBLIC_SIMULATION_REGISTRATION === "true"
    : process.env.ENABLE_TEST_REGISTRATION === "true" &&
      isLocalRequest;

if (!registrationEnabled) {
    return res.status(403).json({
        success: false,
        message: "Registration is currently unavailable"
    });
}

    const result =
        registrationSchema.safeParse(req.body);

    if (!result.success) {
        return res.status(400).json({
            success: false,
            message: "Invalid registration details"
        });
    }

   const {
    referral_id,
    full_name,
    mobile,
    email,
    country,
    password
      } = result.data;

    let authUserId = null;

try {

    const referrer = await findMemberById(referral_id);

    if (!referrer || referrer.status !== "ACTIVE") {
        return res.status(400).json({
            success: false,
            message: "Invalid or inactive Referral ID"
        });
    }

    const duplicateMember = await checkDuplicateMember(
    email,
    mobile
);

       if (
          duplicateMember.emailExists ||
        duplicateMember.mobileExists
      ) {
      return res.status(400).json({
        success: false,
        message: "Registration details already in use"
      });
   }

    const { data: memberId, error: idError } =
            await supabaseAdmin.rpc("generate_member_id");

        if (idError || !memberId) {
            throw new Error("Member ID generation failed");
        }

        const { data: authData, error: authError } =
            await supabaseAdmin.auth.admin.createUser({
                email,
                password,
                email_confirm: true
            });

        if (authError || !authData?.user) {
            return res.status(400).json({
                success: false,
                message: "Unable to create test account"
            });
        }

        authUserId = authData.user.id;

        const { error: profileError } =
            await supabaseAdmin
                .from("profile")
                .insert({
                    id: authUserId,
                    member_id: memberId,
                    full_name,
                    mobile,
                    email,
                    country,
                    referral_id: referral_id,
                    status: "ACTIVE"
                });

        if (profileError) {
            throw new Error("Profile creation failed");
        }

        return res.status(201).json({
            success: true,
            message: "Registration successful",
            member: {
                member_id: memberId,
                full_name,
                status: "ACTIVE"
            }
        });

    } catch (error) {

        if (authUserId) {
            try {
                const { error: cleanupError } =
                    await supabaseAdmin.auth.admin
                        .deleteUser(authUserId);

                if (cleanupError) {
                    console.error("Test account cleanup required");
                }
            } catch {
                console.error("Test account cleanup required");
            }
        }

        return res.status(503).json({
            success: false,
            message: "Registration service unavailable"
        });
    }
}

const adminLoginSchema = z.object({

    admin_id: z.string()
        .trim()
        .toUpperCase()
        .regex(/^ULADMIN[0-9]{3}$/),

    password: z.string()
        .min(8)
        .max(72)

}).strict();


async function findAdminById(adminId) {

    const { data, error } = await supabaseAdmin
        .from("admin_users")
        .select("id, admin_id, full_name, email, role, status")
        .eq("admin_id", adminId)
        .maybeSingle();

    if (error) {
        throw new Error("Admin lookup failed");
    }

    return data;
}

async function loginAdmin(req, res) {

    res.set("Cache-Control", "no-store");

    try {

        const result = adminLoginSchema.safeParse(req.body);

        if (!result.success) {
            return res.status(400).json({
                success: false,
                message: "Invalid login details"
            });
        }

        const { admin_id, password } = result.data;

        const admin = await findAdminById(admin_id);

        if (!admin || admin.status !== "ACTIVE") {
            return res.status(401).json({
                success: false,
                message: "Invalid Admin ID or Password"
            });
        }

        const authClient = createAuthClient();

        const { data, error } =
            await authClient.auth.signInWithPassword({
                email: admin.email,
                password
            });

        if (
            error ||
            !data.user ||
            !data.session ||
            data.user.id !== admin.id
        ) {
            return res.status(401).json({
                success: false,
                message: "Invalid Admin ID or Password"
            });
        }

        await recordAdminActivity(
    admin.id,
    "ADMIN_LOGIN",
    {
        admin_id: admin.admin_id,
        role: admin.role
    }
);

return res.status(200).json({
    success: true,
    message: "Admin login successful",
            access_token: data.session.access_token,
            expires_at: data.session.expires_at,
            admin: {
                admin_id: admin.admin_id,
                full_name: admin.full_name,
                role: admin.role,
                status: admin.status
            }
        });

    } catch (error) {

        return res.status(503).json({
            success: false,
            message: "Admin login service unavailable"
        });

    }
}

async function recordAdminActivity(adminUserId, action, details = {}) {

    try {

        const { error } = await supabaseAdmin
            .from("admin_audit_logs")
            .insert({
                admin_user_id: adminUserId,
                action: action,
                details: details
            });

        if (error) {

            console.error("Admin audit log failed");

            return false;

        }

        return true;

    } catch (error) {

        console.error("Admin audit service unavailable");

        return false;

    }

}

// PASSWORD RESET REQUEST

const passwordResetSchema = z.object({

    member_id: z.string()
        .trim()
        .toUpperCase()
        .regex(/^UL[0-9]{6}$/),

    email: z.string()
        .trim()
        .email()
        .max(254)
        .toLowerCase()

}).strict();

async function requestPasswordReset(req, res) {

    const parsed = passwordResetSchema.safeParse(req.body);

    if (!parsed.success) {
        return res.status(400).json({
            success: false,
            message: "Invalid Member ID or Email"
        });
    }

    const response = {
        success: true,
        message: "If your account is eligible, a password reset link will be sent to your registered email."
    };

    try {

        const { member_id, email } = parsed.data;

        const member = await findMemberById(member_id);

        if (
            member &&
            member.status === "ACTIVE" &&
            member.email.toLowerCase() === email
        ) {

            const { data, error } =
                await supabaseAdmin.auth.admin.getUserById(
                    member.id
                );

            if (
                !error &&
                data.user &&
                data.user.email?.toLowerCase() === email &&
                data.user.app_metadata?.recovery_email_verified === true &&
                data.user.app_metadata?.recovery_verified_address === email
            ) {

                const authClient = createAuthClient();

                const { error: resetError } =
                    await authClient.auth.resetPasswordForEmail(
                        email,
                        {
                            redirectTo:
                                "https://ultrons.in/reset-password.html"
                        }
                    );

                if (resetError) {
                    console.error("Password reset delivery failed");
                }

            }

        }

    } catch (error) {
        console.error("Password reset request failed");
    }

    return res.status(200).json(response);

}

module.exports = {
    getMemberProfile,
    registrationSchema,
    loginSchema,
    createAuthClient,
    findMemberById,
    verifyMemberPassword,
    loginMember,
    loginAdmin,
    recordAdminActivity,
    logoutMember,
    registerMember,
    validateRegistration,
    checkRegistration,
    checkDuplicateMember,
    requestPasswordReset,
};