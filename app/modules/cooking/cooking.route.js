const express = require('express');

const router = express.Router();
const AuthControllerClass = require('../auth/auth.controller');

const AuthController = new AuthControllerClass();
const CookingController = require('./cooking.controller');

router.route('/')
    .get(AuthController.isUser, CookingController.getSchedules)
    .post(AuthController.isAdmin, CookingController.upsertSchedule);

router.route('/:scheduleId')
    .put(AuthController.isAdmin, CookingController.updateSchedule)
    .patch(AuthController.isAdmin, CookingController.updateSchedule)
    .delete(AuthController.isAdmin, CookingController.deleteSchedule);

module.exports = router;
