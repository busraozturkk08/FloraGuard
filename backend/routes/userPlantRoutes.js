const express = require('express');
const userPlantController = require('../controllers/userPlantController');

const router = express.Router();

router.get('/', userPlantController.listPlants);
router.get('/:id', userPlantController.getPlant);
router.post('/', userPlantController.createPlant);

module.exports = router;