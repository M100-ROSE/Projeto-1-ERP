const express = require('express');
const router = express.Router();
const vendasController = require('../controllers/vendasController');
const authMiddleware = require('../middleware/auth');
const { requireRole } = require('../middleware/roles');

const canRead = [authMiddleware, requireRole('admin', 'gerente', 'funcionario')];
const canWrite = [authMiddleware, requireRole('admin', 'gerente', 'funcionario')];
const canDelete = [authMiddleware, requireRole('admin', 'gerente')];

router.post('/', ...canWrite, vendasController.createSale);
router.get('/', ...canRead, vendasController.getAllSales);
router.get('/:id', ...canRead, vendasController.getSaleById);
router.put('/:id', ...canWrite, vendasController.updateSale);
router.delete('/:id', ...canDelete, vendasController.deleteSale);

module.exports = router;
