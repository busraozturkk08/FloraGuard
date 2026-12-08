const express = require('express');
const { authenticateToken } = require('../middleware/authMiddleware');
const userPlantController = require('../controllers/userPlantController');

const router = express.Router();

router.get('/', userPlantController.listPlants);
router.get('/needing-water/:userId', userPlantController.listPlantsNeedingWater);
router.get('/:id', userPlantController.getPlant);
router.post('/', authenticateToken, userPlantController.createPlant);

module.exports = router;