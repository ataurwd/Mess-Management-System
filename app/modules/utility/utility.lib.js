const UtilityModel = require('./utility.model');
const UtilityPaymentModel = require('./utilityPayment.model');
const UserModel = require('../user/user.model');

class UtilityLib {
    static async addUtility(payload) {
        return await UtilityModel.create(payload);
    }

    static async getUtilities(messId) {
        return await UtilityModel.find({ messId }).sort({ date: -1 }).lean();
    }

    static async deleteUtility(utilityId) {
        return await UtilityModel.findByIdAndDelete(utilityId);
    }

    static async updateUtility(utilityId, payload) {
        return await UtilityModel.findByIdAndUpdate(utilityId, payload, { new: true });
    }

    static async addUtilityPayment(payload) {
        return await UtilityPaymentModel.create(payload);
    }

    static async getUtilityPayments(messId) {
        const [payments, users] = await Promise.all([
            UtilityPaymentModel.find({ messId }).sort({ date: -1 }).lean(),
            UserModel.find({ messId }, '_id username').lean(),
        ]);
        const userMap = new Map();
        users.forEach(u => userMap.set(u._id.toString(), u.username));

        return payments.map(p => ({
            ...p,
            username: userMap.get(p.userId.toString()) || 'Member'
        }));
    }

    static async deleteUtilityPayment(paymentId) {
        return await UtilityPaymentModel.findByIdAndDelete(paymentId);
    }
}

module.exports = UtilityLib;
