
export enum UserRole {
  ADMIN = 'ADMIN',
  USER = 'USER'
}

export enum TaxRegime {
  SIMPLES = 'SIMPLES',
  LUCRO_PRESUMIDO = 'LUCRO_PRESUMIDO',
  LUCRO_REAL = 'LUCRO_REAL'
}

export interface User {
  id: string;
  name: string;
  cpf: string; // Used for CPF login or Username
  mobile?: string; // For password recovery
  role: UserRole;
  password?: string; // For mock auth
  avatar?: string; // Base64 data URL
  isBlocked?: boolean; // Access control
  position?: string; // Job title
}

export interface Company {
  id: string;
  name: string; // Razão Social
  fantasyName?: string; // Nome Fantasia
  cnpj: string;
  ie?: string; 
  im?: string; // Inscrição Municipal
  regime: TaxRegime;
  cnae: string;
  isActive: boolean; // Control License Access
  tipoVinculo?: 'isolada' | 'matriz' | 'filial';
  matrizId?: string; // If filial
  recolhimentoDas?: 'unificado' | 'fracionado';
  // Simples Nacional Context
  rbt12: number; // Receita Bruta Total 12 meses anteriores
  rba: number;   // Receita Bruta Acumulada ano corrente
  rbaa: number;  // Receita Bruta Acumulada ano anterior
  // Lucro Presumido/Real Context (Patronal)
  rat?: number; // Risco Ambiental do Trabalho (1, 2 or 3%)
  fap?: number; // Fator Acidentário de Prevenção (0.5 to 2.0)
  ownerId?: string; // App user owner ID
}

export interface Employee {
  id: string;
  companyId: string; // Foreign Key to Company
  name: string;
  cpf: string;
  rg?: string;
  pis?: string; // Mandatory
  voterTitle?: string; // Mandatory (Título de Eleitor)
  birthDate?: string;
  admissionDate?: string;
  address?: string;
  bankInfo?: {
    bankName: string;
    agency: string;
    account: string;
    type: 'CORRENTE' | 'POUPANCA';
  };
  salary: number; // Salário Contratual
  position: string;
  dependents: number;
  isApprentice: boolean;
  status?: 'ATIVO' | 'INATIVO' | 'FERIAS' | 'DEMITIDO';
  terminationDate?: string;
  terminationReason?: string;
  filialId?: string;
}

export interface FiscalCalculation {
  base: number;
  credit: number;
  type: 'MERCADORIA' | 'DIFAL' | 'ANTECIPACAO';
  result: number;
  details: string;
}

export interface JournalEntry {
  id: string;
  date: string; // ISO format YYYY-MM-DDTHH:mm
  competencia?: string; // Formato MM/YYYY
  description: string;
  value: number;
  type: 'D' | 'C'; // Débito ou Crédito
  accountCode: string; // Plano de contas
  contaCredito?: string; // Para partida dobrada condensada
  contaDebito?: string;
}

export interface ParsedNFe {
    id: string;
    chave: string;
    dataEmissao: string;
    mod: string;
    cfop: string;
    emitente?: string;
    destinatario?: string;
    vNF: number;
    vProd: number;
    vFrete: number;
    vSeg: number;
    vDesc: number;
    vOutro: number;
    vII: number;
    vIPI: number;
    vIPIDev: number;
    vPIS: number;
    vCOFINS: number;
    vICMS: number;
    vBC: number;
    vBCST: number;
    vST: number;
    vFCP: number;
    vFCPST: number;
    vTotTrib: number;
    csosn: string;
    cStat: string;
    status: string;
    isSaida: boolean;
    isDevolucao: boolean;
    isCancelled: boolean;
    xmlText: string;
    // Classification fields
    incluirBaseDAS?: boolean;
    valorBaseDAS?: number;
    tipoOperacao?: 'revenda' | 'producao_propria' | 'servico' | 'st_monofasico' | 'ativo_imobilizado' | 'uso_consumo' | 'transferencia' | 'exportacao' | 'isenta' | 'outros';
    anexoSugerido?: string;
    deducaoST?: number;
    deducaoMono?: number;
    motivoExclusao?: string;
}

export interface ChatMessage {
  id: string;
  companyId: string; // Which company context this chat belongs to
  senderId: string; // User ID
  senderName: string;
  text: string;
  timestamp: string;
  isRead: boolean;
  isAdmin: boolean; // Helper to distinguish bubbles
  attachment?: string; // Name of file if attached
}

export interface FiscalTransaction {
  id: string;
  date: string;
  type: 'COMPRA' | 'VENDA';
  cfop: string;
  cfopDesc?: string;
  value: number;
  cClassTrib?: string; // Reforma Tributária
  ibsEstimate?: number; // Reforma Tributária
  cbsEstimate?: number; // Reforma Tributária
}

export interface CfopEntry {
  code: string;
  desc: string;
  isCustom?: boolean;
}

export interface Asset {
  id: string;
  code: string;
  description: string;
  acquisitionDate: string;
  value: number; // Valor de Aquisição
  residualValue: number;
  depreciationRate: number; // % Anual
  accumulatedDepreciation: number;
  costCenter: string;
  status: 'ATIVO' | 'BAIXADO' | 'VENDIDO';
  ciapEligible: boolean; // Se gera crédito de ICMS
  group: string; // e.g., "Veículos", "Móveis"
  scp?: string; // Sociedade em Conta de Participação
}

export interface FeeContract {
  id: string;
  companyId: string;
  companyName: string;
  monthlyValue: number;
  dueDateDay: number; // Dia de vencimento
  lastReadjustment: string;
  status: 'ATIVO' | 'INADIMPLENTE' | 'SUSPENSO';
  pendingMonths: number;
}

export interface OfficeTransaction {
  id: string;
  date: string;
  description: string;
  category: string;
  value: number;
  type: 'RECEITA' | 'DESPESA';
  status: 'PAGO' | 'PENDENTE';
}

// --- OBLIGATIONS TASK MODULE TYPES ---

export enum TaskStatus {
  ABERTA = 'ABERTA',
  CONCLUIDA = 'CONCLUIDA',
  DESCONSIDERADA = 'DESCONSIDERADA'
}

export interface ObligationTask {
  id: string;
  tipo_obrigacao: string; // e.g. DAS, DARF, GFIP
  empresa_id: string;
  responsavel_id: string;
  criado_por_id: string;
  meta: string; // ISO Date String
  data_legal: string; // ISO Date String
  departamento: string;
  competencia: string; // MM/YYYY
  notificar_email: boolean;
  notificar_whatsapp: boolean;
  email_tarefa: string;
  status: TaskStatus;
  tempo_registrado: number; // seconds
  recorrente_id?: string;
  serie_id?: string;
  created_at: string;
  updated_at: string;
}

export interface TarefaRecorrente {
  id: string;
  tarefa_origem_id: string;
  periodicidade: 'mensal' | 'bimestral' | 'trimestral' | 'semestral' | 'anual';
  data_inicio: string; // competência
  data_fim: string | null; // competência ou null
  status: 'Ativa' | 'Pausada' | 'Cancelada';
  created_at: string;
  updated_at: string;
}

export interface TaskClientUser {
  id: string;
  tarefa_id: string;
  nome: string;
  email: string;
  telefone: string;
}

export interface TaskAttachment {
  id: string;
  tarefa_id: string;
  nome_arquivo: string;
  caminho: string; // URL
  tipo: string;
  tamanho: number; // Bytes
  created_at: string;
}

export interface TaskChecklistItem {
  id: string;
  tarefa_id: string;
  descricao: string;
  concluido: boolean;
  ordem: number;
}

export enum TimelineEventType {
  EMAIL = 'EMAIL',
  WHATSAPP = 'WHATSAPP',
  DOCUMENTO = 'DOCUMENTO',
  VISUALIZACAO = 'VISUALIZACAO',
  CONCLUSAO = 'CONCLUSAO',
  MENSAGEM = 'MENSAGEM'
}

export interface TaskTimelineEvent {
  id: string;
  tarefa_id: string;
  tipo: TimelineEventType;
  descricao: string;
  usuario_id: string;
  created_at: string;
}

export interface ObligationsState {
  tasks: ObligationTask[];
  clientUsers: TaskClientUser[];
  attachments: TaskAttachment[];
  checklistItems: TaskChecklistItem[];
  timeline: TaskTimelineEvent[];
}

export type DebtAgency = 'RFB' | 'PGFN' | 'SEFAZ' | 'PREFEITURA';
export type InstallmentStatus = 'A_VENCER' | 'PAGO' | 'VENCIDO';

export interface InstallmentPlan {
  id: string;
  companyId: string;
  taxType: string; // ICMS, IRPJ, Simples, etc.
  agency: DebtAgency;
  totalValue: number;
  installmentsCount: number;
  startDate: string;
  status: 'ATIVO' | 'QUITADO' | 'RESCINDIDO';
  processNumber?: string;
}

export interface InstallmentItem {
  id: string;
  planId: string;
  number: number; // Parcela 1/60
  dueDate: string;
  originalValue: number;
  updatedValue: number; // SELIC/Juros
  status: InstallmentStatus;
  paidDate?: string;
}

export interface TaxDebt {
  id: string;
  companyId: string;
  origin: string; // Erro Declaração, Falta Pagamento
  nature: string; // Principal, Multa, Juros
  value: number;
  dueDate: string;
  blocksCND: boolean; // Impede Certidão Negativa?
  status: 'ABERTO' | 'PARCELADO' | 'INSCRITO_DA';
}

export interface ActiveDebt {
  id: string;
  companyId: string;
  cdaNumber: string;
  processNumber?: string;
  value: number;
  agency: DebtAgency;
  status: 'EXECUCAO' | 'SUSPENSO' | 'PENHORA';
  observations?: string;
}

export interface EvolutionConfig {
  apiKey: string;
  apiUrl: string;
  instanceName: string;
  status: 'disconnected' | 'connected';
}

export interface ObligationsSettings {
  autoSendEnabled: boolean;
  behavior: 'automatic' | 'confirm';
  startHour: string;
  endHour: string;
  outOfHoursBehavior: 'schedule' | 'immediate';
  whatsappEnabled: boolean;
  webhookEnabled: boolean;
  notifyOnRead: boolean;
  defaultTemplate: string;
}

export interface ResendConfig {
  apiKey: string;
  senderEmail: string;
  senderName: string;
}

// --- FINANCIAL / DRE TYPES ---

export interface ProductSKU {
  id: string;
  companyId: string;
  code: string;
  name: string;
  salePrice: number;
  costPrice: number; // CMV/CPV
  taxRate: number; // % Impostos Diretos
  salesVolume: number; // Qtd vendida mês
  revenueAccount: string; // Conta Contábil Receita
  costAccount: string; // Conta Contábil Custo
}

export interface CostCenter {
  id: string;
  name: string;
  type: 'RECEITA' | 'DESPESA_FIXA' | 'DESPESA_VARIAVEL';
  budget: number;
  actual: number;
}

export interface DRELineItem {
  label: string;
  value: number;
  type: 'REVENUE' | 'DEDUCTION' | 'VARIABLE_COST' | 'MARGIN' | 'FIXED_COST' | 'RESULT' | 'TAX_PROFIT';
  level: number; // Indentation level
  isTotal?: boolean;
}

export interface MonitoramentoFiscalRecord {
  id: string;
  empresa_id: string;
  competencia: string;
  valor_emissao_nf: number;
  valor_recebimentos: number;
  diferenca: number;
  percentual: number;
  status: 'REGULAR' | 'ATENCAO' | 'RISCO';
  responsavel_id?: string;
  created_at: string;
  updated_at: string;
}
