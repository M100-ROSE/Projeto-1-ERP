const express = require('express');
const router = express.Router();
const financeiroController = require('../controllers/financeiroController');
const authMiddleware = require('../middleware/auth');

router.get('/', authMiddleware, financeiroController.getAllTransactions);
router.post('/', authMiddleware, financeiroController.createTransaction);
router.get('/summary', authMiddleware, financeiroController.getSummary);
router.get('/:id', authMiddleware, financeiroController.getTransactionById);
router.put('/:id', authMiddleware, financeiroController.updateTransaction);
router.delete('/:id', authMiddleware, financeiroController.deleteTransaction);

module.exports = router;