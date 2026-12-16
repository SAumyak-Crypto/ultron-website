require("dotenv").config();

const { createClient } = require("@supabase/supabase-js");

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseAnonKey = process.env.SUPABASE_ANON_KEY;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseAnonKey || !supabaseServiceKey) {
    throw new Error("Missing Supabase configuration");
}

const options = {
    auth: {
        autoRefreshToken: false,
        persistSession: false,
        detectSessionInUrl: false
    }
};


// ========================================
// PUBLIC SUPABASE CLIENT
// ========================================

const supabase = createClient(
    supabaseUrl,
    supabaseAnonKey,
    options
);


// ========================================
// SERVER ADMIN CLIENT
// ========================================

const supabaseAdmin = createClient(
    supabaseUrl,
    supabaseServiceKey,
    options
);


// ========================================
// AUTHENTICATED USER CLIENT
// ========================================

function createAuthenticatedClient(accessToken) {

    if (
        typeof accessToken !== "string" ||
        !accessToken.trim()
    ) {
        throw new Error("Access token required");
    }

    return createClient(
        supabaseUrl,
        supabaseAnonKey,
        {
            auth: {
                autoRefreshToken: false,
                persistSession: false,
                detectSessionInUrl: false
            },

            global: {
                headers: {
                    Authorization:
                        `Bearer ${accessToken.trim()}`
                }
            }
        }
    );

}


// ========================================
// EXPORT CLIENTS
// ========================================

module.exports = {
    supabase,
    supabaseAdmin,
    createAuthenticatedClient
};