const dailyPlanService = require('../services/dailyPlanService');

async function getDailyPlan(req, res, next) {
  try {
    const targetUserId = req.query.userId || req.user?.id || req.user?.userId || req.user?.sub;
    const data = await dailyPlanService.buildDailyWateringPlan(targetUserId, req.user);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getDailyPlan,
};