/* eslint-disable no-underscore-dangle */
const CookingModel = require('./cooking.model');
const UserModel = require('../user/user.model');

function normalizeDate(dateInput) {
    if (typeof dateInput !== 'string') {
        throw new Error('Date is required in YYYY-MM-DD format');
    }
    const trimmed = dateInput.trim();
    const match = trimmed.match(/^(\d{4}-\d{2}-\d{2})/);
    if (!match) {
        throw new Error('Invalid date format. Expected YYYY-MM-DD');
    }
    return match[1];
}

function validateCookIds(ids, validUserMap, label) {
    if (ids === undefined) return [];
    if (!Array.isArray(ids)) {
        throw new Error(`${label} must be an array of user IDs`);
    }
    const uniqueIds = [...new Set(ids.map(id => String(id).trim()).filter(Boolean))];
    uniqueIds.forEach((id) => {
        if (!validUserMap.has(id)) {
            throw new Error(`Invalid mess member selected for ${label}`);
        }
    });
    return uniqueIds;
}

function formatSchedule(doc, userMap) {
    const raw = doc.toObject ? doc.toObject() : doc;
    const mapUser = (id) => {
        const key = id.toString();
        const found = userMap.get(key);
        return found || { _id: key, username: 'Member' };
    };

    return {
        ...raw,
        morningCooks: (raw.morningCooks || []).map(mapUser),
        afternoonCooks: (raw.afternoonCooks || []).map(mapUser),
    };
}

class CookingLib {
    static async getMessUserMap(messId) {
        const users = await UserModel.find({ messId }, '_id username email role');
        const userMap = new Map();
        users.forEach((u) => {
            userMap.set(u._id.toString(), {
                _id: u._id.toString(),
                username: u.username,
            });
        });
        return userMap;
    }

    static async upsertSchedule({
        messId,
        date,
        morningCooks = [],
        afternoonCooks = [],
        note = '',
        updatedBy,
    }) {
        const normalizedDate = normalizeDate(date);
        const userMap = await CookingLib.getMessUserMap(messId);
        const validMorning = validateCookIds(morningCooks, userMap, 'morningCooks');
        const validAfternoon = validateCookIds(afternoonCooks, userMap, 'afternoonCooks');

        const saved = await CookingModel.findOneAndUpdate(
            { messId, date: normalizedDate },
            {
                $set: {
                    morningCooks: validMorning,
                    afternoonCooks: validAfternoon,
                    note: typeof note === 'string' ? note.trim() : '',
                    updatedBy,
                },
            },
            {
                new: true,
                upsert: true,
                setDefaultsOnInsert: true,
            },
        );

        return formatSchedule(saved, userMap);
    }

    static async getSchedules(messId, month) {
        const query = { messId };
        if (month) {
            if (!/^\d{4}-\d{2}$/.test(String(month).trim())) {
                throw new Error('Invalid month format. Expected YYYY-MM');
            }
            query.date = { $regex: `^${String(month).trim()}-` };
        }

        const [schedules, userMap] = await Promise.all([
            CookingModel.find(query).sort({ date: 1 }),
            CookingLib.getMessUserMap(messId),
        ]);

        return schedules.map(s => formatSchedule(s, userMap));
    }

    static async updateSchedule(messId, scheduleId, {
        date,
        morningCooks,
        afternoonCooks,
        note,
        updatedBy,
    }) {
        const existing = await CookingModel.findOne({ _id: scheduleId, messId });
        if (!existing) return null;

        const userMap = await CookingLib.getMessUserMap(messId);
        const updateFields = { updatedBy };

        if (date !== undefined) {
            updateFields.date = normalizeDate(date);
        }
        if (morningCooks !== undefined) {
            updateFields.morningCooks = validateCookIds(morningCooks, userMap, 'morningCooks');
        }
        if (afternoonCooks !== undefined) {
            updateFields.afternoonCooks = validateCookIds(afternoonCooks, userMap, 'afternoonCooks');
        }
        if (note !== undefined) {
            updateFields.note = typeof note === 'string' ? note.trim() : '';
        }

        const updated = await CookingModel.findOneAndUpdate(
            { _id: scheduleId, messId },
            { $set: updateFields },
            { new: true },
        );

        return formatSchedule(updated, userMap);
    }

    static async deleteSchedule(messId, scheduleId) {
        return CookingModel.findOneAndDelete({ _id: scheduleId, messId });
    }
}

module.exports = CookingLib;
