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

const supabase = createClient(
    supabaseUrl,
    supabaseAnonKey,
    options
);

const supabaseAdmin = createClient(
    supabaseUrl,
    supabaseServiceKey,
    options
);

module.exports = {
    supabase,
    supabaseAdmin
};