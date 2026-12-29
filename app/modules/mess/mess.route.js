const express = require('express');

const router = express.Router();

const authController = require('../auth/auth.controller');

const AuthController = new authController();
const MessController = require('./mess.controller');

/**
 * Calculate routing
 */

router.route('/messSummary')
    .get(AuthController.isUser, MessController.messSummary)
    .post(AuthController.isUser, MessController.messSummary);
router.route('/dashboard').get(AuthController.isUser, MessController.dashboard);
router.route('/userSummary/:userId').get(AuthController.isUser, MessController.userSummary);
router.route('/reset').post(AuthController.isAdmin, MessController.resetMessData);


module.exports = router;
