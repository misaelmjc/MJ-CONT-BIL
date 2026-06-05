
import React, { useState, useEffect } from 'react';
import { UserRole, Company, Asset, JournalEntry, TaxRegime } from '../../types';
import { MOCK_ASSETS } from '../../constants';
import { Card } from '../ui/Card';
import { Input } from '../ui/Input';
import { 
  Box, ClipboardList, TrendingDown, Archive, ChevronDown, Plus, 
  Save, Printer, Search, Settings, AlertTriangle, Layers, Activity,
  CheckCircle2, FileText, ArrowRightLeft
} from 'lucide-react';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from 'recharts';

interface AssetModuleProps {
  userRole: UserRole;
  company: Company;
  onRegisterEntry?: (entry: Omit<JournalEntry, 'id'>) => void;
}

export const AssetModule: React.FC<AssetModuleProps> = ({ userRole, company, onRegisterEntry }) => {
  const isReadOnly = userRole === UserRole.USER;
  const [activePillar, setActivePillar] = useState<'ARQUIVOS' | 'PROCESSOS' | 'RELATORIOS' | 'UTILITARIOS'>('ARQUIVOS');
  const [subView, setSubView] = useState<string>('CADASTRO_BENS');
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  
  const [assets, setAssets] = useState<Asset[]>(() => {
      const saved = localStorage.getItem('ASSETS_DATA');
      return saved ? JSON.parse(saved) : MOCK_ASSETS;
  });

  const [notification, setNotification] = useState<string | null>(null);
  const [newAsset, setNewAsset] = useState<Partial<Asset>>({
      code: '', description: '', acquisitionDate: '', value: 0, 
      residualValue: 0, depreciationRate: 10, accumulatedDepreciation: 0, 
      costCenter: '', status: 'ATIVO', ciapEligible: false, group: 'Máquinas', scp: ''
  });

  // CIAP Calculation State
  const [ciapData, setCiapData] = useState({ totalCredit: 12000, totalExits: 500000, taxedExits: 350000, creditMonth: 0 });

  useEffect(() => {
      localStorage.setItem('ASSETS_DATA', JSON.stringify(assets));
  }, [assets]);

  const showNotification = (msg: string) => {
      setNotification(msg);
      setTimeout(() => setNotification(null), 3000);
  };

  const handleAddAsset = () => {
      if(!newAsset.description || !newAsset.value) return;
      const asset: Asset = {
          ...newAsset,
          id: Math.random().toString(36).substr(2,9),
          accumulatedDepreciation: 0,
      } as Asset;
      setAssets([asset, ...assets]);
      setNewAsset({ code: '', description: '', acquisitionDate: '', value: 0, residualValue: 0, depreciationRate: 10, accumulatedDepreciation: 0, costCenter: '', status: 'ATIVO', ciapEligible: false, group: 'Máquinas', scp: '' });
      showNotification('Bem cadastrado com sucesso!');
  };

  const handleIntegrateAccounting = (asset: Asset, depreciationValue: number) => {
      if(onRegisterEntry) {
          onRegisterEntry({
              date: new Date().toISOString(),
              description: `Depreciação ref. ${asset.description} - Mês Atual`,
              value: depreciationValue,
              type: 'D',
              accountCode: '4.1.3.05' // Despesa Depreciação
          });
          onRegisterEntry({
              date: new Date().toISOString(),
              description: `Depreciação Acum. ${asset.description}`,
              value: depreciationValue,
              type: 'C',
              accountCode: '1.2.3.05' // Depreciação Acumulada
          });
          showNotification(`Lançamento contábil gerado: R$ ${depreciationValue.toFixed(2)}`);
      }
  };

  const calculateDepreciation = (asset: Asset) => {
      const depreciableValue = asset.value - asset.residualValue;
      const monthlyRate = (asset.depreciationRate / 100) / 12;
      const monthlyValue = depreciableValue * monthlyRate;
      return parseFloat(monthlyValue.toFixed(2));
  };

  const NavDropdown = ({ label, id, icon, items }: any) => (
    <div className="relative group">
        <button 
            onClick={() => { setActivePillar(id); setOpenDropdown(openDropdown === id ? null : id); }}
            onMouseEnter={() => setOpenDropdown(id)}
            className={`flex items-center gap-2 px-4 py-3 text-sm font-bold transition-colors ${activePillar === id ? 'text-gold bg-slate-900' : 'text-gray-600 dark:text-gray-300 hover:bg-slate-100 dark:hover:bg-slate-800'}`}
        >
            {icon} {label} <ChevronDown size={14} />
        </button>
        {openDropdown === id && (
            <div 
                className="absolute left-0 top-full w-56 bg-white dark:bg-slate-900 shadow-xl border border-gray-200 dark:border-slate-700 z-50 rounded-b-lg overflow-hidden animate-fadeIn"
                onMouseLeave={() => setOpenDropdown(null)}
            >
                {items.map((item: any) => (
                    <button
                        key={item.id}
                        onClick={() => { setSubView(item.id); setOpenDropdown(null); }}
                        className="block w-full text-left px-4 py-3 text-sm text-gray-600 dark:text-gray-300 hover:bg-gold hover:text-slate-900 transition-colors border-b border-gray-100 dark:border-slate-800 last:border-0"
                    >
                        {item.label}
                    </button>
                ))}
            </div>
        )}
    </div>
  );

  // --- RENDERERS ---

  const renderArquivos = () => {
      if (subView === 'CADASTRO_BENS') return (
          <div className="space-y-6 animate-fadeIn">
              {!isReadOnly && (
                  <Card title="Cadastro de Bens e Ativos">
                      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
                          <Input label="Código" value={newAsset.code} onChange={e => setNewAsset({...newAsset, code: e.target.value})} placeholder="Ex: V-001" />
                          <div className="md:col-span-2">
                              <Input label="Descrição do Bem" value={newAsset.description} onChange={e => setNewAsset({...newAsset, description: e.target.value})} />
                          </div>
                          <Input label="Data Aquisição" type="date" value={newAsset.acquisitionDate} onChange={e => setNewAsset({...newAsset, acquisitionDate: e.target.value})} />
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
                          <Input label="Valor Original (R$)" type="number" value={newAsset.value} onChange={e => setNewAsset({...newAsset, value: parseFloat(e.target.value)})} />
                          <Input label="Valor Residual (R$)" type="number" value={newAsset.residualValue} onChange={e => setNewAsset({...newAsset, residualValue: parseFloat(e.target.value)})} />
                          <Input label="Taxa Depreciação (% a.a.)" type="number" value={newAsset.depreciationRate} onChange={e => setNewAsset({...newAsset, depreciationRate: parseFloat(e.target.value)})} />
                          <Input label="Centro de Custos" value={newAsset.costCenter} onChange={e => setNewAsset({...newAsset, costCenter: e.target.value})} />
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
                          <div className="flex flex-col gap-1">
                              <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Grupo Contábil</label>
                              <select value={newAsset.group} onChange={e => setNewAsset({...newAsset, group: e.target.value})} className="px-3 py-2 rounded-md border text-sm bg-white dark:bg-slate-800 border-gray-300 dark:border-slate-600">
                                  <option value="Veículos">Veículos</option>
                                  <option value="Máquinas">Máquinas e Equip.</option>
                                  <option value="Móveis">Móveis e Utensílios</option>
                                  <option value="Equipamentos Informática">Informática</option>
                                  <option value="Imóveis">Imóveis</option>
                              </select>
                          </div>
                          <Input label="SCP (Opcional)" value={newAsset.scp} onChange={e => setNewAsset({...newAsset, scp: e.target.value})} placeholder="Identificação SCP" />
                          <div className="flex items-end pb-2 md:col-span-2">
                              <label className="flex items-center gap-2 cursor-pointer bg-slate-100 dark:bg-slate-900 px-3 py-2 rounded border border-gray-200 dark:border-slate-700 w-full">
                                  <input type="checkbox" checked={newAsset.ciapEligible} onChange={e => setNewAsset({...newAsset, ciapEligible: e.target.checked})} className="text-gold focus:ring-gold rounded" />
                                  <span className="text-sm font-bold text-gray-700 dark:text-gray-300">Elegível Crédito ICMS (CIAP)?</span>
                              </label>
                          </div>
                      </div>
                      <button onClick={handleAddAsset} className="bg-gold hover:bg-yellow-500 text-slate-900 px-6 py-2 rounded font-bold flex items-center gap-2"><Plus size={18}/> Cadastrar Bem</button>
                  </Card>
              )}
              <Card title="Listagem de Ativos">
                  <div className="overflow-x-auto">
                      <table className="w-full text-sm text-left">
                          <thead className="bg-gray-100 dark:bg-slate-900 text-gray-600 dark:text-gray-400 font-bold uppercase">
                              <tr>
                                  <th className="px-4 py-2">Código</th>
                                  <th className="px-4 py-2">Descrição</th>
                                  <th className="px-4 py-2">Grupo</th>
                                  <th className="px-4 py-2">Valor</th>
                                  <th className="px-4 py-2">Deprec. Acum.</th>
                                  <th className="px-4 py-2 text-center">CIAP</th>
                                  <th className="px-4 py-2 text-center">Status</th>
                              </tr>
                          </thead>
                          <tbody className="divide-y divide-gray-200 dark:divide-slate-700">
                              {assets.map(asset => (
                                  <tr key={asset.id} className="hover:bg-gray-50 dark:hover:bg-slate-800/50">
                                      <td className="px-4 py-2 font-mono">{asset.code}</td>
                                      <td className="px-4 py-2">{asset.description}</td>
                                      <td className="px-4 py-2 text-gray-500">{asset.group}</td>
                                      <td className="px-4 py-2 text-green-600 font-bold">R$ {asset.value.toLocaleString('pt-BR', {minimumFractionDigits: 2})}</td>
                                      <td className="px-4 py-2 text-red-500">R$ {asset.accumulatedDepreciation.toLocaleString('pt-BR', {minimumFractionDigits: 2})}</td>
                                      <td className="px-4 py-2 text-center">{asset.ciapEligible ? <span className="bg-blue-100 text-blue-800 text-[10px] px-2 py-1 rounded font-bold">SIM</span> : '-'}</td>
                                      <td className="px-4 py-2 text-center"><span className={`px-2 py-1 rounded text-xs font-bold ${asset.status === 'ATIVO' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>{asset.status}</span></td>
                                  </tr>
                              ))}
                          </tbody>
                      </table>
                  </div>
              </Card>
          </div>
      );
      if (subView === 'GRUPOS') return <div className="text-center py-10 text-gray-500">Cadastro de Grupos e Taxas de Depreciação (Configuração).</div>;
      return null;
  };

  const renderProcessos = () => {
      if (subView === 'DEPRECIACAO') {
          return (
              <div className="space-y-6 animate-fadeIn">
                  <div className="bg-blue-50 dark:bg-blue-900/10 p-4 rounded border border-blue-200 dark:border-blue-800 flex justify-between items-center">
                      <div>
                          <h4 className="font-bold text-blue-800 dark:text-blue-300 flex items-center gap-2"><TrendingDown size={18}/> Cálculo Mensal de Depreciação</h4>
                          <p className="text-sm text-blue-600 dark:text-blue-400">Método Linear (Quotas Constantes) baseado na vida útil do bem.</p>
                      </div>
                      <button className="bg-blue-600 text-white px-4 py-2 rounded font-bold text-sm hover:bg-blue-700">Processar Mês Atual</button>
                  </div>
                  
                  {company.regime === TaxRegime.LUCRO_REAL && (
                      <div className="bg-orange-50 dark:bg-orange-900/10 p-3 rounded border border-orange-200 dark:border-orange-800 text-xs text-orange-800 dark:text-orange-300 flex items-center gap-2">
                          <AlertTriangle size={16} />
                          <strong>Atenção Lucro Real:</strong> Diferenças entre depreciação contábil e fiscal (se houver taxas aceleradas) devem ser ajustadas no e-LALUR (Adições/Exclusões).
                      </div>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {assets.filter(a => a.status === 'ATIVO').map(asset => {
                          const monthly = calculateDepreciation(asset);
                          return (
                              <Card key={asset.id} className="relative overflow-hidden">
                                  <div className="flex justify-between items-start mb-2">
                                      <span className="text-xs font-bold text-gray-500">{asset.code}</span>
                                      <span className="bg-gray-100 dark:bg-slate-700 text-[10px] px-2 py-1 rounded">{asset.group}</span>
                                  </div>
                                  <h4 className="font-bold text-slate-800 dark:text-white truncate" title={asset.description}>{asset.description}</h4>
                                  <div className="mt-4 flex justify-between items-end">
                                      <div>
                                          <p className="text-xs text-gray-400">Depreciação Mês</p>
                                          <p className="text-xl font-bold text-red-600">- R$ {monthly.toFixed(2)}</p>
                                      </div>
                                      {!isReadOnly && (
                                          <button 
                                            onClick={() => handleIntegrateAccounting(asset, monthly)}
                                            className="text-xs bg-slate-900 text-gold px-2 py-1 rounded flex items-center gap-1 hover:bg-slate-700 transition-colors"
                                            title="Gerar Lançamento Contábil"
                                          >
                                              <Layers size={12}/> Contabilizar
                                          </button>
                                      )}
                                  </div>
                              </Card>
                          );
                      })}
                  </div>
              </div>
          );
      }

      if (subView === 'CIAP') {
          const factor = (ciapData.taxedExits / ciapData.totalExits) || 0;
          const monthlyCredit = (ciapData.totalCredit / 48) * factor;

          return (
              <div className="space-y-6 animate-fadeIn">
                  <Card title="Controle de Crédito ICMS sobre Ativo (CIAP)">
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
                          <Input label="Total Crédito Apropriável (R$)" type="number" value={ciapData.totalCredit} onChange={e => setCiapData({...ciapData, totalCredit: parseFloat(e.target.value)})} />
                          <Input label="Saídas Tributadas/Exportação (R$)" type="number" value={ciapData.taxedExits} onChange={e => setCiapData({...ciapData, taxedExits: parseFloat(e.target.value)})} />
                          <Input label="Total de Saídas no Período (R$)" type="number" value={ciapData.totalExits} onChange={e => setCiapData({...ciapData, totalExits: parseFloat(e.target.value)})} />
                      </div>
                      
                      <div className="bg-slate-900 text-white p-6 rounded-lg shadow-lg grid grid-cols-1 md:grid-cols-3 gap-8">
                          <div>
                              <p className="text-gray-400 text-xs uppercase tracking-widest font-bold">Fator de Apropriação</p>
                              <p className="text-2xl font-mono text-gold">{factor.toFixed(4)}</p>
                              <p className="text-[10px] text-gray-500">Saídas Tributadas / Total Saídas</p>
                          </div>
                          <div>
                              <p className="text-gray-400 text-xs uppercase tracking-widest font-bold">Parcela Base (1/48)</p>
                              <p className="text-2xl font-mono">R$ {(ciapData.totalCredit / 48).toFixed(2)}</p>
                          </div>
                          <div className="text-right">
                              <p className="text-green-400 text-sm uppercase tracking-widest font-bold">Crédito ICMS do Mês</p>
                              <p className="text-4xl font-serif font-bold">R$ {monthlyCredit.toFixed(2)}</p>
                              <div className="flex justify-end mt-2">
                                  <button onClick={() => {if(onRegisterEntry) onRegisterEntry({date: new Date().toISOString(), description: 'Crédito ICMS s/ Ativo (CIAP)', value: monthlyCredit, type: 'D', accountCode: '1.1.3.01'}); showNotification('Crédito contabilizado!');}} className="bg-green-700 hover:bg-green-600 text-white px-3 py-1 rounded text-xs font-bold flex items-center gap-2 transition-colors">
                                      <CheckCircle2 size={14} /> Lançar na Escrita Fiscal
                                  </button>
                              </div>
                          </div>
                      </div>
                  </Card>
              </div>
          );
      }

      if (subView === 'IMPAIRMENT') return (
          <div className="space-y-6 animate-fadeIn">
              <Card title="Ajuste ao Valor Recuperável (Impairment Test)">
                  <div className="p-4 text-center border-2 border-dashed border-gray-300 dark:border-slate-700 rounded-lg">
                      <Activity size={48} className="mx-auto text-gray-400 mb-2" />
                      <p className="text-gray-500">Selecione um bem para realizar o teste de recuperabilidade (Valor Contábil vs. Valor Justo).</p>
                      <button className="mt-4 bg-slate-800 text-white px-4 py-2 rounded text-sm">Iniciar Nova Avaliação</button>
                  </div>
              </Card>
          </div>
      );

      return null;
  };

  const renderRelatorios = () => {
      if (subView === 'INVENTARIO') return (
          <div className="space-y-6 animate-fadeIn">
              <Card title="Inventário Físico de Bens" action={<button onClick={() => window.print()} className="text-gray-500 hover:text-gold"><Printer size={20}/></button>}>
                  <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 p-8 min-h-[500px]">
                      <div className="text-center border-b-2 border-black dark:border-gray-600 pb-4 mb-6">
                          <h2 className="text-2xl font-bold uppercase text-black dark:text-white">Relatório de Inventário Patrimonial</h2>
                          <p className="text-sm text-gray-600 dark:text-gray-400">Data Base: {new Date().toLocaleDateString()}</p>
                      </div>
                      <table className="w-full text-sm">
                          <thead>
                              <tr className="border-b border-black dark:border-gray-600">
                                  <th className="text-left py-2">Plaqueta</th>
                                  <th className="text-left py-2">Descrição</th>
                                  <th className="text-left py-2">Localização</th>
                                  <th className="text-left py-2">Data Aq.</th>
                                  <th className="text-right py-2">Valor Atual</th>
                              </tr>
                          </thead>
                          <tbody>
                              {assets.map(a => (
                                  <tr key={a.id} className="border-b border-gray-100 dark:border-slate-800">
                                      <td className="py-2 font-mono">{a.code}</td>
                                      <td className="py-2">{a.description}</td>
                                      <td className="py-2">{a.costCenter}</td>
                                      <td className="py-2">{new Date(a.acquisitionDate).toLocaleDateString()}</td>
                                      <td className="py-2 text-right">R$ {(a.value - a.accumulatedDepreciation).toLocaleString('pt-BR', {minimumFractionDigits: 2})}</td>
                                  </tr>
                              ))}
                          </tbody>
                      </table>
                  </div>
              </Card>
          </div>
      );
      if (subView === 'MAPA') return <div className="text-center py-10 text-gray-500">Mapa de Depreciação Mensal e Acumulada.</div>;
      if (subView === 'TERMOS') return <div className="text-center py-10 text-gray-500">Emissão de Termos de Responsabilidade por Funcionário.</div>;
      return null;
  };

  const renderUtilitarios = () => (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-fadeIn">
          <Card title="Manutenção Global">
              <div className="space-y-4">
                  <button className="w-full text-left p-3 rounded bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-700 hover:border-gold transition-colors flex justify-between items-center">
                      <span>Alterar Taxas de Depreciação em Lote</span>
                      <Settings size={16} className="text-gray-400"/>
                  </button>
                  <button className="w-full text-left p-3 rounded bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-700 hover:border-gold transition-colors flex justify-between items-center">
                      <span>Reclassificação de Contas Contábeis</span>
                      <ArrowRightLeft size={16} className="text-gray-400"/>
                  </button>
              </div>
          </Card>
          <Card title="Encerramento">
              <div className="p-4 bg-red-50 dark:bg-red-900/10 rounded border border-red-200 dark:border-red-800">
                  <h4 className="font-bold text-red-800 dark:text-red-300 mb-2">Zeramento Anual</h4>
                  <p className="text-xs text-red-600 dark:text-red-400 mb-4">Esta rotina bloqueia movimentações em períodos anteriores e consolida o saldo patrimonial.</p>
                  <button className="bg-red-700 text-white px-4 py-2 rounded text-sm font-bold w-full hover:bg-red-800 transition-colors">Executar Zeramento</button>
              </div>
          </Card>
      </div>
  );

  return (
    <div className="flex flex-col h-full relative">
       {/* Top Navigation Bar */}
       <div className="bg-white dark:bg-slate-800 border-b border-gray-200 dark:border-slate-700 px-4 flex items-center gap-2 mb-6 rounded-lg shadow-sm">
           <NavDropdown 
             id="ARQUIVOS" 
             label="Arquivos (Cadastros)" 
             icon={<Archive size={16} />} 
             items={[
                 { id: 'CADASTRO_BENS', label: 'Bens e Ativos' },
                 { id: 'GRUPOS', label: 'Grupos e Índices' },
                 { id: 'LOCAIS', label: 'Centros de Custo' }
             ]} 
           />
           <NavDropdown 
             id="PROCESSOS" 
             label="Processos" 
             icon={<Activity size={16} />} 
             items={[
                 { id: 'DEPRECIACAO', label: 'Cálculo Depreciação' },
                 { id: 'CIAP', label: 'Crédito ICMS (CIAP)' },
                 { id: 'BAIXAS', label: 'Baixas e Transferências' },
                 { id: 'IMPAIRMENT', label: 'Avaliação Valor Justo' }
             ]} 
           />
           <NavDropdown 
             id="RELATORIOS" 
             label="Relatórios" 
             icon={<Printer size={16} />} 
             items={[
                 { id: 'INVENTARIO', label: 'Inventário Geral' },
                 { id: 'MAPA', label: 'Mapa de Depreciação' },
                 { id: 'TERMOS', label: 'Termos de Responsabilidade' }
             ]} 
           />
           <NavDropdown 
             id="UTILITARIOS" 
             label="Utilitários" 
             icon={<Settings size={16} />} 
             items={[
                 { id: 'GLOBAL', label: 'Alteração Global' },
                 { id: 'ZERAMENTO', label: 'Fechamento Anual' }
             ]} 
           />
       </div>

       {notification && ( <div className="fixed top-6 right-6 z-50 animate-bounce-in bg-green-500 text-white p-4 rounded shadow-lg flex items-center gap-2"> <CheckCircle2 size={20} /> {notification} </div> )}

       {/* Content Area */}
       <div className="flex-1">
           {activePillar === 'ARQUIVOS' && renderArquivos()}
           {activePillar === 'PROCESSOS' && renderProcessos()}
           {activePillar === 'RELATORIOS' && renderRelatorios()}
           {activePillar === 'UTILITARIOS' && renderUtilitarios()}
       </div>
    </div>
  );
};
