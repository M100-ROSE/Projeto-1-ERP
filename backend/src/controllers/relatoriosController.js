const Report = require('../models/reportModel');
const Sale = require('../models/saleModel');
const Inventory = require('../models/inventoryModel');
const Transaction = require('../models/transactionModel');
const { isValidObjectId, pick, handleError } = require('../utils/http');

const REPORT_FIELDS = ['title', 'description', 'type', 'data'];

function parseDateFilter(startDate, endDate) {
  const date = {};
  if (startDate) date.$gte = new Date(startDate);
  if (endDate) date.$lte = new Date(endDate);
  return Object.keys(date).length ? date : null;
}

exports.createReport = async (req, res) => {
  try {
    const { title, type } = req.body || {};
    if (!title || !type) {
      return res.status(400).json({ error: 'Título e tipo são obrigatórios' });
    }

    const report = new Report({
      ...pick(req.body, REPORT_FIELDS),
      data: (req.body && req.body.data) || {},
      generatedBy: req.user && req.user.id ? req.user.id : null,
    });

    const saved = await report.save();
    return res.status(201).json(saved);
  } catch (error) {
    return handleError(res, error, 'Erro ao criar relatório');
  }
};

exports.getAllReports = async (req, res) => {
  try {
    const reports = await Report.find().sort({ generatedAt: -1 });
    return res.json(reports);
  } catch (error) {
    return handleError(res, error, 'Erro ao listar relatórios');
  }
};

exports.getReportById = async (req, res) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ error: 'ID inválido' });
    }
    const report = await Report.findById(id);
    if (!report) {
      return res.status(404).json({ error: 'Relatório não encontrado' });
    }
    return res.json(report);
  } catch (error) {
    return handleError(res, error, 'Erro ao buscar relatório');
  }
};

exports.getStockReport = async (req, res) => {
  try {
    const items = await Inventory.find({}).sort({ name: 1 });
    const lowStock = items.filter((item) => item.quantity <= item.minQuantity);
    return res.json({
      totalItems: items.length,
      items,
      lowStock,
      totalQuantity: items.reduce((sum, item) => sum + item.quantity, 0),
    });
  } catch (error) {
    return handleError(res, error, 'Erro ao gerar relatório de estoque');
  }
};

exports.getSalesReport = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    const query = {};
    const date = parseDateFilter(startDate, endDate);
    if (date) query.createdAt = date;

    const sales = await Sale.find(query)
      .populate('product', 'name price category')
      .populate('customer', 'name email');

    const totalRevenue = sales.reduce((sum, sale) => sum + sale.totalPrice, 0);
    const totalQuantity = sales.reduce((sum, sale) => sum + sale.quantity, 0);

    return res.json({
      sales,
      totalRevenue,
      totalQuantity,
      count: sales.length,
    });
  } catch (error) {
    return handleError(res, error, 'Erro ao gerar relatório de vendas');
  }
};

exports.getFinancialReport = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    const query = {};
    const date = parseDateFilter(startDate, endDate);
    if (date) query.date = date;

    const transactions = await Transaction.find(query).populate('user', 'name email');

    const receitas = transactions.filter((t) => t.type === 'receita');
    const despesas = transactions.filter((t) => t.type === 'despesa');

    const totalReceitas = receitas.reduce((sum, t) => sum + t.amount, 0);
    const totalDespesas = despesas.reduce((sum, t) => sum + t.amount, 0);

    return res.json({
      transactions,
      totalReceitas,
      totalDespesas,
      saldo: totalReceitas - totalDespesas,
      count: transactions.length,
    });
  } catch (error) {
    return handleError(res, error, 'Erro ao gerar relatório financeiro');
  }
};
