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

function sanitizeMongoUri(rawUri) {
    let uri = String(rawUri || '').trim();
    if (uri.startsWith('DB_URL=')) {
        uri = uri.slice('DB_URL='.length).trim();
    }
    if (
        (uri.startsWith('"') && uri.endsWith('"'))
        || (uri.startsWith("'") && uri.endsWith("'"))
    ) {
        uri = uri.slice(1, -1).trim();
    }
    // Encode stray '%' characters (not followed by 2 hex digits) so Node url.parse does not throw URI malformed
    return uri.replace(/%(?![0-9A-Fa-f]{2})/g, '%25');
}

function getSafeUriDiagnostics(rawUri, sanitizedUri) {
    const raw = String(rawUri || '');
    const clean = String(sanitizedUri || '');
    return {
        node: process.version,
        rawLen: raw.length,
        cleanLen: clean.length,
        startsWithMongo: clean.startsWith('mongodb://') || clean.startsWith('mongodb+srv://'),
        hasQuotes: /["']/.test(raw),
        hasWhitespace: /\s/.test(raw),
        hasPercent: /%/.test(raw),
        atCount: (clean.match(/@/g) || []).length,
    };
}

async function connectDB() {
    if (cached.conn && mongoose.connection.readyState === 1) {
        return cached.conn;
    }

    if (!process.env.DB_URL) {
        throw new Error('DB_URL environment variable is not set');
    }

    const mongoUri = sanitizeMongoUri(process.env.DB_URL);

    if (!cached.promise) {
        const isServerless = Boolean(process.env.VERCEL);
        cached.promise = mongoose.connect(
            mongoUri,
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
            err.uriDiag = getSafeUriDiagnostics(process.env.DB_URL, mongoUri);
            console.error('MongoDB connection error:', err.message, err.uriDiag);
            throw err;
        });
    }

    cached.conn = await cached.promise;
    return cached.conn;
}

module.exports = connectDB;
