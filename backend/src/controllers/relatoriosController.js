const Report = require('../models/reportModel');
const Sale = require('../models/saleModel');
const Inventory = require('../models/inventoryModel');
const Transaction = require('../models/transactionModel');

exports.createReport = async (req, res) => {
  try {
    const { title, description, type } = req.body;

    if (!title || !type) {
      return res.status(400).json({ error: 'Título e tipo são obrigatórios' });
    }

    const report = new Report({
      title,
      description,
      type,
      data: req.body.data || {},
      generatedBy: req.user && req.user.id ? req.user.id : null
    });

    const saved = await report.save();
    res.status(201).json(saved);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

exports.getAllReports = async (req, res) => {
  try {
    const reports = await Report.find()
      .sort({ generatedAt: -1 });
    res.json(reports);
  } catch (error) {
    res.status(500).json({ error: 'Erro ao listar relatórios' });
  }
};

exports.getReportById = async (req, res) => {
  try {
    const report = await Report.findById(req.params.id);
    if (!report) {
      return res.status(404).json({ error: 'Relatório não encontrado' });
    }
    res.json(report);
  } catch (error) {
    res.status(500).json({ error: 'Erro ao buscar relatório' });
  }
};

exports.getStockReport = async (req, res) => {
  try {
    const items = await Inventory.find({})
      .sort({ name: 1 });
    const lowStock = items.filter(item => item.quantity <= item.minQuantity);
    res.json({
      totalItems: items.length,
      items,
      lowStock,
      totalQuantity: items.reduce((sum, item) => sum + item.quantity, 0)
    });
  } catch (error) {
    res.status(500).json({ error: 'Erro ao gerar relatório de estoque' });
  }
};

exports.getSalesReport = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    const query = {};
    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) query.createdAt.$gte = new Date(startDate);
      if (endDate) query.createdAt.$lte = new Date(endDate);
    }

    const sales = await Sale.find(query)
      .populate('product', 'name price category')
      .populate('customer', 'name email');

    const totalRevenue = sales.reduce((sum, sale) => sum + sale.totalPrice, 0);
    const totalQuantity = sales.reduce((sum, sale) => sum + sale.quantity, 0);

    res.json({
      sales,
      totalRevenue,
      totalQuantity,
      count: sales.length
    });
  } catch (error) {
    res.status(500).json({ error: 'Erro ao gerar relatório de vendas' });
  }
};

exports.getFinancialReport = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    const query = {};
    if (startDate || endDate) {
      query.date = {};
      if (startDate) query.date.$gte = new Date(startDate);
      if (endDate) query.date.$lte = new Date(endDate);
    }

    const transactions = await Transaction.find(query).populate('user', 'name email');

    const receitas = transactions.filter(t => t.type === 'receita');
    const despesas = transactions.filter(t => t.type === 'despesa');

    const totalReceitas = receitas.reduce((sum, t) => sum + t.amount, 0);
    const totalDespesas = despesas.reduce((sum, t) => sum + t.amount, 0);

    res.json({
      transactions,
      totalReceitas,
      totalDespesas,
      saldo: totalReceitas - totalDespesas,
      count: transactions.length
    });
  } catch (error) {
    res.status(500).json({ error: 'Erro ao gerar relatório financeiro' });
  }
};