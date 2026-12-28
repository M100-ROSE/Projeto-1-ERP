# ERP - Projeto 1

API REST em **Express** + **MongoDB (Mongoose)** para gerenciar estoque, vendas, financeiro, relatórios e usuários, com autenticação JWT. O frontend React permite login, dashboard e CRUD de itens de estoque.

Não há módulo de clientes, cálculo de impostos, emissão de notas fiscais nem relatórios em PDF nesta versão.

## Tecnologias

- **Frontend:** React 18, React Router, Axios, CSS próprio
- **Backend:** Node.js 18+, Express, Helmet, CORS, Mongoose
- **Banco:** MongoDB
- **Autenticação:** JWT (`jsonwebtoken`) e hash com `bcryptjs`
- **Testes:** Jest (estruturais e de integração com MongoDB)

## Estrutura

```
backend/
  server.js                 # app Express, rotas e conexão MongoDB
  src/
    controllers/
    middleware/auth.js
    models/
    routes/
    utils/
  tests/
    estoque.test.js
    sales.test.js
    erp.test.js
frontend/
  src/
    config.js
    pages/
    services/
  public/
```

## Configuração

### Backend

```bash
cd backend
npm install
cp .env.example .env
npm start        # ou npm run dev
```

Variáveis de ambiente:

| Variável | Obrigatória | Descrição |
| --- | --- | --- |
| `JWT_SECRET` | Sim | Segredo para assinar/validar tokens JWT. O servidor não inicia sem ela. |
| `MONGO_URI` | Recomendada | URI do MongoDB. Padrão: `mongodb://localhost:27017/erp_db`. |
| `PORT` | Não | Porta HTTP do backend. Padrão: `5000`. |

O backend precisa de um MongoDB acessível. Exemplo com Docker:

```bash
docker run -d --name erp-mongo -p 27017:27017 mongo:7
```

### Frontend

```bash
cd frontend
npm install
npm start        # http://localhost:3000
```

O frontend usa `REACT_APP_API_URL` (padrão `http://localhost:5000`). A tela de login autentica em `/api/auth/login`; o usuário pode ser criado via `POST /api/auth/register`. A rota `/estoque` lista, cria, edita e remove itens usando `/api/estoque`.

## API

Exceto `/api/health` e `/api/auth/*`, todas as rotas exigem `Authorization: Bearer <token>` e retornam `401` com `{ "error": "..." }` quando o token falta ou é inválido.

### Autenticação

| Método | Rota | Descrição |
| --- | --- | --- |
| `GET` | `/api/health` | Verifica se o servidor está online. |
| `POST` | `/api/auth/register` | Cria usuário (`name`, `email`, `password`, `role` opcional: `admin`, `gerente`, `funcionario`, `cliente`). Retorna `201` com token e usuário sem senha. |
| `POST` | `/api/auth/login` | Autentica com `email` e `password`. Retorna `200` com token JWT (validade de 1h) e usuário. |

### Estoque (`Inventory`)

Campos: `name` e `sku` (obrigatórios; `sku` único), `quantity` (padrão `0`), `minQuantity` (padrão `5`), `maxQuantity` (padrão `100`), `unit` (padrão `un`), `category` (`eletronico`, `moveis`, `alimentos`, `vestuario`, `oficina`, `outros`; padrão `outros`), `price`, `supplier`, `status` (`ativo`, `inativo`, `esgotado`; padrão `ativo`).

| Método | Rota | Descrição |
| --- | --- | --- |
| `GET` | `/api/estoque` | Lista itens; aceita `?category=` e `?lowStock=true`. |
| `GET` | `/api/estoque/{id}` | Busca item por ID. |
| `POST` | `/api/estoque` | Cria item. |
| `PUT` | `/api/estoque/{id}` | Atualiza item. |
| `DELETE` | `/api/estoque/{id}` | Remove item. |
| `PUT` | `/api/estoque/{id}/stock` | Define a quantidade (`{ "quantity": 10 }`, número não negativo). |

### Vendas (`Sale`)

Campos: `product` (`productId` na criação), `quantity` (inteiro >= 1), `totalPrice` (calculado como `produto.price * quantity`), `paymentMethod` (`dinheiro`, `cartao`, `pix`, `boleto`, `credito`), `customer` (usuário do token), `notes`, `status` (`pendente`, `pago`, `cancelado`, `entregue`; criado como `pendente`). A criação desconta a quantidade do estoque.

| Método | Rota | Descrição |
| --- | --- | --- |
| `GET` | `/api/vendas` | Lista vendas com produto e cliente populados. |
| `GET` | `/api/vendas/{id}` | Busca venda por ID. |
| `POST` | `/api/vendas` | Cria venda (`productId`, `quantity` e `paymentMethod` obrigatórios). |
| `PUT` | `/api/vendas/{id}` | Atualiza `status`, `paymentMethod` e/ou `notes`. |
| `DELETE` | `/api/vendas/{id}` | Remove venda (não devolve estoque). |

### Financeiro (`Transaction`)

Campos: `description`, `type` (`receita`, `despesa`) e `amount` (obrigatórios, valor >= 0), `category` (`venda`, `compra`, `salario`, `aluguel`, `servicos`, `outros`, `receita-venda`), `date`, `notes`, `user` (usuário do token).

| Método | Rota | Descrição |
| --- | --- | --- |
| `GET` | `/api/financeiro` | Lista transações; aceita `?type=`, `?category=`, `?startDate=` e `?endDate=`. |
| `GET` | `/api/financeiro/{id}` | Busca transação por ID. |
| `POST` | `/api/financeiro` | Cria transação. |
| `PUT` | `/api/financeiro/{id}` | Atualiza transação. |
| `DELETE` | `/api/financeiro/{id}` | Remove transação. |
| `GET` | `/api/financeiro/summary` | Retorna `totalReceitas`, `totalDespesas` e `saldo`; aceita `?startDate=` e `?endDate=`. |

### Relatórios (`Report`)

Campos: `title` e `type` (`financeiro`, `estoque`, `vendas`, `usuario`) obrigatórios, `description`, `data` (objeto livre), `generatedBy` (usuário do token), `generatedAt`.

| Método | Rota | Descrição |
| --- | --- | --- |
| `GET` | `/api/relatorios` | Lista relatórios salvos. |
| `GET` | `/api/relatorios/{id}` | Busca relatório por ID. |
| `POST` | `/api/relatorios` | Salva um relatório. |
| `GET` | `/api/relatorios/stock` | Gera relatório de estoque em tempo real (`totalItems`, `items`, `lowStock`, `totalQuantity`). |
| `GET` | `/api/relatorios/sales` | Gera relatório de vendas (`sales`, `totalRevenue`, `totalQuantity`, `count`); aceita `?startDate=` e `?endDate=`. |
| `GET` | `/api/relatorios/financial` | Gera relatório financeiro (`transactions`, `totalReceitas`, `totalDespesas`, `saldo`, `count`); aceita `?startDate=` e `?endDate=`. |

Não existem rotas de atualização ou remoção de relatórios salvos.

### Usuários (`User`)

Rotas protegidas por token (sem autorização por perfil). A senha nunca é retornada; ao atualizar, uma nova senha é armazenada com hash bcrypt.

| Método | Rota | Descrição |
| --- | --- | --- |
| `GET` | `/api/usuarios` | Lista usuários sem senha. |
| `GET` | `/api/usuarios/{id}` | Busca usuário por ID sem senha. |
| `POST` | `/api/usuarios` | Cria usuário (`name`, `email`, `password`, `role` opcional) e retorna token + usuário. |
| `PUT` | `/api/usuarios/{id}` | Atualiza `name`, `email`, `role` e/ou `password` (com hash). |
| `DELETE` | `/api/usuarios/{id}` | Remove usuário. |

## Testes

```bash
cd backend
npm test
```

- Sem `MONGO_URI`, executam os testes estruturais existentes (models/controllers/rotas Express e exportação do servidor).
- Com `MONGO_URI`, executam também os testes de integração da API Express contra MongoDB: health/autenticação, CRUD de estoque, vendas (com baixa de estoque), financeiro (com resumo), relatórios (incluindo os três relatórios gerados) e usuários (com hash de senha).

Exemplo:

```bash
MONGO_URI=mongodb://127.0.0.1:27017/erp_test npm test
```

No PowerShell:

```powershell
$env:MONGO_URI="mongodb://127.0.0.1:27017/erp_test"; npm test
```

Build do frontend:

```bash
cd frontend
npm run build
```

## Limitações conhecidas

- Não há módulo de clientes, cálculo de impostos, notas fiscais ou relatórios em PDF.
- O frontend cobre login, dashboard e CRUD de estoque; vendas, financeiro, relatórios e usuários são acessíveis apenas pela API.
- Não há tela de cadastro de usuário no frontend (use `POST /api/auth/register`).
- O `role` do usuário é armazenado no token, mas não há autorização por perfil nas rotas.
- Excluir uma venda não devolve os itens ao estoque; alterar a quantidade de uma venda não é permitido pela API.
