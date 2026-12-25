const express = require('express');
const router = express.Router();
const relatoriosController = require('../controllers/relatoriosController');
const authMiddleware = require('../middleware/auth');

router.post('/', authMiddleware, relatoriosController.createReport);
router.get('/', authMiddleware, relatoriosController.getAllReports);
router.get('/:id', authMiddleware, relatoriosController.getReportById);
router.get('/stock', authMiddleware, relatoriosController.getStockReport);
router.get('/sales', authMiddleware, relatoriosController.getSalesReport);
router.get('/financial', authMiddleware, relatoriosController.getFinancialReport);

module.exports = router;