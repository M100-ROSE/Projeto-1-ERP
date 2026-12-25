const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../src/server');

describe('Vendas API', () => {
  beforeAll(async () => {
    await mongoose.connect('mongodb://localhost:27017/erp_test_db', {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
  });

  afterAll(async () => {
    await mongoose.connection.close();
  });

  test('GET /api/vendas - Listar vendas', async () => {
    const response = await request(app)
      .get('/api/vendas')
      .expect(200);

    expect(Array.isArray(response.body)).toBe(true);
  });

  test('POST /api/vendas - Registrar venda', async () => {
    const response = await request(app)
      .post('/api/vendas')
      .send({
        productId: '60d0fe4f5311236168a109ca',
        quantity: 2,
        paymentMethod: 'cartao',
        notes: 'Venda teste'
      })
      .expect(201);

    expect(response.body).toHaveProperty('totalPrice');
    expect(response.body).toHaveProperty('status', 'pendente');
  });

  test('GET /api/vendas/:id - Buscar venda por ID', async () => {
    const response = await request(app)
      .get('/api/vendas/60d0fe4f5311236168a109cb')
      .expect(200);

    expect(response.body).toHaveProperty('_id');
  });
});