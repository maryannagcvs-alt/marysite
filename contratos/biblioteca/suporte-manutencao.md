---
{"slug": "suporte-manutencao", "nome": "Contrato de suporte e manutenção", "categoria": "principal", "tipo": "A", "descricao": "Suporte técnico e manutenção corretiva, preventiva e pequenas evoluções de site, loja, sistema ou automação, por franquia mensal de horas, com tempos de resposta e backups.", "versao": "1.0", "anexos": ["anexo-escopo", "credenciamento-acessos", "dpa", "entrega-acessos-ativos"], "operacao": ["valor", "dia_vencimento", "inicio", "prazo_meses"], "revisao_humana": ["Responsabilidade por manutenção de sistema desenvolvido por terceiros (código desconhecido)."]}
---
# CONTRATO DE PRESTAÇÃO DE SERVIÇOS DE SUPORTE E MANUTENÇÃO

{{bloco:partes}}

## [necessaria] Objeto
- Este contrato tem por objeto a prestação, pela CONTRATADA, de serviços de suporte técnico e manutenção do(s) seguinte(s) ativo(s) digital(is) do(a) CONTRATANTE: **{{contrato.ativos}}**, nas modalidades abaixo e conforme o Anexo de Escopo, Prazos e Valores:
  - **manutenção corretiva**: diagnóstico e correção de falhas de funcionamento;
  - **manutenção preventiva**: atualizações de versões, extensões e dependências, verificação de backups e de certificados, conforme a periodicidade do Anexo;
  - **pequenas evoluções**: ajustes de conteúdo e de configuração e melhorias de baixa complexidade, dentro da franquia de horas;
  - **suporte**: orientação aos usuários do(a) CONTRATANTE pelos canais oficiais.
- A franquia mensal é de **{{contrato.horas_mes}} hora(s)**. Horas não utilizadas **não se acumulam** para meses seguintes, salvo previsão no Anexo. Horas excedentes só serão executadas com autorização prévia, ao valor de {{contrato.valor_hora_extra}} por hora.
- **Não estão incluídos**: {{contrato.nao_incluso|desenvolvimento de novos módulos ou funcionalidades de maior porte; reconstrução após ataque causado por falha de segurança do ambiente do cliente; custos de licenças, hospedagem e serviços de terceiros; recuperação de dados sem backup disponível}}.

## [necessaria] Abertura de chamados e tempos de resposta
- Os chamados devem ser abertos pelos canais oficiais, com descrição do problema, prints e passos para reproduzi-lo. Classificação e tempos de **primeira resposta**, contados em horário de atendimento:
  - **crítico** (ativo fora do ar ou funcionalidade essencial indisponível para todos): até {{contrato.resposta_critico|4 (quatro) horas úteis}};
  - **alto** (funcionalidade importante prejudicada, com alternativa): até {{contrato.resposta_alto|1 (um) dia útil}};
  - **normal** (dúvidas, ajustes e pequenas evoluções): até {{contrato.resposta_normal|2 (dois) dias úteis}}.
- Os tempos acima são de **resposta e início do atendimento**, não de solução, que depende da natureza do problema e, muitas vezes, de terceiros. A CONTRATADA manterá o(a) CONTRATANTE informado(a) do andamento.
- Fora do horário de atendimento, inclusive em feriados, não há atendimento humano, salvo plantão contratado no Anexo.

## [necessaria] Backups e segurança
- Quando incluído no Anexo, a CONTRATADA verificará a existência e a integridade dos backups com a periodicidade prevista e fará teste de restauração ao menos {{contrato.teste_restauracao|uma vez por trimestre}}. **A existência de backup depende do provedor de hospedagem ou do serviço de backup contratado pelo(a) CONTRATANTE.**
- A CONTRATADA aplicará as atualizações de segurança disponíveis em prazo razoável, mas **não há proteção absoluta** contra ataques, vulnerabilidades desconhecidas ou falhas de terceiros. Incidentes serão tratados como chamado crítico, e o trabalho de recuperação que exceder a franquia será orçado.

## [necessaria] Ativos desenvolvidos por terceiros
- Se o ativo tiver sido desenvolvido por terceiros, a CONTRATADA fará avaliação inicial de até {{contrato.horas_avaliacao|2}} hora(s), descontadas da franquia, e poderá recusar ou condicionar a manutenção de partes sem documentação ou com falhas estruturais, informando o motivo. A CONTRATADA não responde por falhas preexistentes ao início deste contrato, salvo as que se comprometer a corrigir.

{{bloco:terceiros-tecnologia}}

## [necessaria] Preço
- Pelos serviços, o(a) CONTRATANTE pagará o valor mensal de **{{contrato.valor}}** ({{contrato.valor_extenso}}), com vencimento todo dia **{{contrato.dia_vencimento}}**, a partir de {{contrato.inicio}}. O valor remunera a disponibilidade e a franquia de horas, e é devido ainda que não haja chamados no mês.

{{bloco:financeiro}}

## [necessaria] Vigência e encerramento
- Este contrato vigora por {{contrato.prazo_meses|12}} meses a partir de {{contrato.inicio}} e se renova automaticamente por prazo indeterminado, salvo manifestação contrária com {{contrato.aviso_previo_dias|30}} dias de antecedência. Qualquer das Partes pode encerrá-lo a qualquer tempo, sem multa, com o mesmo aviso prévio.
- No encerramento, a CONTRATADA entregará relatório dos acessos que possuía, para revogação, e o histórico de chamados, conforme o Termo de Entrega de Acessos e Ativos.

{{bloco:confidencialidade}}

{{bloco:lgpd}}

{{bloco:atendimento}}

{{bloco:finais}}
