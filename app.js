const express = require('express');

const app = express();
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const cors = require('cors');
const compression = require('compression');
const connectDB = require('./config/database');
const { messResponseCache } = require('./helper/cache');

const port = process.env.PORT || 3000;

const AppModule = require('./app/modules/index');

const indexRoute = require('./routes/index');

const {
    AuthModule, CategoryModule, BalanceModule, ExpenseModule, MealModule, MessModule, UserModule, HouseRentModule, UtilityModule, BazaarModule, NoticeModule, CookingModule,
} = AppModule;
const { UserRoute } = UserModule;
const { CategoryRoute } = CategoryModule;
const { BalanceRoute } = BalanceModule;
const { ExpenseRoute } = ExpenseModule;
const { MealRoute } = MealModule;
const { MessRoute } = MessModule;
const { HouseRentRoute } = HouseRentModule;
const { UtilityRoute } = UtilityModule;
const { BazaarRoute } = BazaarModule;
const { NoticeRoute } = NoticeModule;
const { CookingRoute } = CookingModule;

const { AuthController, AuthRoute } = AuthModule;
const authController = new AuthController();

// Kick off initial DB connection without blocking module export on serverless cold starts
if (!process.env.VERCEL && process.env.DB_URL) {
    connectDB().catch(() => {});
}

const corsOptions = {
    origin: true,
    methods: 'GET,HEAD,PUT,POST,DELETE,PATCH,OPTIONS',
    allowedHeaders: ['Content-Type', 'Authorization', 'x-auth-token'],
    credentials: true,
    exposedHeaders: ['x-auth-token'],
};

app.use(compression());
app.use(cors(corsOptions));
app.options('*', cors(corsOptions));
app.use(express.json());
app.use(express.urlencoded({
    extended: true,
}));

// Lightweight response-time header for API observability
app.use('/api', (req, res, next) => {
    const start = process.hrtime.bigint();
    const origSend = res.send.bind(res);
    res.send = (body) => {
        if (!res.headersSent) {
            const ms = Number(process.hrtime.bigint() - start) / 1e6;
            res.setHeader('X-Response-Time', `${ms.toFixed(1)}ms`);
        }
        return origSend(body);
    };
    next();
});

// Fast health check (no auth or DB hit) for uptime checks / keep-warm
app.get('/api/health', (req, res) => {
    res.status(200).json({ ok: true, uptime: Math.round(process.uptime()), node: process.version });
});

// Ensure MongoDB connection is ready before handling API routes (critical for Vercel serverless)
app.use('/api', async (req, res, next) => {
    if (req.method === 'OPTIONS' || req.path === '/health') {
        return next();
    }
    try {
        await connectDB();
        return next();
    } catch (err) {
        return res.status(500).json({
            success: false,
            message: 'Database connection failed',
            error: err.message,
            diag: err.uriDiag || null,
        });
    }
});

// Root Routing
app.use(express.static(path.join(__dirname, 'public')));

app.use('/api/auth', AuthRoute);
app.all('/api/v1/*', authController.isAuthenticate);
app.use('/api/v1/*', messResponseCache);

app.use('/api/v1/user', UserRoute);
app.use('/api/v1/category', CategoryRoute);
app.use('/api/v1/balance', BalanceRoute);
app.use('/api/v1/expense', ExpenseRoute);
app.use('/api/v1/meal', MealRoute);
app.use('/api/v1/mess', MessRoute);
app.use('/api/v1/house-rent', HouseRentRoute);
app.use('/api/v1/utility', UtilityRoute);
app.use('/api/v1/bazaar-schedule', BazaarRoute);
app.use('/api/v1/notice', NoticeRoute);
app.use('/api/v1/cooking-schedule', CookingRoute);

// Production static serving for Frontend SPA (when built into frontend/dist)
const frontendBuildPath = path.join(__dirname, 'frontend', 'dist');
if (fs.existsSync(frontendBuildPath)) {
    app.use(express.static(frontendBuildPath, {
        maxAge: '7d',
        setHeaders: (res, filePath) => {
            if (filePath.endsWith('index.html')) {
                res.setHeader('Cache-Control', 'no-cache');
            }
        },
    }));

    app.get('*', (req, res) => {
        res.sendFile(path.join(frontendBuildPath, 'index.html'));
    });
} else {
    app.use('/', indexRoute);
}

if (require.main === module && !process.env.VERCEL) {
    app.listen(port, () => {
        console.log(`Server is running on port ${port}`);
    });
}

module.exports = app;
