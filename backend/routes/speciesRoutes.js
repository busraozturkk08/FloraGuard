const express = require('express');
const { authenticateToken, authorizeRoles } = require('../middleware/authMiddleware');
const speciesController = require('../controllers/speciesController');

const router = express.Router();

router.get('/', speciesController.listSpecies);
// T-03: veritabanında olmayan türü Perenual'dan bulma ve ekleme (giriş yapan herkes; kota korunur).
// '/search', '/:id' satırından önce durmalı; yoksa "search" bir ID sanılır.
router.get('/search', authenticateToken, speciesController.searchSpecies);
router.post('/import', authenticateToken, speciesController.importSpecies);
router.get('/:id', speciesController.getSpecies);

// Tür bilgilerini elle yalnızca yönetici ekler ve değiştirir (Y-01)
router.post('/', authenticateToken, authorizeRoles('admin'), speciesController.createSpecies);
router.put('/:id', authenticateToken, authorizeRoles('admin'), speciesController.updateSpecies);
router.patch('/:id/review', authenticateToken, authorizeRoles('admin'), speciesController.reviewSpecies);

module.exports = router;