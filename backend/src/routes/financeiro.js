const express = require('express');
const router = express.Router();
const financeiroController = require('../controllers/financeiroController');
const authMiddleware = require('../middleware/auth');
const { requireRole } = require('../middleware/roles');

// Dados financeiros são restritos a administradores e gerentes.
const canRead = [authMiddleware, requireRole('admin', 'gerente')];
const canWrite = [authMiddleware, requireRole('admin', 'gerente')];
const canDelete = [authMiddleware, requireRole('admin')];

router.get('/', ...canRead, financeiroController.getAllTransactions);
router.post('/', ...canWrite, financeiroController.createTransaction);
router.get('/summary', ...canRead, financeiroController.getSummary);
router.get('/:id', ...canRead, financeiroController.getTransactionById);
router.put('/:id', ...canWrite, financeiroController.updateTransaction);
router.delete('/:id', ...canDelete, financeiroController.deleteTransaction);

module.exports = router;
