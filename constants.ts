
import { Company, TaxRegime, User, UserRole, JournalEntry, ChatMessage, CfopEntry, Asset, FeeContract, OfficeTransaction, Employee, InstallmentPlan, InstallmentItem, TaxDebt, ActiveDebt, ProductSKU, CostCenter } from "./types";

export const MOCK_USERS: User[] = [
  { 
    id: '1', 
    name: 'Misael Admin', 
    cpf: 'misael', 
    mobile: '11999999999', 
    role: UserRole.ADMIN, 
    password: '123',
    isBlocked: false,
    position: 'Contador Chefe',
    avatar: 'https://ui-avatars.com/api/?name=Misael+Admin&background=c5a059&color=fff'
  },
  { 
    id: '2', 
    name: 'Administrador Master', 
    cpf: '000.000.000-00', 
    mobile: '11888888888', 
    role: UserRole.ADMIN, 
    password: '123456',
    isBlocked: false,
    position: 'Sócio',
    avatar: 'https://ui-avatars.com/api/?name=Admin+Master&background=0f172a&color=fff'
  },
  { 
    id: '3', 
    name: 'Operador Restrito', 
    cpf: '111.111.111-11', 
    mobile: '11777777777', 
    role: UserRole.USER, 
    password: '123456',
    isBlocked: false,
    position: 'Analista Fiscal',
    avatar: 'https://ui-avatars.com/api/?name=Operador+Restrito&background=3b82f6&color=fff'
  },
];

export const MOCK_COMPANIES: Company[] = [
  { 
    id: '1', 
    name: 'Tech Solutions Consultoria LTDA', 
    fantasyName: 'Tech Solutions',
    cnpj: '12.345.678/0001-90', 
    ie: '123.456.789.111', 
    im: '98765-0',
    regime: TaxRegime.SIMPLES, 
    cnae: '6201-5/00',
    isActive: true,
    rbt12: 1800000, 
    rba: 1500000,
    rbaa: 1400000,
    rat: 0,
    fap: 0
  },
  { 
    id: '2', 
    name: 'Comércio de Alimentos Bairro LTDA', 
    fantasyName: 'Mercadinho do Bairro',
    cnpj: '98.765.432/0001-10', 
    ie: '987.654.321.222', 
    im: '12345-6',
    regime: TaxRegime.LUCRO_PRESUMIDO, 
    cnae: '4711-3/02',
    isActive: true,
    rbt12: 360000, 
    rba: 100000,
    rbaa: 300000,
    rat: 2.0, 
    fap: 1.0 
  },
];

export const MOCK_EMPLOYEES: Employee[] = [
  {
    id: '1',
    companyId: '1',
    name: 'João da Silva',
    cpf: '123.456.789-00',
    rg: '12.345.678-9',
    pis: '123.45678.90-1',
    voterTitle: '123456789012',
    birthDate: '1990-01-01',
    admissionDate: '2023-01-15',
    address: 'Rua das Flores, 123',
    salary: 3000,
    position: 'Desenvolvedor Junior',
    dependents: 0,
    isApprentice: false,
    bankInfo: { bankName: 'Banco do Brasil', agency: '1234', account: '12345-6', type: 'CORRENTE' }
  },
  {
    id: '2',
    companyId: '2',
    name: 'Maria Oliveira',
    cpf: '987.654.321-00',
    rg: '98.765.432-1',
    pis: '987.65432.10-9',
    voterTitle: '987654321098',
    birthDate: '1985-05-20',
    admissionDate: '2022-03-10',
    address: 'Av. Principal, 500',
    salary: 1800,
    position: 'Caixa',
    dependents: 2,
    isApprentice: false,
    bankInfo: { bankName: 'Caixa', agency: '4321', account: '54321-0', type: 'POUPANCA' }
  }
];

// --- DEBT MOCKS ---
export const MOCK_PLANS: InstallmentPlan[] = [
  { id: 'p1', companyId: '1', taxType: 'Simples Nacional', agency: 'RFB', totalValue: 12000, installmentsCount: 12, startDate: '2024-01-20', status: 'ATIVO', processNumber: '100100/2024' },
  { id: 'p2', companyId: '2', taxType: 'ICMS', agency: 'SEFAZ', totalValue: 24000, installmentsCount: 24, startDate: '2023-06-15', status: 'ATIVO', processNumber: 'SEFAZ-001' }
];

export const MOCK_INSTALLMENTS: InstallmentItem[] = [
  { id: 'i1', planId: 'p1', number: 1, dueDate: '2024-01-20', originalValue: 1000, updatedValue: 1000, status: 'PAGO', paidDate: '2024-01-19' },
  { id: 'i2', planId: 'p1', number: 2, dueDate: '2024-02-20', originalValue: 1000, updatedValue: 1010, status: 'PAGO', paidDate: '2024-02-20' },
  { id: 'i3', planId: 'p1', number: 3, dueDate: '2024-03-20', originalValue: 1000, updatedValue: 1015, status: 'VENCIDO' },
  { id: 'i4', planId: 'p1', number: 4, dueDate: '2024-04-20', originalValue: 1000, updatedValue: 1000, status: 'A_VENCER' },
  { id: 'i5', planId: 'p1', number: 5, dueDate: '2024-05-20', originalValue: 1000, updatedValue: 1000, status: 'A_VENCER' },
];

export const MOCK_OPEN_DEBTS: TaxDebt[] = [
  { id: 'd1', companyId: '1', origin: 'Falta de Pagamento', nature: 'Principal + Multa', value: 1500.00, dueDate: '2024-02-20', blocksCND: true, status: 'ABERTO' },
  { id: 'd2', companyId: '2', origin: 'Diferença Alíquota', nature: 'Principal', value: 320.00, dueDate: '2024-03-10', blocksCND: false, status: 'ABERTO' }
];

export const MOCK_ACTIVE_DEBTS: ActiveDebt[] = [
  { id: 'a1', companyId: '2', cdaNumber: 'CDA-2022-098', value: 50000, agency: 'PGFN', status: 'EXECUCAO', observations: 'Aguardando decisão de embargos.' }
];

export const ICMS_MODAL_PIAUI = 0.225; // 22.50%

// IRRF Table 2024 (Monthly)
export const IRRF_TABLE_2024 = [
  { limit: 2259.20, rate: 0, deduction: 0 },
  { limit: 2826.65, rate: 0.075, deduction: 169.44 },
  { limit: 3751.05, rate: 0.15, deduction: 381.44 },
  { limit: 4664.68, rate: 0.225, deduction: 662.77 },
  { limit: 9999999, rate: 0.275, deduction: 896.00 },
];
export const IRRF_DEDUCTION_PER_DEPENDENT = 189.59;
export const MINIMUM_WAGE_2024 = 1412.00;

// Mock Accounting Entries
export const MOCK_JOURNAL_ENTRIES: JournalEntry[] = [
  { id: '1', date: '2024-05-10T08:00', description: 'Venda de Mercadorias à Vista', value: 15000.00, type: 'C', accountCode: '3.1.1.01' },
  { id: '2', date: '2024-05-10T08:00', description: 'Entrada no Caixa', value: 15000.00, type: 'D', accountCode: '1.1.1.01' },
  { id: '3', date: '2024-05-15T14:30', description: 'Pagamento Fornecedores', value: 5000.00, type: 'D', accountCode: '2.1.2.01' },
  { id: '4', date: '2024-05-15T14:30', description: 'Saída Banco Brasil', value: 5000.00, type: 'C', accountCode: '1.1.1.02' },
];

export const MOCK_ASSETS: Asset[] = [
  { id: '1', code: 'V-001', description: 'Caminhão Entrega Volvo', acquisitionDate: '2023-01-15', value: 250000, residualValue: 20000, depreciationRate: 20, accumulatedDepreciation: 50000, costCenter: 'Logística', status: 'ATIVO', ciapEligible: true, group: 'Veículos' },
  { id: '2', code: 'TI-055', description: 'Servidor Dell PowerEdge', acquisitionDate: '2023-06-01', value: 35000, residualValue: 0, depreciationRate: 20, accumulatedDepreciation: 7000, costCenter: 'TI', status: 'ATIVO', ciapEligible: false, group: 'Equipamentos Informática' },
  { id: '3', code: 'MQ-010', description: 'Empilhadeira Elétrica', acquisitionDate: '2022-05-20', value: 85000, residualValue: 5000, depreciationRate: 10, accumulatedDepreciation: 17000, costCenter: 'Estoque', status: 'ATIVO', ciapEligible: true, group: 'Máquinas' },
];

export const MOCK_FEE_CONTRACTS: FeeContract[] = [
  { id: '1', companyId: '1', companyName: 'Tech Solutions', monthlyValue: 1200.00, dueDateDay: 10, lastReadjustment: '2023-05-01', status: 'ATIVO', pendingMonths: 0 },
  { id: '2', companyId: '2', companyName: 'Mercadinho do Bairro', monthlyValue: 800.00, dueDateDay: 15, lastReadjustment: '2023-01-01', status: 'INADIMPLENTE', pendingMonths: 2 },
  { id: '3', companyId: '99', companyName: 'Padaria Central', monthlyValue: 650.00, dueDateDay: 10, lastReadjustment: '2023-02-01', status: 'ATIVO', pendingMonths: 0 },
];

export const MOCK_OFFICE_TRANSACTIONS: OfficeTransaction[] = [
  { id: '1', date: '2024-05-01', description: 'Aluguel do Escritório', category: 'Despesas Fixas', value: 2500.00, type: 'DESPESA', status: 'PENDENTE' },
  { id: '2', date: '2024-05-05', description: 'Honorários Tech Solutions', category: 'Receita Honorários', value: 1200.00, type: 'RECEITA', status: 'PAGO' },
  { id: '3', date: '2024-05-05', description: 'Conta de Energia', category: 'Utilidades', value: 450.00, type: 'DESPESA', status: 'PAGO' },
  { id: '4', date: '2024-05-10', description: 'Licença Software Contábil', category: 'Software', value: 800.00, type: 'DESPESA', status: 'PENDENTE' },
];

// --- FINANCIAL MOCKS (DRE & SKUs) ---
export const MOCK_SKUS: ProductSKU[] = [
  { id: 's1', companyId: '1', code: 'PRD-001', name: 'Licença Software (Anual)', salePrice: 1500.00, costPrice: 200.00, taxRate: 10.5, salesVolume: 50, revenueAccount: '3.1.1.01', costAccount: '4.1.1.01' },
  { id: 's2', companyId: '1', code: 'SRV-002', name: 'Consultoria Hora', salePrice: 350.00, costPrice: 120.00, taxRate: 16.33, salesVolume: 120, revenueAccount: '3.1.1.02', costAccount: '4.1.1.02' },
  { id: 's3', companyId: '2', code: 'ALM-055', name: 'Arroz 5kg (Pacote)', salePrice: 28.90, costPrice: 24.50, taxRate: 7.0, salesVolume: 500, revenueAccount: '3.1.2.01', costAccount: '4.1.2.01' }, // Margem Baixa
  { id: 's4', companyId: '2', code: 'BEB-010', name: 'Refrigerante 2L', salePrice: 10.00, costPrice: 4.50, taxRate: 18.0, salesVolume: 1000, revenueAccount: '3.1.2.02', costAccount: '4.1.2.02' }, // Margem Alta
  { id: 's5', companyId: '2', code: 'ALM-099', name: 'Produto Promocional (Perda)', salePrice: 15.00, costPrice: 16.00, taxRate: 12.0, salesVolume: 100, revenueAccount: '3.1.2.01', costAccount: '4.1.2.01' }, // Margem Negativa
];

export const MOCK_COST_CENTERS: CostCenter[] = [
  { id: 'cc1', name: 'Vendas / Comercial', type: 'DESPESA_VARIAVEL', budget: 15000, actual: 12500 },
  { id: 'cc2', name: 'Administrativo / Matriz', type: 'DESPESA_FIXA', budget: 40000, actual: 42000 },
  { id: 'cc3', name: 'Operação / Produção', type: 'DESPESA_FIXA', budget: 60000, actual: 58000 },
];

export const MOCK_FIXED_COSTS = 85000; // Despesas Fixas Totais para cálculo de Ponto de Equilíbrio

// Simples Nacional Tables (2024 Reference)
export const SIMPLES_DATA = {
  ANEXO_I: [ // Comércio
    { limit: 180000, rate: 0.04, deduction: 0 },
    { limit: 360000, rate: 0.073, deduction: 5940 },
    { limit: 720000, rate: 0.095, deduction: 13860 },
    { limit: 1800000, rate: 0.107, deduction: 22500 },
    { limit: 3600000, rate: 0.143, deduction: 87300 },
    { limit: 4800000, rate: 0.19, deduction: 378000 },
  ],
  ANEXO_II: [ // Indústria
    { limit: 180000, rate: 0.045, deduction: 0 },
    { limit: 360000, rate: 0.078, deduction: 5940 },
    { limit: 720000, rate: 0.1, deduction: 13860 },
    { limit: 1800000, rate: 0.112, deduction: 22500 },
    { limit: 3600000, rate: 0.147, deduction: 85500 },
    { limit: 4800000, rate: 0.30, deduction: 720000 },
  ],
  ANEXO_III: [ // Serviços (Factor R permitted)
    { limit: 180000, rate: 0.06, deduction: 0 },
    { limit: 360000, rate: 0.112, deduction: 9360 },
    { limit: 720000, rate: 0.135, deduction: 17640 },
    { limit: 1800000, rate: 0.16, deduction: 35640 },
    { limit: 3600000, rate: 0.21, deduction: 125640 },
    { limit: 4800000, rate: 0.33, deduction: 648000 },
  ],
  ANEXO_V: [ // Serviços (Factor R target)
    { limit: 180000, rate: 0.155, deduction: 0 },
    { limit: 360000, rate: 0.18, deduction: 4500 },
    { limit: 720000, rate: 0.195, deduction: 9900 },
    { limit: 1800000, rate: 0.205, deduction: 17100 },
    { limit: 3600000, rate: 0.23, deduction: 62100 },
    { limit: 4800000, rate: 0.305, deduction: 540000 },
  ]
};

// Mock Messages
export const MOCK_CHAT_MESSAGES: ChatMessage[] = [
  {
    id: 'm1',
    companyId: '1',
    senderId: '3', // User
    senderName: 'Operador Tech',
    text: 'Bom dia! Poderiam me enviar o DAS deste mês?',
    timestamp: new Date(Date.now() - 86400000).toISOString(),
    isRead: true,
    isAdmin: false
  },
  {
    id: 'm2',
    companyId: '1',
    senderId: '1', // Admin
    senderName: 'Misael Admin',
    text: 'Bom dia! Segue em anexo a guia.',
    attachment: 'DAS_05_2024.pdf',
    timestamp: new Date(Date.now() - 86000000).toISOString(),
    isRead: true,
    isAdmin: true
  },
  {
    id: 'm3',
    companyId: '2',
    senderId: '3', // User for Company 2 (simulated)
    senderName: 'Dono do Mercado',
    text: 'Olá, preciso tirar uma dúvida sobre a folha de pagamento.',
    timestamp: new Date(Date.now() - 3600000).toISOString(),
    isRead: false, // Unread for Admin
    isAdmin: false
  },
];

// DATASETS FOR FISCAL MODULE
export const DEFAULT_CFOPS: CfopEntry[] = [
  { code: '1102', desc: 'Compra para comercialização' },
  { code: '1101', desc: 'Compra para industrialização' },
  { code: '1556', desc: 'Compra de material para uso ou consumo' },
  { code: '2102', desc: 'Compra para comercialização (Interestadual)' },
  { code: '5102', desc: 'Venda de mercadoria adquirida ou recebida de terceiros' },
  { code: '5405', desc: 'Venda de mercadoria adquirida de terceiros c/ ST' },
  { code: '5933', desc: 'Prestação de serviço tributado pelo ISSQN' },
  { code: '6102', desc: 'Venda de mercadoria (Interestadual)' },
];

export const REVENUE_CODES = {
  FEDERAL: [
    { code: '2089', desc: 'IRPJ - Lucro Presumido' },
    { code: '2372', desc: 'CSLL - Lucro Presumido' },
    { code: '8109', desc: 'PIS - Faturamento' },
    { code: '2172', desc: 'COFINS - Faturamento' },
    { code: '5952', desc: 'PIS/COFINS/CSLL - Retenção' },
    { code: '0561', desc: 'IRRF - Rendimentos do Trabalho' },
    { code: '3373', desc: 'IRPJ - Lucro Real Trimestral' },
    { code: '6012', desc: 'CSLL - Lucro Real Trimestral' },
  ],
  ESTADUAL: [
    { code: '046-2', desc: 'ICMS Normal (PI)' },
    { code: '115-0', desc: 'ICMS Diferencial de Alíquota' },
    { code: '013-0', desc: 'ICMS Antecipação' },
    { code: '112-5', desc: 'ICMS Substituição Tributária' },
  ],
  SIMPLES: [
    { code: 'DAS', desc: 'Documento de Arrecadação do Simples Nacional' }
  ]
};
