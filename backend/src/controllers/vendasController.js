const Sale = require('../models/saleModel');
const Inventory = require('../models/inventoryModel');
const { isValidObjectId, pick, handleError } = require('../utils/http');

const PAYMENT_METHODS = ['dinheiro', 'cartao', 'pix', 'boleto', 'credito'];
const SALE_UPDATE_FIELDS = ['status', 'paymentMethod', 'notes'];

exports.createSale = async (req, res) => {
  try {
    const { productId, quantity, paymentMethod, notes } = req.body || {};

    if (!productId || quantity === undefined || !paymentMethod) {
      return res.status(400).json({ error: 'Produto, quantidade e método de pagamento são obrigatórios' });
    }
    if (!isValidObjectId(productId)) {
      return res.status(400).json({ error: 'ID do produto inválido' });
    }
    const numericQuantity = Number(quantity);
    if (!Number.isInteger(numericQuantity) || numericQuantity < 1) {
      return res.status(400).json({ error: 'Quantidade deve ser um inteiro maior ou igual a 1' });
    }
    if (!PAYMENT_METHODS.includes(paymentMethod)) {
      return res.status(400).json({ error: 'Método de pagamento inválido' });
    }

    const product = await Inventory.findById(productId);
    if (!product) {
      return res.status(404).json({ error: 'Produto não encontrado' });
    }

    if (product.quantity < numericQuantity) {
      return res.status(400).json({ error: 'Estoque insuficiente' });
    }

    const totalPrice = product.price * numericQuantity;

    const sale = new Sale({
      product: productId,
      quantity: numericQuantity,
      totalPrice,
      paymentMethod,
      customer: req.user && req.user.id ? req.user.id : null,
      notes,
      status: 'pendente',
    });

    await sale.save();

    product.quantity -= numericQuantity;
    product.lastStockUpdate = new Date();
    await product.save();

    return res.status(201).json(sale);
  } catch (error) {
    return handleError(res, error, 'Erro ao registrar venda');
  }
};

exports.getAllSales = async (req, res) => {
  try {
    const sales = await Sale.find()
      .populate('product', 'name sku price')
      .populate('customer', 'name email')
      .sort({ createdAt: -1 });
    return res.json(sales);
  } catch (error) {
    return handleError(res, error, 'Erro ao listar vendas');
  }
};

exports.getSaleById = async (req, res) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ error: 'ID inválido' });
    }
    const sale = await Sale.findById(id)
      .populate('product', 'name sku price')
      .populate('customer', 'name email');
    if (!sale) {
      return res.status(404).json({ error: 'Venda não encontrada' });
    }
    return res.json(sale);
  } catch (error) {
    return handleError(res, error, 'Erro ao buscar venda');
  }
};

exports.updateSale = async (req, res) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ error: 'ID inválido' });
    }
    const updateData = pick(req.body, SALE_UPDATE_FIELDS);
    if (updateData.paymentMethod && !PAYMENT_METHODS.includes(updateData.paymentMethod)) {
      return res.status(400).json({ error: 'Método de pagamento inválido' });
    }
    const sale = await Sale.findByIdAndUpdate(id, updateData, {
      new: true,
      runValidators: true,
    });
    if (!sale) {
      return res.status(404).json({ error: 'Venda não encontrada' });
    }
    return res.json(sale);
  } catch (error) {
    return handleError(res, error, 'Erro ao atualizar venda');
  }
};

exports.deleteSale = async (req, res) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ error: 'ID inválido' });
    }
    const sale = await Sale.findByIdAndDelete(id);
    if (!sale) {
      return res.status(404).json({ error: 'Venda não encontrada' });
    }
    return res.json({ message: 'Venda removida com sucesso' });
  } catch (error) {
    return handleError(res, error, 'Erro ao remover venda');
  }
};
