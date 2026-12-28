const Transaction = require('../models/transactionModel');
const { isValidObjectId, pick, handleError } = require('../utils/http');

const TRANSACTION_FIELDS = ['description', 'type', 'amount', 'category', 'notes', 'date'];

function parseDateFilter(startDate, endDate) {
  const date = {};
  if (startDate) date.$gte = new Date(startDate);
  if (endDate) date.$lte = new Date(endDate);
  return Object.keys(date).length ? date : null;
}

exports.getAllTransactions = async (req, res) => {
  try {
    const { type, category, startDate, endDate } = req.query;
    const query = {};
    if (type) query.type = type;
    if (category) query.category = category;
    const date = parseDateFilter(startDate, endDate);
    if (date) query.date = date;

    const transactions = await Transaction.find(query)
      .populate('user', 'name email')
      .sort({ date: -1 });

    return res.json(transactions);
  } catch (error) {
    return handleError(res, error, 'Erro ao listar transações');
  }
};

exports.getTransactionById = async (req, res) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ error: 'ID inválido' });
    }
    const transaction = await Transaction.findById(id).populate('user', 'name email');
    if (!transaction) {
      return res.status(404).json({ error: 'Transação não encontrada' });
    }
    return res.json(transaction);
  } catch (error) {
    return handleError(res, error, 'Erro ao buscar transação');
  }
};

exports.createTransaction = async (req, res) => {
  try {
    const { description, type, amount } = req.body || {};
    if (!description || !type || amount === undefined) {
      return res.status(400).json({ error: 'Descrição, tipo e valor são obrigatórios' });
    }
    const data = pick(req.body, TRANSACTION_FIELDS);
    data.date = data.date || new Date();
    data.user = req.user && req.user.id ? req.user.id : null;

    const transaction = new Transaction(data);
    const saved = await transaction.save();
    return res.status(201).json(saved);
  } catch (error) {
    return handleError(res, error, 'Erro ao criar transação');
  }
};

exports.updateTransaction = async (req, res) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ error: 'ID inválido' });
    }
    const transaction = await Transaction.findByIdAndUpdate(
      id,
      pick(req.body, TRANSACTION_FIELDS),
      { new: true, runValidators: true }
    );
    if (!transaction) {
      return res.status(404).json({ error: 'Transação não encontrada' });
    }
    return res.json(transaction);
  } catch (error) {
    return handleError(res, error, 'Erro ao atualizar transação');
  }
};

exports.deleteTransaction = async (req, res) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ error: 'ID inválido' });
    }
    const transaction = await Transaction.findByIdAndDelete(id);
    if (!transaction) {
      return res.status(404).json({ error: 'Transação não encontrada' });
    }
    return res.json({ message: 'Transação removida com sucesso' });
  } catch (error) {
    return handleError(res, error, 'Erro ao remover transação');
  }
};

exports.getSummary = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    const query = {};
    const date = parseDateFilter(startDate, endDate);
    if (date) query.date = date;

    const receitas = await Transaction.aggregate([
      { $match: { type: 'receita', ...query } },
      { $group: { _id: null, total: { $sum: '$amount' } } },
    ]);
    const despesas = await Transaction.aggregate([
      { $match: { type: 'despesa', ...query } },
      { $group: { _id: null, total: { $sum: '$amount' } } },
    ]);

    const totalReceitas = receitas.length > 0 ? receitas[0].total : 0;
    const totalDespesas = despesas.length > 0 ? despesas[0].total : 0;

    return res.json({
      totalReceitas,
      totalDespesas,
      saldo: totalReceitas - totalDespesas,
    });
  } catch (error) {
    return handleError(res, error, 'Erro ao gerar resumo financeiro');
  }
};
