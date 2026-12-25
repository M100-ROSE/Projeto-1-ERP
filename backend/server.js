const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
const app = express();
const PORT = process.env.PORT || 5000;
app.use(helmet()); app.use(cors()); app.use(morgan('dev')); app.use(express.json());
app.get('/api/health', (req, res) => res.json({ status: 'online', service: 'ERP', timestamp: new Date().toISOString() }));
app.use('/api/clientes', require('./src/routes/clientes'));
if (require.main === module) {
  app.listen(PORT, () => console.log(`Servidor rodando na porta ${PORT}`));
}
module.exports = app;