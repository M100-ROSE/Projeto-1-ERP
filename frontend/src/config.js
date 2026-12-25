const config = {
  appName: "ERP",
  description: "ERP — clientes, produtos, faturamento com cálculo de imposto.",
  tagline: "Gestão empresarial",
  resource: {
    route: "/clientes",
    listPath: "/api/clientes",
    label: "Clientes",
    subtitle: "Cadastro de clientes",
    fields: [
      { name: "nome", label: "Nome", required: true },
      { name: "email", label: "E-mail", required: true },
      { name: "documento", label: "CPF/CNPJ", required: true },
      { name: "cidade", label: "Cidade" }
    ],
    columns: [
      { key: "nome", label: "Nome" },
      { key: "email", label: "E-mail" },
      { key: "documento", label: "CPF/CNPJ" },
      { key: "cidade", label: "Cidade" }
    ],
    cards: [
      { label: "Módulos", value: "4", hint: "Clientes, produtos, vendas, financeiro" },
      { label: "Diferencial", value: "Impostos", hint: "cálculo automático de imposto" }
    ]
  }
};
export default config;