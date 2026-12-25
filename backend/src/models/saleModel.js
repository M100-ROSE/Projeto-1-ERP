const mongoose = require('mongoose');

const saleSchema = new mongoose.Schema({
  product: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Inventory',
    required: [true, 'Produto é obrigatório']
  },
  quantity: {
    type: Number,
    required: [1, 'Quantidade deve ser maior que zero'],
    min: 1
  },
  totalPrice: {
    type: Number,
    required: [true, 'Preço total é obrigatório'],
    min: 0
  },
  paymentMethod: {
    type: String,
    enum: ['dinheiro', 'cartao', 'pix', 'boleto', 'credito'],
    required: [true, 'Método de pagamento é obrigatório']
  },
  customer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  },
  notes: {
    type: String,
    trim: true
  },
  status: {
    type: String,
    enum: ['pendente', 'pago', 'cancelado', 'entregue'],
    default: 'pendente'
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('Sale', saleSchema);