const mongoose = require('mongoose');
const dns = require('dns');

// Only override DNS locally where ISP DNS sometimes fails SRV lookups;
// on Render/cloud containers, use the platform's fast internal DNS resolver.
if (!process.env.RENDER) {
    try {
        dns.setServers(['8.8.8.8', '8.8.4.4', '1.1.1.1']);
    } catch (e) {
        console.log('DNS setServers notice:', e.message);
    }
}

module.exports = function () {
    return mongoose.connect(
        process.env.DB_URL,
        {
            useNewUrlParser: true,
            useUnifiedTopology: true,
            useCreateIndex: true,
            useFindAndModify: false,
            poolSize: 15,
            minSize: 3,
            keepAlive: true,
            keepAliveInitialDelay: 300000,
            noDelay: true,
            serverSelectionTimeoutMS: 5000,
            connectTimeoutMS: 10000,
            socketTimeoutMS: 45000,
        },
        (error) => {
            if (error) {
                console.error('error.stack:-------', error);
            } else {
                console.log('mongoose connected');
            }
        },
    );
};
