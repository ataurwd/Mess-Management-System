const BazaarModel = require('./bazaar.model');
const UserModel = require('../user/user.model');

class BazaarLib {
    static async addDuty(payload) {
        return await BazaarModel.create(payload);
    }

    static async getDuties(messId) {
        const [duties, users] = await Promise.all([
            BazaarModel.find({ messId }).sort({ date: 1 }).lean(),
            UserModel.find({ messId }, '_id username').lean(),
        ]);
        const userMap = new Map();
        users.forEach(u => userMap.set(u._id.toString(), u.username));

        return duties.map(d => ({
            ...d,
            username: userMap.get(d.userId.toString()) || 'Member'
        }));
    }

    static async updateDutyStatus(dutyId, isCompleted) {
        return await BazaarModel.findByIdAndUpdate(dutyId, { $set: { isCompleted } }, { new: true });
    }

    static async deleteDuty(dutyId) {
        return await BazaarModel.findByIdAndDelete(dutyId);
    }
}

module.exports = BazaarLib;
