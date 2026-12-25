const fs = require('fs');
const path = require('path');
const Inventory = require('../src/models/inventoryModel');

const src = path.join(__dirname, '..', 'src');

describe('ERP - Estoque', () => {
  it('deve conter model, controller e rota de estoque', () => {
    ['models/inventoryModel.js', 'controllers/estoqueController.js', 'routes/estoque.js'].forEach((f) =>
      expect(fs.existsSync(path.join(src, f))).toBe(true)
    );
  });

  it('deve rejeitar item de estoque sem nome ou SKU', () => {
    const error = new Inventory({}).validateSync();
    expect(error.errors.name).toBeDefined();
    expect(error.errors.sku).toBeDefined();
  });

  it('deve aceitar item de estoque válido', () => {
    const error = new Inventory({ name: 'Notebook', sku: 'NB-001', quantity: 5, price: 3500 }).validateSync();
    expect(error).toBeUndefined();
  });

  it('controller de estoque deve exportar funções CRUD', () => {
    const c = require('../src/controllers/estoqueController');
    ['getAll', 'getById', 'create', 'update', 'remove'].forEach((fn) =>
      expect(typeof c[fn]).toBe('function')
    );
  });

  it('rota de estoque deve ser um router do Express', () => {
    const router = require('../src/routes/estoque');
    expect(typeof router).toBe('function');
  });
});
