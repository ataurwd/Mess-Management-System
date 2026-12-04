const express = require('express');

const app = express();
require('dotenv').config();
const path = require('path');
const cors = require('cors');
const compression = require('compression');
const { messResponseCache } = require('./helper/cache');
const server = require('http').createServer(app);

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
require('./config/database')();

const corsOptions = {
    origin: true,
    methods: 'GET,HEAD,PUT,POST,DELETE,PATCH',
    credentials: true,
    exposedHeaders: ['x-auth-token'],
};

app.use(compression());
app.use(cors(corsOptions));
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

// Fast health check (no auth or DB hit) for Render health probes / keep-warm
app.get('/api/health', (req, res) => {
    res.status(200).json({ ok: true, uptime: Math.round(process.uptime()) });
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

// Production static serving for Frontend SPA
const frontendBuildPath = path.join(__dirname, 'frontend', 'dist');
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

server.listen(port, () => {
    console.log(`Server is running on port ${port}`);
});
