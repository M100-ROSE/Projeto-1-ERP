const crypto = require('crypto');

jest.setTimeout(120000);

describe('ERP - Estrutura do servidor', () => {
  it('deve exportar o app Express e a função de conexão MongoDB', () => {
    const { app, connectDb } = require('../server');
    expect(typeof app).toBe('function');
    expect(typeof connectDb).toBe('function');
  });
});

describe('ERP - API Express com MongoDB', () => {
  const mongoose = require('mongoose');
  const { app, connectDb } = require('../server');
  const { createAdmin } = require('../scripts/create-admin');
  const { startMongo } = require('./helpers/mongo');

  let mongo;
  let server;
  let baseUrl;
  let token;
  let userId;

  const request = async (method, url, { payload, authToken = token } = {}) => {
    const headers = {};
    if (authToken) headers.authorization = `Bearer ${authToken}`;
    if (payload !== undefined) headers['content-type'] = 'application/json';
    const response = await fetch(`${baseUrl}${url}`, {
      method,
      headers,
      body: payload !== undefined ? JSON.stringify(payload) : undefined,
    });
    const text = await response.text();
    let result;
    try {
      result = text ? JSON.parse(text) : null;
    } catch (error) {
      result = text;
    }
    return { statusCode: response.status, result };
  };

  beforeAll(async () => {
    process.env.JWT_SECRET = process.env.JWT_SECRET || crypto.randomBytes(32).toString('hex');
    mongo = await startMongo();
    await connectDb(mongo.uri);
    await mongoose.connection.dropDatabase();
    await createAdmin({
      name: 'Admin Teste',
      email: 'admin@teste.com',
      password: 'senha123',
    });
    server = await new Promise((resolve, reject) => {
      const s = app.listen(0, '127.0.0.1', () => resolve(s));
      s.on('error', reject);
    });
    baseUrl = `http://127.0.0.1:${server.address().port}`;

    const login = await request('POST', '/api/auth/login', {
      authToken: null,
      payload: { email: 'admin@teste.com', password: 'senha123' },
    });
    expect(login.statusCode).toBe(200);
    token = login.result.token;
    userId = login.result.user.id;
  });

  afterAll(async () => {
    if (server) await new Promise((resolve) => server.close(resolve));
    await mongoose.disconnect();
    if (mongo) await mongo.stop();
  });

  it('responde health, registra/autentica e protege rotas', async () => {
    const health = await request('GET', '/api/health', { authToken: null });
    expect(health.statusCode).toBe(200);
    expect(health.result.status).toBe('online');

    const unauthorized = await request('GET', '/api/estoque', { authToken: null });
    expect(unauthorized.statusCode).toBe(401);
    expect(unauthorized.result.error).toBe('Token não fornecido');

    const invalid = await request('POST', '/api/auth/register', {
      authToken: null,
      payload: { name: 'Sem Senha', email: 'sem@teste.com' },
    });
    expect(invalid.statusCode).toBe(400);

    const shortPassword = await request('POST', '/api/auth/register', {
      authToken: null,
      payload: { name: 'Curto', email: 'curto@teste.com', password: '123' },
    });
    expect(shortPassword.statusCode).toBe(400);

    const registered = await request('POST', '/api/auth/register', {
      authToken: null,
      payload: {
        name: 'Cliente Teste',
        email: 'cliente@teste.com',
        password: 'senha123',
        role: 'admin',
      },
    });
    expect(registered.statusCode).toBe(201);
    expect(registered.result.token).toBeTruthy();
    expect(registered.result.user).toMatchObject({
      name: 'Cliente Teste',
      email: 'cliente@teste.com',
      role: 'cliente',
    });
    expect(registered.result.user.password).toBeUndefined();

    const duplicate = await request('POST', '/api/auth/register', {
      authToken: null,
      payload: { name: 'Outro', email: 'cliente@teste.com', password: 'senha123' },
    });
    expect(duplicate.statusCode).toBe(400);

    const wrongLogin = await request('POST', '/api/auth/login', {
      authToken: null,
      payload: { email: 'cliente@teste.com', password: 'errada' },
    });
    expect(wrongLogin.statusCode).toBe(401);

    const missingLogin = await request('POST', '/api/auth/login', {
      authToken: null,
      payload: { email: 'cliente@teste.com' },
    });
    expect(missingLogin.statusCode).toBe(400);

    const login = await request('POST', '/api/auth/login', {
      authToken: null,
      payload: { email: 'cliente@teste.com', password: 'senha123' },
    });
    expect(login.statusCode).toBe(200);
    expect(login.result.token).toBeTruthy();

    const invalidToken = await request('GET', '/api/estoque', { authToken: 'invalido' });
    expect(invalidToken.statusCode).toBe(401);
  });

  it('cadastro público não cria admin e aplica autorização por papel nas rotas', async () => {
    const registered = await request('POST', '/api/auth/register', {
      authToken: null,
      payload: {
        name: 'Tentativa Admin',
        email: 'invasor@teste.com',
        password: 'senha123',
        role: 'admin',
      },
    });
    expect(registered.statusCode).toBe(201);
    expect(registered.result.user.role).toBe('cliente');
    const clienteToken = registered.result.token;

    // Cliente (menor acesso) não acessa nenhum módulo interno.
    for (const url of ['/api/estoque', '/api/vendas', '/api/financeiro', '/api/relatorios', '/api/usuarios']) {
      const denied = await request('GET', url, { authToken: clienteToken });
      expect(denied.statusCode).toBe(403);
    }

    // Admin cria um funcionário; funcionário lê estoque mas não cria/edita/exclui.
    const created = await request('POST', '/api/usuarios', {
      payload: {
        name: 'Funcionario Teste',
        email: 'funcionario@teste.com',
        password: 'senha123',
        role: 'funcionario',
      },
    });
    expect(created.statusCode).toBe(201);
    const funcionarioId = created.result.user.id;
    const funcionarioLogin = await request('POST', '/api/auth/login', {
      authToken: null,
      payload: { email: 'funcionario@teste.com', password: 'senha123' },
    });
    expect(funcionarioLogin.statusCode).toBe(200);
    const funcionarioToken = funcionarioLogin.result.token;

    expect((await request('GET', '/api/estoque', { authToken: funcionarioToken })).statusCode).toBe(200);
    const funcCreate = await request('POST', '/api/estoque', {
      authToken: funcionarioToken,
      payload: { name: 'Item Bloqueado', sku: 'BLK-001', quantity: 1, price: 10 },
    });
    expect(funcCreate.statusCode).toBe(403);
    expect(
      (await request('GET', '/api/financeiro', { authToken: funcionarioToken })).statusCode
    ).toBe(403);
    expect(
      (await request('GET', '/api/relatorios', { authToken: funcionarioToken })).statusCode
    ).toBe(403);

    // Somente admin altera papéis.
    const forbiddenRoleChange = await request('PUT', `/api/usuarios/${funcionarioId}`, {
      authToken: funcionarioToken,
      payload: { role: 'admin' },
    });
    expect(forbiddenRoleChange.statusCode).toBe(403);

    const allowedRoleChange = await request('PUT', `/api/usuarios/${funcionarioId}`, {
      payload: { role: 'gerente' },
    });
    expect(allowedRoleChange.statusCode).toBe(200);
    expect(allowedRoleChange.result.role).toBe('gerente');

    // Script de criação de admin usa variáveis de ambiente e gera admin autenticável.
    const { user: scriptAdmin } = await createAdmin({
      name: 'Admin Script',
      email: 'script-admin@teste.com',
      password: 'senha123',
    });
    expect(scriptAdmin.role).toBe('admin');
    const scriptLogin = await request('POST', '/api/auth/login', {
      authToken: null,
      payload: { email: 'script-admin@teste.com', password: 'senha123' },
    });
    expect(scriptLogin.statusCode).toBe(200);
    expect(scriptLogin.result.user.role).toBe('admin');
  });

  it('executa CRUD e movimentação de estoque', async () => {
    const invalid = await request('POST', '/api/estoque', {
      payload: { name: 'Sem SKU' },
    });
    expect(invalid.statusCode).toBe(400);

    const created = await request('POST', '/api/estoque', {
      payload: {
        name: 'Teclado mecânico',
        sku: 'TEC-001',
        quantity: 3,
        minQuantity: 5,
        category: 'eletronico',
        price: 250.5,
      },
    });
    expect(created.statusCode).toBe(201);
    const itemId = created.result._id;

    const lowStock = await request('GET', '/api/estoque?lowStock=true');
    expect(lowStock.statusCode).toBe(200);
    expect(lowStock.result.some((item) => item._id === itemId)).toBe(true);

    const invalidId = await request('GET', '/api/estoque/nao-e-id');
    expect(invalidId.statusCode).toBe(400);

    const byId = await request('GET', `/api/estoque/${itemId}`);
    expect(byId.statusCode).toBe(200);
    expect(byId.result.name).toBe('Teclado mecânico');

    const updated = await request('PUT', `/api/estoque/${itemId}`, {
      payload: { name: 'Teclado ABNT2', price: 300 },
    });
    expect(updated.statusCode).toBe(200);
    expect(updated.result.name).toBe('Teclado ABNT2');
    expect(updated.result.price).toBe(300);

    const stock = await request('PUT', `/api/estoque/${itemId}/stock`, {
      payload: { quantity: 12 },
    });
    expect(stock.statusCode).toBe(200);
    expect(stock.result.quantity).toBe(12);

    const invalidStock = await request('PUT', `/api/estoque/${itemId}/stock`, {
      payload: { quantity: -1 },
    });
    expect(invalidStock.statusCode).toBe(400);

    const missingStock = await request('PUT', `/api/estoque/${itemId}/stock`, {
      payload: {},
    });
    expect(missingStock.statusCode).toBe(400);

    const removed = await request('DELETE', `/api/estoque/${itemId}`);
    expect(removed.statusCode).toBe(200);

    const notFound = await request('GET', `/api/estoque/${itemId}`);
    expect(notFound.statusCode).toBe(404);
  });

  it('executa CRUD de vendas descontando estoque e validando dados', async () => {
    const product = await request('POST', '/api/estoque', {
      payload: {
        name: 'Mouse sem fio',
        sku: 'MOU-001',
        quantity: 10,
        price: 50,
        category: 'eletronico',
      },
    });
    expect(product.statusCode).toBe(201);
    const productId = product.result._id;

    const missing = await request('POST', '/api/vendas', {
      payload: { productId },
    });
    expect(missing.statusCode).toBe(400);

    const invalidQuantity = await request('POST', '/api/vendas', {
      payload: { productId, quantity: -1, paymentMethod: 'pix' },
    });
    expect(invalidQuantity.statusCode).toBe(400);

    const invalidPayment = await request('POST', '/api/vendas', {
      payload: { productId, quantity: 1, paymentMethod: 'cripto' },
    });
    expect(invalidPayment.statusCode).toBe(400);

    const insufficient = await request('POST', '/api/vendas', {
      payload: { productId, quantity: 20, paymentMethod: 'pix' },
    });
    expect(insufficient.statusCode).toBe(400);

    const created = await request('POST', '/api/vendas', {
      payload: {
        productId,
        quantity: 2,
        paymentMethod: 'pix',
        notes: 'Venda de teste',
      },
    });
    expect(created.statusCode).toBe(201);
    expect(created.result.quantity).toBe(2);
    expect(created.result.totalPrice).toBe(100);
    expect(created.result.status).toBe('pendente');
    expect(created.result.customer).toBe(userId);
    const saleId = created.result._id;

    const productAfterSale = await request('GET', `/api/estoque/${productId}`);
    expect(productAfterSale.result.quantity).toBe(8);

    const list = await request('GET', '/api/vendas');
    expect(list.statusCode).toBe(200);
    expect(list.result.some((item) => item._id === saleId)).toBe(true);

    const byId = await request('GET', `/api/vendas/${saleId}`);
    expect(byId.statusCode).toBe(200);
    expect(byId.result.product.name).toBe('Mouse sem fio');

    const updated = await request('PUT', `/api/vendas/${saleId}`, {
      payload: { status: 'pago', paymentMethod: 'cartao', notes: 'Pago no cartão' },
    });
    expect(updated.statusCode).toBe(200);
    expect(updated.result.status).toBe('pago');
    expect(updated.result.paymentMethod).toBe('cartao');

    const invalidUpdate = await request('PUT', `/api/vendas/${saleId}`, {
      payload: { paymentMethod: 'cripto' },
    });
    expect(invalidUpdate.statusCode).toBe(400);

    const invalidId = await request('GET', '/api/vendas/nao-e-id');
    expect(invalidId.statusCode).toBe(400);

    const removed = await request('DELETE', `/api/vendas/${saleId}`);
    expect(removed.statusCode).toBe(200);

    const notFound = await request('GET', `/api/vendas/${saleId}`);
    expect(notFound.statusCode).toBe(404);

    await request('DELETE', `/api/estoque/${productId}`);
  });

  it('executa CRUD de financeiro e calcula resumo', async () => {
    const initialSummary = await request('GET', '/api/financeiro/summary');
    expect(initialSummary.statusCode).toBe(200);
    expect(initialSummary.result).toEqual({ totalReceitas: 0, totalDespesas: 0, saldo: 0 });

    const missing = await request('POST', '/api/financeiro', {
      payload: { description: 'Sem tipo e valor' },
    });
    expect(missing.statusCode).toBe(400);

    const receita = await request('POST', '/api/financeiro', {
      payload: {
        description: 'Venda de teclado',
        type: 'receita',
        amount: 1000,
        category: 'venda',
      },
    });
    expect(receita.statusCode).toBe(201);
    expect(receita.result.user).toBe(userId);
    const receitaId = receita.result._id;

    const despesa = await request('POST', '/api/financeiro', {
      payload: {
        description: 'Salário equipe',
        type: 'despesa',
        amount: 300,
        category: 'salario',
      },
    });
    expect(despesa.statusCode).toBe(201);
    const despesaId = despesa.result._id;

    const summary = await request('GET', '/api/financeiro/summary');
    expect(summary.statusCode).toBe(200);
    expect(summary.result).toEqual({ totalReceitas: 1000, totalDespesas: 300, saldo: 700 });

    const list = await request('GET', '/api/financeiro?type=receita');
    expect(list.statusCode).toBe(200);
    expect(list.result.some((item) => item._id === receitaId)).toBe(true);
    expect(list.result.some((item) => item._id === despesaId)).toBe(false);

    const byId = await request('GET', `/api/financeiro/${receitaId}`);
    expect(byId.statusCode).toBe(200);
    expect(byId.result.user.email).toBe('admin@teste.com');

    const updated = await request('PUT', `/api/financeiro/${receitaId}`, {
      payload: { notes: 'Recebido via PIX' },
    });
    expect(updated.statusCode).toBe(200);
    expect(updated.result.notes).toBe('Recebido via PIX');

    const invalidType = await request('PUT', `/api/financeiro/${receitaId}`, {
      payload: { type: 'transferencia' },
    });
    expect(invalidType.statusCode).toBe(400);

    const invalidId = await request('GET', '/api/financeiro/nao-e-id');
    expect(invalidId.statusCode).toBe(400);

    expect((await request('DELETE', `/api/financeiro/${receitaId}`)).statusCode).toBe(200);
    expect((await request('DELETE', `/api/financeiro/${despesaId}`)).statusCode).toBe(200);

    const notFound = await request('GET', `/api/financeiro/${receitaId}`);
    expect(notFound.statusCode).toBe(404);
  });

  it('executa CRUD de relatórios e gera relatórios de estoque, vendas e finanças', async () => {
    const missing = await request('POST', '/api/relatorios', {
      payload: { title: 'Sem tipo' },
    });
    expect(missing.statusCode).toBe(400);

    const created = await request('POST', '/api/relatorios', {
      payload: {
        title: 'Relatório mensal',
        description: 'Consolidado do mês',
        type: 'financeiro',
        data: { observacao: 'teste' },
      },
    });
    expect(created.statusCode).toBe(201);
    expect(created.result.title).toBe('Relatório mensal');
    expect(created.result.generatedBy).toBe(userId);
    const reportId = created.result._id;

    const list = await request('GET', '/api/relatorios');
    expect(list.statusCode).toBe(200);
    expect(list.result.some((item) => item._id === reportId)).toBe(true);

    const byId = await request('GET', `/api/relatorios/${reportId}`);
    expect(byId.statusCode).toBe(200);
    expect(byId.result.data.observacao).toBe('teste');

    const invalidId = await request('GET', '/api/relatorios/nao-e-id');
    expect(invalidId.statusCode).toBe(400);

    const item = await request('POST', '/api/estoque', {
      payload: { name: 'Monitor', sku: 'MON-001', quantity: 2, minQuantity: 5, price: 800 },
    });
    expect(item.statusCode).toBe(201);
    const itemId = item.result._id;

    const sale = await request('POST', '/api/vendas', {
      payload: { productId: itemId, quantity: 1, paymentMethod: 'dinheiro' },
    });
    expect(sale.statusCode).toBe(201);
    const saleId = sale.result._id;

    const transaction = await request('POST', '/api/financeiro', {
      payload: { description: 'Receita relatório', type: 'receita', amount: 800, category: 'venda' },
    });
    expect(transaction.statusCode).toBe(201);
    const transactionId = transaction.result._id;

    const stockReport = await request('GET', '/api/relatorios/stock');
    expect(stockReport.statusCode).toBe(200);
    expect(stockReport.result.totalItems).toBeGreaterThanOrEqual(1);
    expect(stockReport.result.items.some((i) => i._id === itemId)).toBe(true);
    expect(stockReport.result.lowStock.some((i) => i._id === itemId)).toBe(true);

    const salesReport = await request('GET', '/api/relatorios/sales');
    expect(salesReport.statusCode).toBe(200);
    expect(salesReport.result.count).toBeGreaterThanOrEqual(1);
    expect(salesReport.result.totalRevenue).toBeGreaterThanOrEqual(800);

    const financialReport = await request('GET', '/api/relatorios/financial');
    expect(financialReport.statusCode).toBe(200);
    expect(financialReport.result.totalReceitas).toBeGreaterThanOrEqual(800);
    expect(financialReport.result.count).toBeGreaterThanOrEqual(1);

    await request('DELETE', `/api/vendas/${saleId}`);
    await request('DELETE', `/api/estoque/${itemId}`);
    await request('DELETE', `/api/financeiro/${transactionId}`);
  });

  it('executa CRUD de usuários sem expor senha e com hash ao atualizar', async () => {
    const missing = await request('POST', '/api/usuarios', {
      payload: { name: 'Sem email' },
    });
    expect(missing.statusCode).toBe(400);

    const created = await request('POST', '/api/usuarios', {
      payload: {
        name: 'Maria Vendas',
        email: 'maria@teste.com',
        password: 'senha123',
        role: 'funcionario',
      },
    });
    expect(created.statusCode).toBe(201);
    expect(created.result.token).toBeTruthy();
    expect(created.result.user.email).toBe('maria@teste.com');
    expect(created.result.user.password).toBeUndefined();
    const newUserId = created.result.user.id;

    const list = await request('GET', '/api/usuarios');
    expect(list.statusCode).toBe(200);
    expect(list.result.every((user) => user.password === undefined)).toBe(true);
    expect(list.result.some((user) => user._id === newUserId)).toBe(true);

    const byId = await request('GET', `/api/usuarios/${newUserId}`);
    expect(byId.statusCode).toBe(200);
    expect(byId.result.password).toBeUndefined();

    const updated = await request('PUT', `/api/usuarios/${newUserId}`, {
      payload: { name: 'Maria Gerente', role: 'gerente', password: 'novaSenha123' },
    });
    expect(updated.statusCode).toBe(200);
    expect(updated.result.name).toBe('Maria Gerente');
    expect(updated.result.role).toBe('gerente');
    expect(updated.result.password).toBeUndefined();

    const oldLogin = await request('POST', '/api/auth/login', {
      authToken: null,
      payload: { email: 'maria@teste.com', password: 'senha123' },
    });
    expect(oldLogin.statusCode).toBe(401);

    const newLogin = await request('POST', '/api/auth/login', {
      authToken: null,
      payload: { email: 'maria@teste.com', password: 'novaSenha123' },
    });
    expect(newLogin.statusCode).toBe(200);

    const duplicate = await request('POST', '/api/usuarios', {
      payload: { name: 'Outra Maria', email: 'maria@teste.com', password: 'senha123' },
    });
    expect(duplicate.statusCode).toBe(400);

    const invalidId = await request('GET', '/api/usuarios/nao-e-id');
    expect(invalidId.statusCode).toBe(400);

    const removed = await request('DELETE', `/api/usuarios/${newUserId}`);
    expect(removed.statusCode).toBe(200);

    const notFound = await request('GET', `/api/usuarios/${newUserId}`);
    expect(notFound.statusCode).toBe(404);
  });
});
