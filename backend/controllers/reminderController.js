const reminderService = require('../services/reminderService');

async function listReminders(req, res, next) {
  try {
    const data = await reminderService.getAllReminders(req.user);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

async function getReminder(req, res, next) {
  try {
    const data = await reminderService.getReminderById(req.params.id, req.user);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

async function createReminder(req, res, next) {
  try {
    const data = await reminderService.addReminder(req.body, req.user);
    res.status(201).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

async function sendReminder(req, res, next) {
  try {
    const data = await reminderService.markAsSent(req.params.id, req.user);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  listReminders,
  getReminder,
  createReminder,
  sendReminder,
};