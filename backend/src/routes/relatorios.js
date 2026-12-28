const express = require('express');
const router = express.Router();
const relatoriosController = require('../controllers/relatoriosController');
const authMiddleware = require('../middleware/auth');
const { requireRole } = require('../middleware/roles');

const canRead = [authMiddleware, requireRole('admin', 'gerente')];
const canWrite = [authMiddleware, requireRole('admin', 'gerente')];

router.post('/', ...canWrite, relatoriosController.createReport);
router.get('/', ...canRead, relatoriosController.getAllReports);
router.get('/stock', ...canRead, relatoriosController.getStockReport);
router.get('/sales', ...canRead, relatoriosController.getSalesReport);
router.get('/financial', ...canRead, relatoriosController.getFinancialReport);
router.get('/:id', ...canRead, relatoriosController.getReportById);

module.exports = router;
