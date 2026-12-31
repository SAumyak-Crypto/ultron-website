require("dotenv").config();

const { supabase, supabaseAdmin } = require("./config/supabase");

const express = require("express");
const path = require("path");
const helmet = require("helmet");
const cookieParser = require("cookie-parser");
const rateLimit = require("express-rate-limit");
const authRoutes = require("./routes/authRoutes");

const {
    changePassword
} = require("./controllers/changePasswordController");

const {
    requireMember
} = require("./middleware/authMiddleware");

const {
    resetPassword
} = require("./controllers/resetPasswordController");

const {
    verifyEmailHook,
    sendEmailHook
} = require("./controllers/sendEmailHookController");
const walletRoutes = require("./routes/walletRoutes");
const depositRoutes = require("./routes/depositRoutes");
const adminDepositRoutes = require("./routes/adminDepositRoutes");
const networkRoutes = require("./routes/networkRoutes");
const adminNetworkRoutes = require("./routes/adminNetworkRoutes");

// NEW: Withdrawal Routes
const withdrawalRoutes = require("./routes/withdrawalRoutes");

const app = express();

const PORT = process.env.PORT || 4000;
const HOST = "127.0.0.1";

// Security configuration
app.disable("x-powered-by");

app.set("trust proxy", "loopback");

app.use(
    helmet({
        contentSecurityPolicy: {
            useDefaults: true,
            reportOnly: false,
            directives: {
                defaultSrc: ["'self'"],
                scriptSrc: ["'self'"],
                scriptSrcAttr: ["'none'"],
                styleSrc: [
               "'self'",
               "'unsafe-inline'",
               "https://fonts.googleapis.com"
             ],
                imgSrc: ["'self'", "data:", "blob:"],
                connectSrc: ["'self'"],
                fontSrc: [
                "'self'",
                "data:",
                "https://fonts.gstatic.com"
             ],
                objectSrc: ["'none'"],
                frameAncestors: ["'none'"],
                upgradeInsecureRequests:
                    process.env.NODE_ENV === "production"
                        ? []
                        : null
            }
        }
    })
);

// Request parsers
app.use(express.json({
    limit: "100kb",

    verify: (req, res, buf) => {

        if (
            req.method === "POST" &&
            req.path === "/api/auth/send-email-hook"
        ) {
            req.rawBody = Buffer.from(buf);
        }

    }
}));

app.use(cookieParser());

// API rate limiting
const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 200,
    standardHeaders: "draft-8",
    legacyHeaders: false
});

// API Routes
app.use("/api", apiLimiter);

const changePasswordLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 5,
    standardHeaders: "draft-8",
    legacyHeaders: false
});

app.post(
    "/api/auth/change-password",
    changePasswordLimiter,
    requireMember,
    changePassword
);

const resetPasswordLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 5,
    standardHeaders: "draft-8",
    legacyHeaders: false
});

app.post(
    "/api/auth/reset-password",
    resetPasswordLimiter,
    resetPassword
);

// SUPABASE SECURE EMAIL HOOK

app.post(
    "/api/auth/send-email-hook",
    verifyEmailHook,
    sendEmailHook
);

app.use("/api/auth", authRoutes);
app.use("/api/wallet", walletRoutes);
app.use("/api/deposit", depositRoutes);
app.use("/api/admin/deposits", adminDepositRoutes);
app.use("/api/network", networkRoutes);
app.use("/api/admin/network", adminNetworkRoutes);

// NEW: Withdrawal API
app.use("/api", withdrawalRoutes);

// Health check
app.get("/api/health", async (req, res) => {
    try {
        const { error } = await supabaseAdmin.auth.admin.listUsers({
            page: 1,
            perPage: 1
        });

        if (error) {
            throw error;
        }

        res.json({
            success: true,
            project: "ULTRON",
            version: "8.0.0",
            status: "Backend Running",
            database: "Supabase Connected",
            timestamp: new Date().toISOString()
        });

    } catch (error) {
        console.error("Supabase health check failed");

        res.status(503).json({
            success: false,
            project: "ULTRON",
            status: "Database Connection Failed"
        });
    }
});

// Serve frontend files only
app.use(express.static(path.join(__dirname, "public")));

// Not found handler
app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: "Resource not found"
    });
});

// Error handler
app.use((err, req, res, next) => {
    console.error(err);

    res.status(500).json({
        success: false,
        message: "Internal server error"
    });
});

// Start server
app.listen(PORT, HOST, () => {
    console.log("================================");
    console.log(" ULTRON V8 BACKEND");
    console.log(" POWER BEYOND LIMITS");
    console.log("================================");
    console.log(`Server: http://${HOST}:${PORT}`);
    console.log(`Environment: ${process.env.NODE_ENV || "development"}`);
    console.log("Database: Check /api/health");
    console.log("ULTRON Backend Ready");
    console.log("================================");
});