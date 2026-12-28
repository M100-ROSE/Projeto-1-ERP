const config = {
  appName: "ERP",
  description: "ERP — estoque, vendas, financeiro, relatórios e usuários.",
  tagline: "Gestão empresarial",
  resource: {
    route: "/estoque",
    listPath: "/api/estoque",
    label: "Estoque",
    subtitle: "Itens em estoque",
    fields: [
      { name: "name", label: "Nome", required: true },
      { name: "sku", label: "SKU", required: true },
      { name: "quantity", label: "Quantidade", type: "number" },
      { name: "minQuantity", label: "Estoque mínimo", type: "number" },
      {
        name: "category",
        label: "Categoria",
        type: "select",
        options: ["eletronico", "moveis", "alimentos", "vestuario", "oficina", "outros"],
        default: "outros"
      },
      { name: "price", label: "Preço (R$)", type: "number" },
      { name: "supplier", label: "Fornecedor" },
      {
        name: "status",
        label: "Status",
        type: "select",
        options: ["ativo", "inativo", "esgotado"],
        default: "ativo"
      }
    ],
    columns: [
      { key: "name", label: "Nome" },
      { key: "sku", label: "SKU" },
      { key: "quantity", label: "Quantidade" },
      { key: "price", label: "Preço" },
      { key: "status", label: "Status" }
    ]
  },
  dashboardCards: [
    { label: "Módulos", value: "5", hint: "Estoque, vendas, financeiro, relatórios e usuários" },
    { label: "Diferencial", value: "Express", hint: "API REST com autenticação JWT" }
  ]
};
export default config;
