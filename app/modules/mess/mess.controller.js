const response = require('../../../helper/response');
const MessLib = require('./mess.lib');

const date = new Date(); const y = date.getFullYear(); const
    m = date.getMonth();
const currentMonthFirstDate = new Date(y, m, 1).toISOString();
const currentMonthLastDate = new Date(y, m + 1, 0).toISOString();

class MessController {
    static async userSummary(req, res) {
        try {
            const summary = await MessLib.userSummary(currentMonthFirstDate, currentMonthLastDate, req.params.userId, req.auth.messId);
            return res.status(200).json(response.single(true, 'User Summary ', summary));
        } catch (e) {
            return res.status(400).json(response.error(false, 'An error occur', `${e}`));
        }
    }

    static async messSummary(req, res) {
        try {
            const firstDate = (req.body && req.body.firstDate) || (req.query && req.query.firstDate) || currentMonthFirstDate;
            const lastDate = (req.body && req.body.lastDate) || (req.query && req.query.lastDate) || currentMonthLastDate;
            const summary = await MessLib.messSummary(firstDate, lastDate, req.auth.messId);
            return res.status(200).json(response.single(true, 'Mess Summary ', summary));
        } catch (e) {
            return res.status(400).json(response.error(false, 'An error occur', `${e}`));
        }
    }

    static async resetMessData(req, res) {
        try {
            const { password } = req.body || {};
            if (!password || typeof password !== 'string') {
                return res.status(400).json(response.error(false, 'Admin password is required', 'Admin password is required'));
            }
            const deletedSummary = await MessLib.resetMessData({
                userId: req.auth.id,
                messId: req.auth.messId,
                password,
            });
            return res.status(200).json(response.single(true, 'All monthly mess data has been reset', deletedSummary));
        } catch (e) {
            const status = e.statusCode || 500;
            return res.status(status).json(response.error(false, e.message || 'Failed to reset mess data', `${e}`));
        }
    }

    static async dashboard(req, res) {
        try {
            const data = await MessLib.getDashboardData(req.auth.messId);
            return res.status(200).json(response.single(true, 'Dashboard summary', data));
        } catch (e) {
            return res.status(500).json(response.error(false, 'An error occur', `${e}`));
        }
    }
}

module.exports = MessController;
