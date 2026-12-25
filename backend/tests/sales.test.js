const fs = require('fs');
const path = require('path');
const Sale = require('../src/models/saleModel');

const src = path.join(__dirname, '..', 'src');

describe('ERP - Vendas', () => {
  it('deve conter model, controller e rota de vendas', () => {
    ['models/saleModel.js', 'controllers/vendasController.js', 'routes/vendas.js'].forEach((f) =>
      expect(fs.existsSync(path.join(src, f))).toBe(true)
    );
  });

  it('deve rejeitar venda sem produto, quantidade, preço total ou método de pagamento', () => {
    const error = new Sale({}).validateSync();
    expect(error.errors.product).toBeDefined();
    expect(error.errors.quantity).toBeDefined();
    expect(error.errors.totalPrice).toBeDefined();
    expect(error.errors.paymentMethod).toBeDefined();
  });

  it('deve aceitar venda válida', () => {
    const error = new Sale({
      product: '60d0fe4f5311236168a109ca',
      quantity: 2,
      totalPrice: 100,
      paymentMethod: 'pix',
    }).validateSync();
    expect(error).toBeUndefined();
  });

  it('controller de vendas deve exportar funções', () => {
    const c = require('../src/controllers/vendasController');
    expect(Object.keys(c).length).toBeGreaterThan(0);
  });

  it('rota de vendas deve ser um router do Express', () => {
    const router = require('../src/routes/vendas');
    expect(typeof router).toBe('function');
  });
});
