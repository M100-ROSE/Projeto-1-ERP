const mongoose = require('mongoose');

const transactionSchema = new mongoose.Schema({
  description: {
    type: String,
    required: [true, 'Descrição é obrigatória'],
    trim: true
  },
  type: {
    type: String,
    enum: ['receita', 'despesa'],
    required: [true, 'Tipo é obrigatório']
  },
  amount: {
    type: Number,
    required: [true, 'Valor é obrigatório'],
    min: 0
  },
  category: {
    type: String,
    enum: ['venda', 'compra', 'salario', 'aluguel', 'servicos', 'outros', 'receita-venda'],
    default: 'outros'
  },
  date: {
    type: Date,
    default: Date.now
  },
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  },
  notes: {
    type: String,
    trim: true
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('Transaction', transactionSchema);