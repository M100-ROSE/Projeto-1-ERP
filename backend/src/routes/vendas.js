const express = require('express');
const router = express.Router();
const vendasController = require('../controllers/vendasController');
const authMiddleware = require('../middleware/auth');

router.post('/', authMiddleware, vendasController.createSale);
router.get('/', authMiddleware, vendasController.getAllSales);
router.get('/:id', authMiddleware, vendasController.getSaleById);
router.put('/:id', authMiddleware, vendasController.updateSale);
router.delete('/:id', authMiddleware, vendasController.deleteSale);

module.exports = router;