const Transaction = require('../models/transactionModel');

exports.getAllTransactions = async (req, res) => {
  try {
    const { type, category, startDate, endDate } = req.query;

    const query = {};
    if (type) query.type = type;
    if (category) query.category = category;
    if (startDate || endDate) {
      query.date = {};
      if (startDate) query.date.$gte = new Date(startDate);
      if (endDate) query.date.$lte = new Date(endDate);
    }

    const transactions = await Transaction.find(query)
      .populate('user', 'name email')
      .sort({ date: -1 });

    res.json(transactions);
  } catch (error) {
    res.status(500).json({ error: 'Erro ao listar transações' });
  }
};

exports.getTransactionById = async (req, res) => {
  try {
    const transaction = await Transaction.findById(req.params.id).populate('user', 'name email');
    if (!transaction) {
      return res.status(404).json({ error: 'Transação não encontrada' });
    }
    res.json(transaction);
  } catch (error) {
    res.status(500).json({ error: 'Erro ao buscar transação' });
  }
};

exports.createTransaction = async (req, res) => {
  try {
    const { description, type, amount, category, notes, date } = req.body;

    if (!description || !type || amount === undefined) {
      return res.status(400).json({ error: 'Descrição, tipo e valor são obrigatórios' });
    }

    const transaction = new Transaction({
      description,
      type,
      amount,
      category,
      notes,
      date: date || new Date(),
      user: req.user && req.user.id ? req.user.id : null
    });

    const saved = await transaction.save();
    res.status(201).json(saved);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

exports.updateTransaction = async (req, res) => {
  try {
    const transaction = await Transaction.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!transaction) {
      return res.status(404).json({ error: 'Transação não encontrada' });
    }
    res.json(transaction);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

exports.deleteTransaction = async (req, res) => {
  try {
    const transaction = await Transaction.findByIdAndDelete(req.params.id);
    if (!transaction) {
      return res.status(404).json({ error: 'Transação não encontrada' });
    }
    res.json({ message: 'Transação removida com sucesso' });
  } catch (error) {
    res.status(500).json({ error: 'Erro ao remover transação' });
  }
};

exports.getSummary = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    const query = {};
    if (startDate || endDate) {
      query.date = {};
      if (startDate) query.date.$gte = new Date(startDate);
      if (endDate) query.date.$lte = new Date(endDate);
    }

    const receitas = await Transaction.aggregate([
      { $match: { type: 'receita', ...query } },
      { $group: { _id: null, total: { $sum: '$amount' } } }
    ]);
    const despesas = await Transaction.aggregate([
      { $match: { type: 'despesa', ...query } },
      { $group: { _id: null, total: { $sum: '$amount' } } }
    ]);

    const totalReceitas = receitas.length > 0 ? receitas[0].total : 0;
    const totalDespesas = despesas.length > 0 ? despesas[0].total : 0;

    res.json({
      totalReceitas,
      totalDespesas,
      saldo: totalReceitas - totalDespesas
    });
  } catch (error) {
    res.status(500).json({ error: 'Erro ao gerar resumo financeiro' });
  }
};