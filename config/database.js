const mongoose = require('mongoose');
const dns = require('dns');
const url = require('url');
const qs = require('querystring');

// Node 26+ breaks legacy url.parse() (DEP0169) used by mongodb@3.x uri_parser.
// If url.parse() throws on a MongoDB URI, fall back cleanly without breaking multi-host URIs.
function parseMongoUrlFallback(str, parseQueryString) {
    const match = str.match(/^(mongodb(?:\+srv)?:)\/\/([^/?#]*)([^#]*)(#.*)?$/);
    if (!match) {
        throw new URIError('URI malformed');
    }
    const [, protocol, authority, pathAndQuery, hash] = match;
    const atIdx = authority.lastIndexOf('@');
    const rawAuth = atIdx !== -1 ? authority.slice(0, atIdx) : null;
    const host = atIdx !== -1 ? authority.slice(atIdx + 1) : authority;
    const auth = rawAuth !== null ? decodeURIComponent(rawAuth) : null;

    const qIdx = pathAndQuery.indexOf('?');
    const pathname = (qIdx !== -1 ? pathAndQuery.slice(0, qIdx) : pathAndQuery) || null;
    const search = qIdx !== -1 ? pathAndQuery.slice(qIdx) : null;
    const rawQuery = search ? search.slice(1) : '';

    let hostname = host;
    let port = null;
    if (!host.includes(',')) {
        const colonIdx = host.lastIndexOf(':');
        if (colonIdx !== -1 && !host.includes(']')) {
            hostname = host.slice(0, colonIdx);
            port = host.slice(colonIdx + 1) || null;
        }
    }

    return {
        protocol,
        slashes: true,
        auth,
        host,
        port,
        hostname,
        hash: hash || null,
        search,
        query: parseQueryString ? qs.parse(rawQuery) : (rawQuery || null),
        pathname,
        path: pathAndQuery || null,
        href: str,
    };
}

(function ensureLegacyUrlParseForMongo() {
    const origParse = url.parse;
    url.parse = function patchedUrlParse(str, parseQueryString, slashesDenoteHost) {
        if (typeof str === 'string' && (str.startsWith('mongodb://') || str.startsWith('mongodb+srv://'))) {
            try {
                return origParse.call(url, str, parseQueryString, slashesDenoteHost);
            } catch (e) {
                return parseMongoUrlFallback(str, parseQueryString);
            }
        }
        return origParse.call(url, str, parseQueryString, slashesDenoteHost);
    };
}());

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
            console.error('MongoDB connection error:', err.message);
            throw err;
        });
    }

    cached.conn = await cached.promise;
    return cached.conn;
}

module.exports = connectDB;
