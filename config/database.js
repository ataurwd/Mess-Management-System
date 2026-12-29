const mongoose = require('mongoose');
const dns = require('dns');

// Only override DNS locally where ISP DNS sometimes fails SRV lookups;
// on Vercel/Render cloud runtimes, use the platform's internal DNS resolver.
if (!process.env.RENDER && !process.env.VERCEL) {
    try {
        dns.setServers(['8.8.8.8', '8.8.4.4', '1.1.1.1']);
    } catch (e) {
        console.log('DNS setServers notice:', e.message);
    }
}

const cached = global.__mongooseCache || (global.__mongooseCache = { conn: null, promise: null });

async function connectDB() {
    if (cached.conn && mongoose.connection.readyState === 1) {
        return cached.conn;
    }

    if (!process.env.DB_URL) {
        throw new Error('DB_URL environment variable is not set');
    }

    if (!cached.promise) {
        const isServerless = Boolean(process.env.VERCEL);
        cached.promise = mongoose.connect(
            process.env.DB_URL,
            {
                useNewUrlParser: true,
                useUnifiedTopology: true,
                useCreateIndex: true,
                useFindAndModify: false,
                poolSize: isServerless ? 10 : 15,
                minSize: isServerless ? 1 : 3,
                keepAlive: true,
                keepAliveInitialDelay: 300000,
                noDelay: true,
                serverSelectionTimeoutMS: 5000,
                connectTimeoutMS: 10000,
                socketTimeoutMS: 45000,
            },
        ).then((mongooseInstance) => {
            console.log('mongoose connected');
            return mongooseInstance;
        }).catch((err) => {
            cached.promise = null;
            console.error('MongoDB connection error:', err);
            throw err;
        });
    }

    cached.conn = await cached.promise;
    return cached.conn;
}

module.exports = connectDB;
