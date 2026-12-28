require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const app = express();
const PORT = process.env.PORT || 5000;
app.use(helmet()); app.use(cors()); app.use(morgan('dev')); app.use(express.json());
app.get('/api/health', (req, res) => res.json({ status: 'online', service: 'ERP', timestamp: new Date().toISOString() }));
app.use('/api/auth', require('./src/routes/auth'));
app.use('/api/estoque', require('./src/routes/estoque'));
app.use('/api/vendas', require('./src/routes/vendas'));
app.use('/api/financeiro', require('./src/routes/financeiro'));
app.use('/api/relatorios', require('./src/routes/relatorios'));
app.use('/api/usuarios', require('./src/routes/usuarios'));
if (require.main === module) {
  app.listen(PORT, () => console.log(`Servidor rodando na porta ${PORT}`));
}
module.exports = app;