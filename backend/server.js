require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const mongoose = require('mongoose');
const { getJwtSecret } = require('./src/utils/jwtSecret');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(helmet());
app.use(cors());
if (process.env.NODE_ENV !== 'test') {
  app.use(morgan('dev'));
}
app.use(express.json());

app.get('/api/health', (req, res) =>
  res.json({ status: 'online', service: 'ERP', timestamp: new Date().toISOString() })
);
app.use('/api/auth', require('./src/routes/auth'));
app.use('/api/estoque', require('./src/routes/estoque'));
app.use('/api/vendas', require('./src/routes/vendas'));
app.use('/api/financeiro', require('./src/routes/financeiro'));
app.use('/api/relatorios', require('./src/routes/relatorios'));
app.use('/api/usuarios', require('./src/routes/usuarios'));

async function connectDb(uri = process.env.MONGO_URI || 'mongodb://localhost:27017/erp_db') {
  await mongoose.connect(uri);
  return mongoose.connection;
}

async function start() {
  getJwtSecret();
  await connectDb();
  return app.listen(PORT, () => console.log(`Servidor rodando na porta ${PORT}`));
}

if (require.main === module) {
  start().catch((error) => {
    console.error('Falha ao iniciar servidor:', error.message);
    process.exit(1);
  });
}

module.exports = { app, connectDb, start };
