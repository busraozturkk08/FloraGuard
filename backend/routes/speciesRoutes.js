const express = require('express');
const speciesController = require('../controllers/speciesController');

const router = express.Router();

router.get('/', speciesController.listSpecies);
router.get('/:id', speciesController.getSpecies);

module.exports = router;