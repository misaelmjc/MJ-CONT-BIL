import React, { useState } from 'react';
import { Employee, Company } from '../../../types';
import { Calculator, AlertCircle, FileText, CheckCircle2, X } from 'lucide-react';
import { Card } from '../../ui/Card';
import { Input } from '../../ui/Input';
import { IRRF_TABLE_2024, IRRF_DEDUCTION_PER_DEPENDENT, MINIMUM_WAGE_2024 } from '../../../constants';

interface CalculadorasTrabalhistasProps {
  employees: Employee[];
  company: Company;
}

export const CalculadorasTrabalhistas: React.FC<CalculadorasTrabalhistasProps> = ({ employees, company }) => {
  const [activeTab, setActiveTab] = useState<string>('calc1');

  const inssCalc = (totalGross: number) => {
    let inss = 0;
    if (totalGross <= 1412) inss = totalGross * 0.075;
    else if (totalGross <= 2666.68) inss = (totalGross * 0.09) - 21.18;
    else if (totalGross <= 4000.03) inss = (totalGross * 0.12) - 101.18;
    else if (totalGross <= 7786.02) inss = (totalGross * 0.14) - 181.18;
    else inss = 7786.02 * 0.14 - 181.18;
    return Math.max(0, inss);
  };

  const irrfCalc = (totalGross: number, inss: number, dependents: number) => {
    const irrfBase = totalGross - inss - (dependents * IRRF_DEDUCTION_PER_DEPENDENT);
    const bracket = IRRF_TABLE_2024.find(b => irrfBase <= b.limit) || IRRF_TABLE_2024[IRRF_TABLE_2024.length - 1];
    return Math.max(0, (irrfBase * bracket.rate) - bracket.deduction);
  };

  return (
    <div className="flex h-[calc(100vh-140px)] animate-fadeIn bg-slate-50 dark:bg-slate-900 rounded-lg shadow-sm border border-gray-200 dark:border-slate-700 overflow-hidden">
      <div className="w-64 border-r border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-4 flex flex-col gap-2 overflow-y-auto shrink-0">
        <h3 className="font-bold text-gray-800 dark:text-gray-100 flex items-center gap-2 mb-4">
          <Calculator size={18} className="text-gold" />
          Ferramentas Ágeis
        </h3>
        
        <div className="space-y-6">
          <div>
            <h4 className="text-xs font-bold text-gray-400 dark:text-gray-500 uppercase tracking-wider mb-2">Rescisório & Proporcional</h4>
            <div className="flex flex-col gap-1">
              <NavButton id="calc1" label="13º Proporcional" activeTab={activeTab} setTab={setActiveTab} />
              <NavButton id="calc2" label="Férias + 1/3 Const." activeTab={activeTab} setTab={setActiveTab} />
              <NavButton id="calc3" label="Simulador de Rescisão" activeTab={activeTab} setTab={setActiveTab} />
              <NavButton id="calc4" label="Encargos Sociais" activeTab={activeTab} setTab={setActiveTab} />
            </div>
          </div>
          <div>
            <h4 className="text-xs font-bold text-gray-400 dark:text-gray-500 uppercase tracking-wider mb-2">Folha Mensal</h4>
            <div className="flex flex-col gap-1">
              <NavButton id="calc5" label="Horas Extras + DSR" activeTab={activeTab} setTab={setActiveTab} />
              <NavButton id="calc6" label="Adicional Noturno" activeTab={activeTab} setTab={setActiveTab} />
            </div>
          </div>
          <div>
            <h4 className="text-xs font-bold text-gray-400 dark:text-gray-500 uppercase tracking-wider mb-2">Conformidade & Gestão</h4>
            <div className="flex flex-col gap-1">
              <NavButton id="calc7" label="Faltas e Perda DSR" activeTab={activeTab} setTab={setActiveTab} />
              <NavButton id="calc8" label="Insalubridade/Peric." activeTab={activeTab} setTab={setActiveTab} />
              <NavButton id="calc9" label="Cotas (Aprendiz/CIPA)" activeTab={activeTab} setTab={setActiveTab} />
              <NavButton id="calc10" label="Salário-Utilidade" activeTab={activeTab} setTab={setActiveTab} />
            </div>
          </div>
        </div>
      </div>
      
      <div className="flex-1 p-6 overflow-y-auto relative bg-slate-50 dark:bg-slate-900">
        {activeTab === 'calc1' && <CalcDecimoTerceiro employees={employees} inssCalc={inssCalc} irrfCalc={irrfCalc} />}
        {activeTab === 'calc2' && <CalcFerias employees={employees} inssCalc={inssCalc} irrfCalc={irrfCalc} />}
        {activeTab === 'calc3' && <CalcRescisao employees={employees} inssCalc={inssCalc} irrfCalc={irrfCalc} />}
        {activeTab === 'calc4' && <CalcEncargos company={company} />}
        {activeTab === 'calc5' && <CalcHorasExtras employees={employees} />}
        {activeTab === 'calc6' && <CalcAdicionalNoturno employees={employees} />}
        {activeTab === 'calc7' && <CalcFaltas employees={employees} />}
        {activeTab === 'calc8' && <CalcRisco employees={employees} />}
        {activeTab === 'calc9' && <CalcCotas employees={employees} />}
        {activeTab === 'calc10' && <CalcSalarioUtiliade employees={employees} />}
      </div>
    </div>
  );
};

const NavButton = ({ id, label, activeTab, setTab }: { id: string, label: string, activeTab: string, setTab: (id: string) => void }) => (
  <button 
    onClick={() => setTab(id)}
    className={`text-left px-3 py-2 text-sm rounded transition-colors ${activeTab === id ? 'bg-gold/10 text-gold font-bold' : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-700/50'}`}
  >
    {label}
  </button>
);

// --- Componentes das Calculadoras ---

const CalcDecimoTerceiro = ({ employees, inssCalc, irrfCalc }: any) => {
  const [salario, setSalario] = useState(0);
  const [medias, setMedias] = useState(0);
  const [adicionais, setAdicionais] = useState(0);
  const [avos, setAvos] = useState(1);
  const [parcela1, setParcela1] = useState(0);
  const [selectedEmpId, setSelectedEmpId] = useState('');

  const handleEmpChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
     const id = e.target.value;
     setSelectedEmpId(id);
     const emp = employees.find((x: any) => x.id === id);
     if(emp) {
        setSalario(emp.salary || 0);
        setAdicionais(emp.salary * 0.1 || 0); // Mocking fixed addition for example
     }
  };

  const bruto = ((salario + medias + adicionais) / 12) * avos;
  const max1a = bruto * 0.5;
  const inss = inssCalc(bruto);
  const irrf = irrfCalc(bruto, inss, 0);
  const total = bruto - inss - irrf - parcela1;

  return (
    <div className="space-y-4 animate-in fade-in slide-in-from-bottom-2">
      <h2 className="text-xl font-bold bg-gradient-to-r from-gold to-yellow-500 bg-clip-text text-transparent mb-6">1. 13º Salário Proporcional</h2>
      
      {employees && employees.length > 0 && (
         <div className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-gray-200 dark:border-slate-700 shadow-sm flex items-center gap-3">
             <label className="text-sm font-bold w-48 text-gray-700 dark:text-gray-300">Autopreencher (Opcional):</label>
             <select value={selectedEmpId} onChange={handleEmpChange} className="flex-1 bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-700 p-2 rounded focus:ring-2 focus:ring-gold outline-none text-sm">
                 <option value="">-- Selecione do Quadro RH --</option>
                 {employees.map((e: any) => <option key={e.id} value={e.id}>{e.name} - R$ {e.salary?.toFixed(2)}</option>)}
             </select>
         </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-white dark:bg-slate-800 p-6 rounded-xl border border-gray-200 dark:border-slate-700 shadow-sm">
        <Input label="Salário-Base Nominal (R$)" type="number" value={salario || ''} onChange={e => setSalario(Number(e.target.value))} />
        <Input label="Adicionais Fixos (R$)" type="number" value={adicionais || ''} onChange={e => setAdicionais(Number(e.target.value))} />
        <Input label="Média Variáveis Jan a Mês Anterior (R$)" type="number" value={medias || ''} onChange={e => setMedias(Number(e.target.value))} />
        <Input label="Avos de Direito (1 a 12)" type="number" min={1} max={12} value={avos || ''} onChange={e => setAvos(Number(e.target.value))} />
        <Input label="1ª Parcela Antecipada (R$)" type="number" value={parcela1 || ''} onChange={e => setParcela1(Number(e.target.value))} />
      </div>
      {parcela1 > max1a && <div className="p-3 bg-red-100 text-red-700 rounded-lg text-sm font-bold flex gap-2 items-center"><AlertCircle size={16}/> 1ª parcela não pode exceder 50% do bruto (Máx: R$ {max1a.toFixed(2)})</div>}
      
      <div className="bg-slate-900 text-white p-6 rounded-xl shadow-lg border border-slate-700">
        <div className="flex justify-between items-center text-sm mb-2"><span className="text-slate-400">Bruto (13º Proporcional)</span> <span>R$ {bruto.toFixed(2)}</span></div>
        <div className="flex justify-between items-center text-sm mb-2"><span className="text-slate-400">Desconto INSS</span> <span className="text-red-400">- R$ {inss.toFixed(2)}</span></div>
        <div className="flex justify-between items-center text-sm mb-2"><span className="text-slate-400">Desconto IRRF</span> <span className="text-red-400">- R$ {irrf.toFixed(2)}</span></div>
        <div className="flex justify-between items-center text-sm mb-4"><span className="text-slate-400">1ª Parcela Descontada</span> <span className="text-red-400">- R$ {parcela1.toFixed(2)}</span></div>
        <div className="pt-4 border-t border-slate-700 flex justify-between items-center font-bold text-lg"><span className="text-gold">LÍQUIDO A PAGAR</span> <span className="text-emerald-400">R$ {Math.max(0, total).toFixed(2)}</span></div>
      </div>
    </div>
  );
};

const CalcFerias = ({ employees, inssCalc, irrfCalc }: any) => {
  const [salario, setSalario] = useState(0);
  const [medias, setMedias] = useState(0);
  const [adicionais, setAdicionais] = useState(0);
  const [faltas, setFaltas] = useState(0);
  const [abono, setAbono] = useState(0);
  const [selectedEmpId, setSelectedEmpId] = useState('');

  const handleEmpChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
     const id = e.target.value;
     setSelectedEmpId(id);
     const emp = employees.find((x: any) => x.id === id);
     if(emp) {
        setSalario(emp.salary || 0);
        setAdicionais(emp.salary * 0.1 || 0); // Mock
     }
  };

  let fator = 1.0;
  if(faltas > 0 && faltas <= 5) fator = 0.8;
  else if(faltas > 5 && faltas <= 14) fator = 0.6;
  else if(faltas > 14 && faltas <= 23) fator = 0.4;
  else if(faltas > 23) fator = 0;

  const base = ((salario + medias + adicionais) * fator);
  const totalBruto = (base * 1.33333333) + abono;
  const inss = inssCalc(totalBruto);
  const irrf = irrfCalc(totalBruto, inss, 0);
  const total = totalBruto - inss - irrf;

  return (
    <div className="space-y-4 animate-in fade-in slide-in-from-bottom-2">
      <h2 className="text-xl font-bold bg-gradient-to-r from-gold to-yellow-500 bg-clip-text text-transparent mb-6">2. Férias + 1/3 Constitucional</h2>
      
      {employees && employees.length > 0 && (
         <div className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-gray-200 dark:border-slate-700 shadow-sm flex items-center gap-3">
             <label className="text-sm font-bold w-48 text-gray-700 dark:text-gray-300">Autopreencher (Opcional):</label>
             <select value={selectedEmpId} onChange={handleEmpChange} className="flex-1 bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-700 p-2 rounded focus:ring-2 focus:ring-gold outline-none text-sm">
                 <option value="">-- Selecione do Quadro RH --</option>
                 {employees.map((e: any) => <option key={e.id} value={e.id}>{e.name} - R$ {e.salary?.toFixed(2)}</option>)}
             </select>
         </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-white dark:bg-slate-800 p-6 rounded-xl border border-gray-200 dark:border-slate-700 shadow-sm">
        <Input label="Salário-Base (data de gozo) (R$)" type="number" value={salario || ''} onChange={e => setSalario(Number(e.target.value))} />
        <Input label="Médias Variáveis/Adicionais (R$)" type="number" value={medias || ''} onChange={e => setMedias(Number(e.target.value))} />
        <Input label="Faltas Injustificadas" type="number" value={faltas || ''} onChange={e => setFaltas(Number(e.target.value))} />
        <Input label="Abono Pecuniário (Venda 1/3) (R$)" type="number" value={abono || ''} onChange={e => setAbono(Number(e.target.value))} />
      </div>
      
      <div className="bg-slate-900 text-white p-6 rounded-xl shadow-lg border border-slate-700">
        <div className="flex justify-between items-center text-sm mb-2"><span className="text-slate-400">Fator de Dias de Direito</span> <span>{fator * 30} dias</span></div>
        <div className="flex justify-between items-center text-sm mb-2"><span className="text-slate-400">Total Férias + 1/3 + Abono</span> <span>R$ {totalBruto.toFixed(2)}</span></div>
        <div className="flex justify-between items-center text-sm mb-2"><span className="text-slate-400">Desconto INSS</span> <span className="text-red-400">- R$ {inss.toFixed(2)}</span></div>
        <div className="flex justify-between items-center text-sm mb-4"><span className="text-slate-400">Desconto IRRF</span> <span className="text-red-400">- R$ {irrf.toFixed(2)}</span></div>
        <div className="pt-4 border-t border-slate-700 flex justify-between items-center font-bold text-lg"><span className="text-gold">LÍQUIDO FÉRIAS</span> <span className="text-emerald-400">R$ {Math.max(0, total).toFixed(2)}</span></div>
      </div>
    </div>
  );
};

const CalcRescisao = ({ employees, inssCalc, irrfCalc }: any) => {
  const [saldo, setSaldo] = useState(0);
  const [decimoTerceiro, setDecimoTerceiro] = useState(0);
  const [ferias, setFerias] = useState(0);
  const [modalidade, setModalidade] = useState('pedido');
  const [aviso, setAviso] = useState(0);

  const bruto = saldo + decimoTerceiro + (ferias * 1.333333);
  const inss = inssCalc(saldo + decimoTerceiro);
  const irrf = irrfCalc(saldo + decimoTerceiro, inss, 0);
  const descontoAviso = modalidade === 'pedido' ? aviso : 0;
  const avisoIndenizado = modalidade === 'dispensa_aviso' ? aviso : 0;
  
  const total = bruto + avisoIndenizado - inss - irrf - descontoAviso;

  return (
    <div className="space-y-4 animate-in fade-in slide-in-from-bottom-2">
      <h2 className="text-xl font-bold bg-gradient-to-r from-gold to-yellow-500 bg-clip-text text-transparent mb-6">3. Simulador de Rescisão</h2>
      <div className="bg-white dark:bg-slate-800 p-6 rounded-xl border border-gray-200 dark:border-slate-700 shadow-sm mb-4">
        <label className="text-sm font-bold text-gray-700 dark:text-gray-300 block mb-2">Modalidade</label>
        <select className="w-full bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-700 p-2 rounded mb-4 focus:ring-2 focus:ring-gold outline-none" value={modalidade} onChange={e => setModalidade(e.target.value)}>
          <option value="pedido">Pedido de Demissão</option>
          <option value="dispensa">Dispensa sem Justa Causa (Trabalhado)</option>
          <option value="dispensa_aviso">Dispensa sem Justa Causa (Indenizado)</option>
        </select>
        
        {modalidade === 'pedido' && <div className="p-3 mb-4 bg-amber-100 text-amber-800 text-sm rounded">Aviso: Empregado perde direito a saque FGTS, multa 40% e seguro-desemprego.</div>}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Input label="Saldo Salários (R$)" type="number" value={saldo || ''} onChange={e => setSaldo(Number(e.target.value))} />
          <Input label="13º Proporcional Bruto (R$)" type="number" value={decimoTerceiro || ''} onChange={e => setDecimoTerceiro(Number(e.target.value))} />
          <Input label="Férias Proporcionais/Vencidas Bruto (R$)" type="number" value={ferias || ''} onChange={e => setFerias(Number(e.target.value))} />
          <Input label="Aviso Prévio (R$) (Salário-Base)" type="number" value={aviso || ''} onChange={e => setAviso(Number(e.target.value))} />
        </div>
      </div>
      
      <div className="bg-slate-900 text-white p-6 rounded-xl shadow-lg border border-slate-700">
        <div className="flex justify-between items-center text-sm mb-2"><span className="text-slate-400">Total Proventos (Verbas Recisórias)</span> <span>R$ {bruto.toFixed(2)}</span></div>
        {modalidade === 'dispensa_aviso' && <div className="flex justify-between items-center text-sm mb-2"><span className="text-slate-400">Aviso Prévio Indenizado (+)</span> <span className="text-emerald-400">+ R$ {avisoIndenizado.toFixed(2)}</span></div>}
        <div className="flex justify-between items-center text-sm mb-2"><span className="text-slate-400">Descontos Legais (INSS+IR)</span> <span className="text-red-400">- R$ {(inss+irrf).toFixed(2)}</span></div>
        {modalidade === 'pedido' && <div className="flex justify-between items-center text-sm mb-4"><span className="text-slate-400">Desconto Aviso (Não Cumprido)</span> <span className="text-red-400">- R$ {descontoAviso.toFixed(2)}</span></div>}
        <div className="pt-4 border-t border-slate-700 flex justify-between items-center font-bold text-lg"><span className="text-gold">LÍQUIDO A PAGAR</span> <span className="text-emerald-400">R$ {Math.max(0, total).toFixed(2)}</span></div>
      </div>
    </div>
  );
};

const CalcEncargos = ({ company }: any) => {
  const [remuneracao, setRemuneracao] = useState(0);
  const [fgts, setFgts] = useState(8);
  const [inss, setInss] = useState(27.8);
  const [provisoes, setProvisoes] = useState(16.66);

  const vFgts = remuneracao * (fgts / 100);
  const vInss = remuneracao * (inss / 100);
  const vProv = remuneracao * (provisoes / 100);
  const total = remuneracao + vFgts + vInss + vProv;

  return (
    <div className="space-y-4 animate-in fade-in slide-in-from-bottom-2">
      <h2 className="text-xl font-bold bg-gradient-to-r from-gold to-yellow-500 bg-clip-text text-transparent mb-6">4. Encargos Sociais (Custo Empresa)</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-white dark:bg-slate-800 p-6 rounded-xl border border-gray-200 dark:border-slate-700 shadow-sm">
        <Input label="Folha Bruta Total (R$)" type="number" value={remuneracao || ''} onChange={e => setRemuneracao(Number(e.target.value))} />
        <Input label="Alíquota FGTS (%)" type="number" value={fgts || ''} onChange={e => setFgts(Number(e.target.value))} />
        <Input label="INSS Patronal + (RAT/FAP/Terc) (%)" type="number" value={inss || ''} onChange={e => setInss(Number(e.target.value))} />
        <Input label="Provisões de 13º+Férias (%)" type="number" value={provisoes || ''} onChange={e => setProvisoes(Number(e.target.value))} />
      </div>
      
      <div className="bg-slate-900 text-white p-6 rounded-xl shadow-lg border border-slate-700">
        <div className="flex justify-between items-center text-sm mb-2"><span className="text-slate-400">Remuneração Base</span> <span>R$ {remuneracao.toFixed(2)}</span></div>
        <div className="flex justify-between items-center text-sm mb-2"><span className="text-slate-400">Custo INSS</span> <span className="text-red-400">+ R$ {vInss.toFixed(2)}</span></div>
        <div className="flex justify-between items-center text-sm mb-2"><span className="text-slate-400">Custo FGTS</span> <span className="text-red-400">+ R$ {vFgts.toFixed(2)}</span></div>
        <div className="flex justify-between items-center text-sm mb-4"><span className="text-slate-400">Provisões (Férias/13º)</span> <span className="text-amber-400">+ R$ {vProv.toFixed(2)}</span></div>
        <div className="pt-4 border-t border-slate-700 flex justify-between items-center font-bold text-lg"><span className="text-gold">CUSTO TOTAL NO MÊS</span> <span className="text-red-400">R$ {total.toFixed(2)}</span></div>
        <div className="mt-2 text-xs text-slate-500 text-right">O funcionário custa {(1 + fgts/100 + inss/100 + provisoes/100).toFixed(2)}x o salário.</div>
      </div>
    </div>
  );
};

const CalcHorasExtras = ({ employees }: any) => {
  const [salario, setSalario] = useState(0);
  const [divisor, setDivisor] = useState(220);
  const [quantidade, setQuantidade] = useState(0);
  const [adicional, setAdicional] = useState(50);
  const [uteis, setUteis] = useState(26);
  const [dsrDias, setDsrDias] = useState(4);

  const valorHora = divisor > 0 ? (salario / divisor) : 0;
  const valorHE = valorHora * (1 + adicional / 100) * quantidade;
  const reflexo = uteis > 0 ? (valorHE / uteis) * dsrDias : 0;
  const total = valorHE + reflexo;

  return (
    <div className="space-y-4 animate-in fade-in slide-in-from-bottom-2">
      <h2 className="text-xl font-bold bg-gradient-to-r from-gold to-yellow-500 bg-clip-text text-transparent mb-6">5. Horas Extras + Reflexo DSR</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-white dark:bg-slate-800 p-6 rounded-xl border border-gray-200 dark:border-slate-700 shadow-sm">
        <Input label="Salário-Base Mensal (R$)" type="number" value={salario || ''} onChange={e => setSalario(Number(e.target.value))} />
        <Input label="Divisor (220, 200, 180)" type="number" value={divisor || ''} onChange={e => setDivisor(Number(e.target.value))} />
        <Input label="Qtd. Horas Extras no mês" type="number" value={quantidade || ''} onChange={e => setQuantidade(Number(e.target.value))} />
        <Input label="Adicional (%) (Min: 50%)" type="number" value={adicional || ''} onChange={e => setAdicional(Number(e.target.value))} />
        <Input label="Dias Úteis do mês" type="number" value={uteis || ''} onChange={e => setUteis(Number(e.target.value))} />
        <Input label="Dias de DSR (Dom/Fer)" type="number" value={dsrDias || ''} onChange={e => setDsrDias(Number(e.target.value))} />
      </div>
      
      <div className="bg-slate-900 text-white p-6 rounded-xl shadow-lg border border-slate-700">
        <div className="flex justify-between items-center text-sm mb-2"><span className="text-slate-400">Valor da HE</span> <span>R$ {(valorHora * (1 + adicional/100)).toFixed(2)} /h</span></div>
        <div className="flex justify-between items-center text-sm mb-2"><span className="text-slate-400">Total Var. HE</span> <span>R$ {valorHE.toFixed(2)}</span></div>
        <div className="flex justify-between items-center text-sm mb-4"><span className="text-slate-400">Reflexo sobre DSR</span> <span>R$ {reflexo.toFixed(2)}</span></div>
        <div className="pt-4 border-t border-slate-700 flex justify-between items-center font-bold text-lg"><span className="text-gold">TOTAL DEVIDO NA FOLHA</span> <span className="text-emerald-400">R$ {total.toFixed(2)}</span></div>
      </div>
    </div>
  );
};

const CalcAdicionalNoturno = ({ employees }: any) => {
  const [horas, setHoras] = useState(0);
  const [tipo, setTipo] = useState('urbano');
  const [valorHora, setValorHora] = useState(0);
  
  const fatorRural = 1;
  const adicRural = 0.25;
  const fatorUrbano = 1.142857; // 60/52.5
  const adicUrbano = 0.20;

  const isUrbano = tipo === 'urbano';
  const horasFiictas = horas * (isUrbano ? fatorUrbano : fatorRural);
  const total = horasFiictas * valorHora * (isUrbano ? adicUrbano : adicRural);

  return (
    <div className="space-y-4 animate-in fade-in slide-in-from-bottom-2">
      <h2 className="text-xl font-bold bg-gradient-to-r from-gold to-yellow-500 bg-clip-text text-transparent mb-6">6. Adicional Noturno e Hora Ficta</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-white dark:bg-slate-800 p-6 rounded-xl border border-gray-200 dark:border-slate-700 shadow-sm">
        <div className="flex flex-col gap-1.5 md:col-span-2">
           <label className="text-sm font-semibold text-gray-700 dark:text-gray-300">Classificação</label>
           <select className="bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-700 rounded-lg p-2.5 text-sm focus:ring-2 focus:ring-gold outline-none" value={tipo} onChange={e => setTipo(e.target.value)}>
             <option value="urbano">Urbano (Fator 52m30s | Adic. 20%)</option>
             <option value="rural">Rural (Fator 60m | Adic. 25%)</option>
           </select>
        </div>
        <Input label="Valor da Hora Normal Diurna (R$)" type="number" value={valorHora || ''} onChange={e => setValorHora(Number(e.target.value))} />
        <Input label="Horas de Relógio Trabalhadas (22h às 05h)" type="number" value={horas || ''} onChange={e => setHoras(Number(e.target.value))} />
      </div>
      
      <div className="bg-slate-900 text-white p-6 rounded-xl shadow-lg border border-slate-700">
        <div className="flex justify-between items-center text-sm mb-2"><span className="text-slate-400">Horas Convertidas/Fictas</span> <span>{horasFiictas.toFixed(2)} hrs</span></div>
        <div className="pt-4 border-t border-slate-700 flex justify-between items-center font-bold text-lg"><span className="text-gold">TOTAL ADICIONAL DEVIDO</span> <span className="text-emerald-400">R$ {total.toFixed(2)}</span></div>
      </div>
    </div>
  );
};

const CalcFaltas = ({ employees }: any) => {
  const [salario, setSalario] = useState(0);
  const [faltas, setFaltas] = useState(0);
  const [feriadosNaSemana, setFeriadosNaSemana] = useState(0);
  const [semanasAfetadas, setSemanasAfetadas] = useState(1);

  const valorDia = salario / 30;
  const descFaltas = valorDia * faltas;
  const descDsr = valorDia * semanasAfetadas;
  const descFeriado = valorDia * feriadosNaSemana;
  const total = descFaltas + descDsr + descFeriado;

  return (
    <div className="space-y-4 animate-in fade-in slide-in-from-bottom-2">
      <h2 className="text-xl font-bold bg-gradient-to-r from-gold to-yellow-500 bg-clip-text text-transparent mb-6">7. Faltas e Perda de DSR</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-white dark:bg-slate-800 p-6 rounded-xl border border-gray-200 dark:border-slate-700 shadow-sm">
        <Input label="Salário Mensal (R$)" type="number" value={salario || ''} onChange={e => setSalario(Number(e.target.value))} />
        <Input label="Dias de Ausência" type="number" value={faltas || ''} onChange={e => setFaltas(Number(e.target.value))} />
        <Input label="Quantas Semanas Afetadas?" type="number" value={semanasAfetadas || ''} onChange={e => setSemanasAfetadas(Number(e.target.value))} />
        <Input label="Feriados nas Semanas c/ Faltas" type="number" value={feriadosNaSemana || ''} onChange={e => setFeriadosNaSemana(Number(e.target.value))} />
      </div>
      
      <div className="bg-slate-900 text-white p-6 rounded-xl shadow-lg border border-slate-700">
        <div className="flex justify-between items-center text-sm mb-2"><span className="text-slate-400">Faltas (Dias)</span> <span className="text-red-400">- R$ {descFaltas.toFixed(2)}</span></div>
        <div className="flex justify-between items-center text-sm mb-2"><span className="text-slate-400">DSRs (Semanas)</span> <span className="text-red-400">- R$ {descDsr.toFixed(2)}</span></div>
        <div className="flex justify-between items-center text-sm mb-4"><span className="text-slate-400">Feriados Perdidos</span> <span className="text-red-400">- R$ {descFeriado.toFixed(2)}</span></div>
        <div className="pt-4 border-t border-slate-700 flex justify-between items-center font-bold text-lg"><span className="text-gold">TOTAL DESCONTOS</span> <span className="text-red-400">R$ {total.toFixed(2)}</span></div>
      </div>
    </div>
  );
};

const CalcRisco = ({ employees }: any) => {
  const [salario, setSalario] = useState(0);
  const [minimo, setMinimo] = useState(MINIMUM_WAGE_2024);

  const i10 = minimo * 0.10;
  const i20 = minimo * 0.20;
  const i40 = minimo * 0.40;
  const pericu = salario * 0.30;
  
  const mostAdv = Math.max(i40, pericu);

  return (
    <div className="space-y-4 animate-in fade-in slide-in-from-bottom-2">
      <h2 className="text-xl font-bold bg-gradient-to-r from-gold to-yellow-500 bg-clip-text text-transparent mb-6">8. Adicionais de Risco</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-white dark:bg-slate-800 p-6 rounded-xl border border-gray-200 dark:border-slate-700 shadow-sm">
        <Input label="Salário-Base do Empregado (R$)" type="number" value={salario || ''} onChange={e => setSalario(Number(e.target.value))} />
        <Input label="Salário-Mínimo Vigente (R$)" type="number" value={minimo || ''} onChange={e => setMinimo(Number(e.target.value))} />
      </div>
      
      <div className="bg-slate-900 text-white p-6 rounded-xl shadow-lg border border-slate-700">
        <div className="grid grid-cols-2 gap-4">
           <div>
              <p className="font-bold text-gold mb-2 border-b border-slate-700 pb-2">Insalubridade</p>
              <div className="flex justify-between items-center text-sm mb-1"><span className="text-slate-400">Grau Mínimo (10%)</span> <span>R$ {i10.toFixed(2)}</span></div>
              <div className="flex justify-between items-center text-sm mb-1"><span className="text-slate-400">Grau Médio (20%)</span> <span>R$ {i20.toFixed(2)}</span></div>
              <div className="flex justify-between items-center text-sm mb-1"><span className="text-slate-400">Grau Máx. (40%)</span> <span>R$ {i40.toFixed(2)}</span></div>
           </div>
           <div>
              <p className="font-bold text-gold mb-2 border-b border-slate-700 pb-2">Periculosidade</p>
              <div className="flex justify-between items-center text-sm mb-1"><span className="text-slate-400">Alíquota Única (30%)</span> <span>R$ {pericu.toFixed(2)}</span></div>
              <p className="text-xs text-slate-500 mt-4 italic">* Legislação veda acumulação. O colaborador deve optar pelo adic mais vantajoso (ou conforme laudo PPRA).</p>
           </div>
        </div>
        <div className="mt-4 pt-4 border-t border-slate-700 bg-slate-800/50 p-4 rounded-lg flex items-center justify-between">
           <span className="font-bold">Opção Mais Vantajosa p/ Empregado:</span>
           <span className="text-emerald-400 font-bold text-lg">R$ {mostAdv.toFixed(2)} ({mostAdv === pericu ? 'Periculosidade' : 'Insalubridade Máx'})</span>
        </div>
      </div>
    </div>
  );
};

const CalcCotas = ({ employees }: any) => {
  const [percAprendiz, setPercAprendiz] = useState(5);
  const [totalElegAprendiz, setTotalElegAprendiz] = useState(0);

  const cotasAprendiz = Math.ceil(totalElegAprendiz * (percAprendiz / 100));

  return (
    <div className="space-y-4 animate-in fade-in slide-in-from-bottom-2">
      <h2 className="text-xl font-bold bg-gradient-to-r from-gold to-yellow-500 bg-clip-text text-transparent mb-6">9. Cotas e Obrigações (Aprendiz)</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-white dark:bg-slate-800 p-6 rounded-xl border border-gray-200 dark:border-slate-700 shadow-sm">
        <Input label="Nº Empregados Efetivos Elegíveis (CBOs)" type="number" value={totalElegAprendiz || ''} onChange={e => setTotalElegAprendiz(Number(e.target.value))} />
        <Input label="Percentual (%)" type="number" value={percAprendiz || ''} onChange={e => setPercAprendiz(Number(e.target.value))} />
      </div>
      
      <div className="bg-slate-900 text-white p-6 rounded-xl shadow-lg border border-slate-700">
        <div className="flex justify-between items-center text-sm mb-2"><span className="text-slate-400">Mínimo Permitido</span> <span>5%</span></div>
        <div className="flex justify-between items-center text-sm mb-4"><span className="text-slate-400">Máximo Permitido</span> <span>15%</span></div>
        <div className="pt-4 border-t border-slate-700 flex justify-between items-center font-bold text-lg"><span className="text-gold">COTA MÍNIMA DE APRENDIZES</span> <span className="text-emerald-400">{cotasAprendiz} pessoas</span></div>
      </div>
    </div>
  );
};

const CalcSalarioUtiliade = ({ employees }: any) => {
  const [contratual, setContratual] = useState(0);
  const [alimentacao, setAlimentacao] = useState(0);
  const [habitacao, setHabitacao] = useState(0);
  const [minimo, setMinimo] = useState(MINIMUM_WAGE_2024);

  const tetoHab = contratual * 0.25;
  const tetoAli = contratual * 0.20;
  const minDinDin = minimo * 0.30;
  
  const valHab = habitacao <= tetoHab;
  const valAli = alimentacao <= tetoAli;
  const valDin = contratual >= minDinDin;

  return (
    <div className="space-y-4 animate-in fade-in slide-in-from-bottom-2">
      <h2 className="text-xl font-bold bg-gradient-to-r from-gold to-yellow-500 bg-clip-text text-transparent mb-6">10. Limite Salário-Utilidade (In Natura)</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-white dark:bg-slate-800 p-6 rounded-xl border border-gray-200 dark:border-slate-700 shadow-sm">
        <Input label="Salário Contratual Teto (R$)" type="number" value={contratual || ''} onChange={e => setContratual(Number(e.target.value))} />
        <Input label="Salário-Mínimo Regional (R$)" type="number" value={minimo || ''} onChange={e => setMinimo(Number(e.target.value))} />
        <Input label="Valor da Alimentação Fornecida (R$)" type="number" value={alimentacao || ''} onChange={e => setAlimentacao(Number(e.target.value))} />
        <Input label="Valor da Habitação Fornecida (R$)" type="number" value={habitacao || ''} onChange={e => setHabitacao(Number(e.target.value))} />
      </div>
      
      <div className="bg-slate-900 text-white p-6 rounded-xl shadow-lg border border-slate-700">
        <div className="flex justify-between items-center text-sm mb-2"><span className="text-slate-400">Limite Legal (Habitação Máx 25%)</span> <span>R$ {tetoHab.toFixed(2)} {valHab ? '✅' : '❌'}</span></div>
        <div className="flex justify-between items-center text-sm mb-2"><span className="text-slate-400">Limite Legal (Alimentação Máx 20%)</span> <span>R$ {tetoAli.toFixed(2)} {valAli ? '✅' : '❌'}</span></div>
        <div className="flex justify-between items-center text-sm mb-4"><span className="text-slate-400">Salário em Dinheiro Mínimo (30% do Region.)</span> <span>R$ {minDinDin.toFixed(2)} {valDin ? '✅' : '❌'}</span></div>
        <div className="pt-4 border-t border-slate-700 flex justify-between items-center font-bold text-lg">
           <span className="text-gold">STATUS DE CONFORMIDADE</span> 
           <span className={valHab && valAli && valDin ? "text-emerald-400" : "text-red-400"}>
               {valHab && valAli && valDin ? 'DENTRO DOS LIMITES' : 'FORA DOS LIMITES'}
           </span>
        </div>
      </div>
    </div>
  );
};

