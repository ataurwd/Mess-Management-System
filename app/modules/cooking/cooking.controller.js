const response = require('../../../helper/response');
const CookingLib = require('./cooking.lib');

function isClientValidationError(err) {
    const msg = err && err.message ? err.message : '';
    return msg.includes('Invalid') || msg.includes('required') || msg.includes('must be an array');
}

class CookingController {
    static async upsertSchedule(req, res) {
        try {
            const { messId, id } = req.auth;
            const {
                date, morningCooks, afternoonCooks, note,
            } = req.body;
            const schedule = await CookingLib.upsertSchedule({
                messId,
                date,
                morningCooks,
                afternoonCooks,
                note,
                updatedBy: id,
            });
            return res.status(200).json(response.single(true, 'Cooking schedule saved', schedule));
        } catch (e) {
            const status = isClientValidationError(e) ? 400 : 500;
            return res.status(status).json(response.error(false, e.message || 'An error occur', `${e}`));
        }
    }

    static async getSchedules(req, res) {
        try {
            const { messId } = req.auth;
            const { month } = req.query;
            const schedules = await CookingLib.getSchedules(messId, month);
            return res.status(200).json(response.single(true, 'Cooking schedule list', schedules));
        } catch (e) {
            const status = isClientValidationError(e) ? 400 : 500;
            return res.status(status).json(response.error(false, e.message || 'An error occur', `${e}`));
        }
    }

    static async updateSchedule(req, res) {
        try {
            const { messId, id } = req.auth;
            const { scheduleId } = req.params;
            const {
                date, morningCooks, afternoonCooks, note,
            } = req.body;
            const updated = await CookingLib.updateSchedule(messId, scheduleId, {
                date,
                morningCooks,
                afternoonCooks,
                note,
                updatedBy: id,
            });
            if (!updated) {
                return res.status(404).json(response.error(false, 'Cooking schedule not found', null));
            }
            return res.status(200).json(response.single(true, 'Cooking schedule updated', updated));
        } catch (e) {
            const status = isClientValidationError(e) ? 400 : 500;
            return res.status(status).json(response.error(false, e.message || 'An error occur', `${e}`));
        }
    }

    static async deleteSchedule(req, res) {
        try {
            const { messId } = req.auth;
            const { scheduleId } = req.params;
            const deleted = await CookingLib.deleteSchedule(messId, scheduleId);
            if (!deleted) {
                return res.status(404).json(response.error(false, 'Cooking schedule not found', null));
            }
            return res.status(200).json(response.single(true, 'Cooking schedule deleted', null));
        } catch (e) {
            return res.status(500).json(response.error(false, 'An error occur', `${e}`));
        }
    }
}

module.exports = CookingController;
