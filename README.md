# Sistema de Gestão Empresarial (ERP) - Projeto 1

## Descrição
Sistema completo para gestão empresarial com módulos de **Estoque, Vendas, Financeiro e Relatórios**.

## Tecnologias
- **Frontend:** React 18 + Bootstrap 5
- **Backend:** Node.js + Express + MongoDB (Mongoose)
- **API:** RESTful com JWT
- **Testes:** Jest + Supertest

## Estrutura do Projeto
```
backend/
  ├── src/
  │   ├── controllers/
  │   ├── models/
  │   ├── routes/
  │   ├── middleware/
  │   └── server.js
  ├── tests/
  └── config/
frontend/
  ├── src/
  └── public/
docs/
```

## Instruções Rápidas

### Backend
```bash
cd backend
npm install
npm run dev      # Start no localhost:5000
```

### Frontend
```bash
cd frontend
npm install
npm start       # Start no localhost:3000
```

### Acesse o Dashboard
Abra `http://localhost:3000/dashboard` com token obtido em `/login`.

## Módulos
- [Estoque](#estoque) - Gerenciamento de produtos
- [Vendas](#vendas) - Processamento de vendas
- [Financeiro](#financeiro) - Receitas, despesas e fluxo de caixa
- [Relatórios](#relatorios) - Indicadores e gráficos

## README
Este é o arquivo README profissional com imagens e instruções.

---

*Projeto 1/15*