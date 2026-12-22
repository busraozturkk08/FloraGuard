const express = require('express');
const { authenticateToken } = require('../middleware/authMiddleware');
const userPlantController = require('../controllers/userPlantController');

const router = express.Router();

router.use(authenticateToken);

router.get('/', userPlantController.listPlants);
router.get('/needing-water/:userId', userPlantController.listPlantsNeedingWater);
router.get('/:id', userPlantController.getPlant);
router.post('/', userPlantController.createPlant);
router.patch('/:id', userPlantController.updatePlant);
router.delete('/:id', userPlantController.deletePlant);
// Bitki fotoğrafı (B-05)
router.put('/:id/photo', userPlantController.setPlantPhoto);
router.delete('/:id/photo', userPlantController.deletePlantPhoto);

module.exports = router;