const express = require('express');
const locationController = require('../controllers/locationController');

const router = express.Router();

router.get('/', locationController.listLocations);
router.get('/:id', locationController.getLocation);
router.post('/', locationController.createLocation);

module.exports = router;