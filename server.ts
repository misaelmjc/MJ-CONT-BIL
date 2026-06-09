import express from 'express';
import path from 'path';
import cors from 'cors';
import { createServer as createViteServer } from 'vite';

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 5000;

  app.use(cors());
  app.use(express.json({ limit: '50mb' }));

// Simulate UUID 
const gerarUUID = () => Math.random().toString(36).substring(2, 15);

class WhatsAppService {
  url: string;
  apiKey: string;
  instance: string;

  constructor(url: string, apiKey: string, instance: string) {
    this.url = url.replace(/\/+$/, '');
    this.apiKey = apiKey;
    this.instance = instance;
  }

  formatarNumero(telefone: string) {
    let num = telefone.replace(/\D/g, '');
    if (!num.startsWith('55')) num = '55' + num;
    return num;
  }

  async verificarConexao() {
    try {
      const response = await fetch(`${this.url}/instance/connectionState/${this.instance}`, {
        headers: { 'apikey': this.apiKey }
      });
      const data = await response.json();
      return data?.instance?.state;
    } catch(e) {
      return 'error';
    }
  }

  async enviarTexto(numero: string, texto: string) {
    await fetch(`${this.url}/message/sendText/${this.instance}`, {
      method: 'POST',
      headers: { 'apikey': this.apiKey, 'Content-Type': 'application/json' },
      body: JSON.stringify({ number: numero, text: texto, delay: 1200 })
    });
  }

  async enviarDocumentoBase64(numero: string, base64: string, nomeArquivo: string, legenda: string) {
    await fetch(`${this.url}/message/sendMedia/${this.instance}`, {
      method: 'POST',
      headers: { 'apikey': this.apiKey, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        number: numero,
        options: { delay: 1200 },
        mediaMessage: {
           mediatype: 'document',
           caption: legenda,
           media: base64, // Format: data:application/pdf;base64,.....
           fileName: nomeArquivo
        }
      })
    });
  }

  delay(ms: number) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

  app.post('/api/obrigacoes/tarefas/:tarefaId/concluir', async (req, res) => {
    try {
      const { tarefaId } = req.params;
      const { enviarNotificacoes, editarTemplate, tarefa, anexos, contatos, evoConfig, resendConfig, autoSendSettings } = req.body;
      
      if (!enviarNotificacoes) {
         return res.json({ sucesso: true, envio: false, mensagem: 'Tarefa concluída. Envio de notificações desativado.' });
      }

      if (!anexos || anexos.length === 0) {
        return res.json({ sucesso: true, envio: false, motivo: 'sem_anexos_titulo', mensagem: 'Tarefa concluída — sem anexos para envio' });
      }

      if (!contatos || contatos.length === 0) {
        return res.json({ sucesso: true, envio: false, motivo: 'sem_contatos', mensagem: 'Tarefa concluída — nenhum contato' });
      }

      const agora = new Date();
      const hora = agora.getHours();
      const diaSemana = agora.getDay();
      
      const startHour = parseInt(autoSendSettings?.startHour?.split(':')[0] || '8');
      const endHour = parseInt(autoSendSettings?.endHour?.split(':')[0] || '18');

      const dentroHorario = hora >= startHour && hora < endHour && diaSemana >= 1 && diaSemana <= 5;
      
      if (!dentroHorario && autoSendSettings?.outOfHoursBehavior === 'schedule') {
        const proximoDiaUtil = new Date(agora);
        proximoDiaUtil.setHours(startHour, 0, 0, 0);
        if (diaSemana === 5) proximoDiaUtil.setDate(proximoDiaUtil.getDate() + 3);
        else if (diaSemana === 6) proximoDiaUtil.setDate(proximoDiaUtil.getDate() + 2);
        else proximoDiaUtil.setDate(proximoDiaUtil.getDate() + 1);

        return res.json({
          sucesso: true,
          envio: 'agendado',
          data_envio: proximoDiaUtil.toISOString(),
          mensagem: `Envio agendado para o próximo dia útil às ${startHour}h`
        });
      }

      const resultados = [];
      const whatsapp = new WhatsAppService(evoConfig?.apiUrl, evoConfig?.apiKey, evoConfig?.instanceName);
      
      let whatsAppConnected = false;
      if (evoConfig?.apiUrl && evoConfig?.apiKey) {
         const status = await whatsapp.verificarConexao();
         whatsAppConnected = (status === 'open');
      }

      for (const c of contatos) {
         // Template Parser
         let mensagem = editarTemplate || autoSendSettings?.defaultTemplate || 'Olá {{nome}}, segue anexo.';
         mensagem = mensagem
            .replace(/{{nome}}/g, c.nome)
            .replace(/{{obrigacao}}/g, tarefa.tipo_obrigacao)
            .replace(/{{competencia}}/g, tarefa.competencia)
            .replace(/{{empresa}}/g, tarefa.empresa_nome || 'Sua Empresa')
            .replace(/{{remetente}}/g, 'MJ CONT');

         let attachmentsText = anexos.map((a: any) => `- ${a.nomeArquivo}`).join('\n');
         mensagem = mensagem.replace(/{{anexos}}/g, attachmentsText);

         // WHATSAPP
         if (c.whatsapp && autoSendSettings?.whatsappEnabled && whatsAppConnected) {
            try {
               const numero = whatsapp.formatarNumero(c.whatsapp);
               await whatsapp.enviarTexto(numero, mensagem);
               
               for (const anexo of anexos) {
                  await whatsapp.enviarDocumentoBase64(numero, anexo.base64, anexo.nomeArquivo, tarefa.tipo_obrigacao);
                  await whatsapp.delay(2000);
               }
               resultados.push({ canal: 'whatsapp', contato: c.nome, status: 'enviado', envioId: gerarUUID() });
            } catch(e: any) {
               resultados.push({ canal: 'whatsapp', contato: c.nome, status: 'falhou', erro: e.message });
            }
         }

         // EMAIL
         if (c.email && resendConfig?.apiKey) {
            try {
               const toArray = [c.email];
               let finalSenderEmail = resendConfig.senderEmail || 'onboarding@resend.dev';
               const isFreeEmail = finalSenderEmail.endsWith('@gmail.com');
               if (isFreeEmail) finalSenderEmail = 'onboarding@resend.dev';

               const emailHtml = mensagem.replace(/\n/g, '<br/>');

               const resendResponse = await fetch('https://api.resend.com/emails', {
                 method: 'POST',
                 headers: { 'Authorization': `Bearer ${resendConfig.apiKey}`, 'Content-Type': 'application/json' },
                 body: JSON.stringify({
                   from: `${resendConfig.senderName || 'MJ CONT'} <${finalSenderEmail}>`,
                   to: toArray,
                   subject: `${tarefa.tipo_obrigacao} - ${tarefa.competencia}`,
                   html: emailHtml,
                   attachments: anexos.map((a: any) => ({ filename: a.nomeArquivo, content: a.base64.split(',')[1] }))
                 })
               });
               
               if(!resendResponse.ok) throw new Error('Resend API Error');
               
               resultados.push({ canal: 'email', contato: c.nome, status: 'enviado' });
            } catch(e: any) {
               resultados.push({ canal: 'email', contato: c.nome, status: 'falhou', erro: e.message });
            }
         }
      }

      return res.json({ sucesso: true, envio: true, resultados, mensagem: 'Tarefa concluída e envios realizados' });
    } catch(err: any) {
      return res.status(500).json({ sucesso: false, error: err.message });
    }
  });

  app.post('/api/webhook/whatsapp', (req, res) => {
    // 1. Recebe webhook da Evolution
    // 2. Registra leitura na timeline
    console.log('>>> [Webhook] Evento WhatsApp Evolution API recebido:', req.body);
    // Em um ambiente completo de DB, buscar o envio via ID (msgId) e setar como READ.
    // Retornamos 200 pro webhook da Evolution parar de retry
    res.status(200).send('OK');
  });

  // Simulated CRON JOB (PARTE 5: AGENDAMENTO AUTOMÁTICO)
  // Job que roda a cada 5 minutos
  setInterval(async () => {
     console.log('>>> [CRON] Processando envios agendados (Simulação)...');
     const agora = new Date();
     // Lógica de busca de "EnvioAgendado" com status pendente e data_agendada <= agora
     // ...
     // para cada envio:
     //   await enviarTexto(...)
     //   await enviarDocumento(...)
     //   update status = enviado
  }, 5 * 60 * 1000);

  app.post('/api/email/enviar', async (req, res) => {
    console.log('>>> [EmailController] Rota /api/email/enviar chamada');
    
    try {
      const { to, subject, html, attachments, apiKey, senderName, senderEmail } = req.body;

      if (!to || !subject || !html || !apiKey) {
        console.log('>>> [EmailController] Campos obrigatórios faltando');
        return res.status(400).json({ 
          error: 'Campos obrigatórios: to, subject, html, apiKey' 
        });
      }

      console.log('>>> [EmailController] Disparando FETCH para Resend para:', to);
      
      const cleanSenderEmail = (senderEmail || '').trim().replace(/[<>'"\s]/g, '');
      const cleanSenderName = (senderName || '').trim().replace(/[<>",;]/g, '');
      
      let finalSenderEmail = cleanSenderEmail || 'onboarding@resend.dev';
      
      if (finalSenderEmail !== 'onboarding@resend.dev' && !finalSenderEmail.includes('@')) {
         finalSenderEmail = `noreply@${finalSenderEmail}`;
      }

      const isFreeEmail = finalSenderEmail.endsWith('@gmail.com') || finalSenderEmail.endsWith('@hotmail.com') || finalSenderEmail.endsWith('@yahoo.com') || finalSenderEmail.endsWith('@outlook.com');
      
      if (isFreeEmail) {
        console.log(`>>> [EmailController] Remetente ${finalSenderEmail} é de provedor gratuito. Forçando uso de onboarding@resend.dev e definindo Reply-To`);
        finalSenderEmail = 'onboarding@resend.dev';
      }

      const toArray = Array.isArray(to) ? to : (typeof to === 'string' ? to.split(',').map((e: string) => e.trim()).filter(Boolean) : [to]);

      let fromField = finalSenderEmail;
      if (cleanSenderName && finalSenderEmail !== 'onboarding@resend.dev') {
         fromField = `${cleanSenderName} <${finalSenderEmail}>`;
      }

      console.log(`>>> [EmailController] fromField definido como: "${fromField}"`);

      const resendResponse = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          from: fromField,
          to: toArray,
          reply_to: isFreeEmail && senderEmail ? senderEmail : undefined,
          subject: subject,
          html: html,
          attachments: attachments,
        })
      });

      const responseData = await resendResponse.json();

      if (!resendResponse.ok) {
        let msg = responseData.message || 'Erro ao enviar via Resend API';
        if (msg.includes('The email address needs to follow the')) {
           msg = 'O email do remetente é inválido. Certifique-se de preencher corretamente no formato email@dominio.com.br';
        } else if (msg.includes('domain is not verified')) {
           msg = 'O domínio do remetente não está verificado na Resend. Verifique seu domínio (ex: @suaempresa.com.br) no painel da Resend.';
        } else if (msg.includes('You can only send testing emails to your own email address')) {
           msg = 'MODO DE TESTE RESEND: Como você ainda não configurou um domínio verificado, a Resend só permite enviar emails para o seu próprio endereço. Configure e verifique um domínio no painel da Resend.';
        }
        throw new Error(msg);
      }

      console.log('>>> [EmailController] Email processado com sucesso. ID:', responseData.id);

      return res.json({ 
        sucesso: true, 
        message: 'Email enviado via Resend backend (fetch)',
        data: responseData,
        id: responseData.id
      });

    } catch (error: any) {
      console.error('>>> [EmailController] Erro:', error);
      return res.status(500).json({ 
        error: 'Erro interno ao processar email',
        message: error.message 
      });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    // Serve static files in production
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0" as any, () => {
    console.log(`Server running on port ${PORT}`);
  });
}

startServer();
