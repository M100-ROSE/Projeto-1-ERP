const Sale = require('../models/saleModel');
const Inventory = require('../models/inventoryModel');

exports.createSale = async (req, res) => {
  try {
    const { productId, quantity, paymentMethod, notes } = req.body;

    if (!productId || !quantity || !paymentMethod) {
      return res.status(400).json({ error: 'Produto, quantidade e método de pagamento são obrigatórios' });
    }

    const product = await Inventory.findById(productId);
    if (!product) {
      return res.status(404).json({ error: 'Produto não encontrado' });
    }

    if (product.quantity < quantity) {
      return res.status(400).json({ error: 'Estoque insuficiente' });
    }

    const totalPrice = product.price * quantity;

    const sale = new Sale({
      product: productId,
      quantity,
      totalPrice,
      paymentMethod,
      customer: req.user && req.user.id ? req.user.id : null,
      notes,
      status: 'pendente'
    });

    await sale.save();

    // Atualizar estoque
    product.quantity -= quantity;
    product.lastStockUpdate = new Date();
    await product.save();

    res.status(201).json(sale);
  } catch (error) {
    res.status(500).json({ error: 'Erro ao registrar venda' });
  }
};

exports.getAllSales = async (req, res) => {
  try {
    const sales = await Sale.find()
      .populate('product', 'name sku price')
      .populate('customer', 'name email')
      .sort({ createdAt: -1 });
    res.json(sales);
  } catch (error) {
    res.status(500).json({ error: 'Erro ao listar vendas' });
  }
};

exports.getSaleById = async (req, res) => {
  try {
    const sale = await Sale.findById(req.params.id)
      .populate('product', 'name sku price')
      .populate('customer', 'name email');
    if (!sale) {
      return res.status(404).json({ error: 'Venda não encontrada' });
    }
    res.json(sale);
  } catch (error) {
    res.status(500).json({ error: 'Erro ao buscar venda' });
  }
};

exports.updateSale = async (req, res) => {
  try {
    const sale = await Sale.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!sale) {
      return res.status(404).json({ error: 'Venda não encontrada' });
    }
    res.json(sale);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

exports.deleteSale = async (req, res) => {
  try {
    const sale = await Sale.findByIdAndDelete(req.params.id);
    if (!sale) {
      return res.status(404).json({ error: 'Venda não encontrada' });
    }
    res.json({ message: 'Venda removida com sucesso' });
  } catch (error) {
    res.status(500).json({ error: 'Erro ao remover venda' });
  }
};