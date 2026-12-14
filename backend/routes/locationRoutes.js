const express = require('express');
const { authenticateToken } = require('../middleware/authMiddleware');
const locationController = require('../controllers/locationController');

const router = express.Router();

router.use(authenticateToken);

router.get('/', locationController.listLocations);
router.get('/:id', locationController.getLocation);
router.post('/', locationController.createLocation);

module.exports = router;