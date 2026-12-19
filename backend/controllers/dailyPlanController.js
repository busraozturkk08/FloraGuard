const dailyPlanService = require('../services/dailyPlanService');

async function getDailyPlan(req, res, next) {
  try {
    // Başka bir kullanıcının planını yalnızca yönetici isteyebilir (B-08)
    const ownId = req.user.userId;
    const targetUserId = req.user.role === 'admin' && req.query.userId ? req.query.userId : ownId;
    const data = await dailyPlanService.buildDailyWateringPlan(targetUserId, req.user);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getDailyPlan,
};