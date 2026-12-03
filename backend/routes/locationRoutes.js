const express = require('express');
const { authenticateToken } = require('../middleware/authMiddleware');
const locationController = require('../controllers/locationController');

const router = express.Router();

router.get('/', locationController.listLocations);
router.get('/:id', locationController.getLocation);
router.post('/',authenticateToken, locationController.createLocation);

module.exports = router;