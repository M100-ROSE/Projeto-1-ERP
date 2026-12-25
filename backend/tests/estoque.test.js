const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../src/server');

describe('Estoque API', () => {
  // Conexão com MongoDB para testes
  beforeAll(async () => {
    await mongoose.connect('mongodb://localhost:27017/erp_test_db', {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
  });

  afterAll(async () => {
    await mongoose.connection.close();
  });

  test('GET /api/estoque - Listar todos os itens', async () => {
    const response = await request(app).get('/api/estoque').expect(200);
    expect(Array.isArray(response.body)).toBe(true);
  });

  test('POST /api/estoque - Criar item', async () => {
    const response = await request(app)
      .post('/api/estoque')
      .set('Authorization', 'Bearer test_token')
      .send({
        name: 'Teste Item',
        sku: 'TEST-001',
        quantity: 10,
        price: 50.0,
        unit: 'un',
        category: 'outros',
        status: 'ativo'
      })
      .expect(201);

    expect(response.body).toHaveProperty('name', 'Teste Item');
    expect(response.body).toHaveProperty('sku', 'TEST-001');
  });
});