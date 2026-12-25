const config = {
  "appName": "ERP",
  "description": "Sistema de Gestão Empresarial — estoque, vendas, financeiro e relatórios.",
  "tagline": "Gestão empresarial",
  "resource": {
    "route": "/estoque",
    "listPath": "/api/estoque",
    "label": "Estoque",
    "subtitle": "Itens cadastrados no estoque",
    "fields": [
      {
        "name": "name",
        "label": "Nome",
        "required": true
      },
      {
        "name": "sku",
        "label": "SKU",
        "required": true
      },
      {
        "name": "quantity",
        "label": "Quantidade",
        "type": "number"
      },
      {
        "name": "price",
        "label": "Preço (R$)",
        "type": "number"
      },
      {
        "name": "category",
        "label": "Categoria",
        "type": "select",
        "options": [
          "eletronico",
          "moveis",
          "alimentos",
          "vestuario",
          "oficina",
          "outros"
        ]
      }
    ],
    "columns": [
      {
        "key": "name",
        "label": "Nome"
      },
      {
        "key": "sku",
        "label": "SKU"
      },
      {
        "key": "quantity",
        "label": "Quantidade"
      },
      {
        "key": "price",
        "label": "Preço"
      },
      {
        "key": "category",
        "label": "Categoria"
      }
    ]
  },
  "dashboardCards": [
    {
      "label": "Módulos",
      "value": "4",
      "hint": "Estoque, vendas, financeiro, relatórios"
    },
    {
      "label": "API",
      "value": "REST",
      "hint": "JWT + MongoDB"
    }
  ]
};

export default config;
