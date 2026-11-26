---
{"slug": "automacao-integracoes", "nome": "Contrato de automação e integrações", "categoria": "principal", "tipo": "A", "descricao": "Criação de fluxos automatizados e integrações entre sistemas (planilhas, CRM, e-mail, mensageria, formulários), com mapeamento do processo, testes, monitoramento e regras para mensagens automáticas.", "versao": "1.0", "anexos": ["anexo-escopo", "homologacao-software", "credenciamento-acessos", "dpa"], "operacao": ["valor", "inicio"], "revisao_humana": ["Envio automático de mensagens a consumidores (e-mail, WhatsApp): regras das plataformas e base legal de comunicações de marketing.", "Responsabilidade por decisões tomadas por fluxos automatizados que afetem titulares (art. 20 da LGPD)."]}
---
# CONTRATO DE PRESTAÇÃO DE SERVIÇOS DE AUTOMAÇÃO E INTEGRAÇÕES

{{bloco:partes}}

## [necessaria] Objeto
- Este contrato tem por objeto o desenvolvimento e a configuração, pela CONTRATADA, das automações e integrações descritas a seguir e no Anexo de Escopo, Prazos e Valores, que indica para cada fluxo o gatilho, as etapas, os sistemas envolvidos, o resultado esperado e os pontos de intervenção humana: {{contrato.escopo}}
- **Não estão incluídos**: {{contrato.nao_incluso|assinaturas das ferramentas de automação e dos sistemas integrados; custos por mensagem, por execução ou por chamada de API; correção de dados de origem; novos fluxos não listados; monitoramento contínuo após a garantia}}.

## [necessaria] Mapeamento do processo e premissas
- Antes do desenvolvimento, a CONTRATADA documentará o processo a ser automatizado, a partir das informações do(a) CONTRATANTE, que validará o mapeamento. **Regras de negócio, exceções e responsáveis definidos no mapeamento validado constituem o escopo**; mudanças posteriores seguem o procedimento de alteração de escopo.
- As automações dependem de funcionalidades e limites das ferramentas e APIs de terceiros vigentes na data do desenvolvimento. Mudanças desses serviços podem exigir adaptação, que será tratada na garantia somente se decorrer de falha da CONTRATADA; nos demais casos, será orçada.

## [necessaria] Funcionamento, falhas e supervisão
- Os fluxos serão desenvolvidos com tratamento de erros e avisos de falha para o responsável indicado pelo(a) CONTRATANTE, conforme o Anexo. **Automações podem falhar** por instabilidade de terceiros, dados fora do padrão, limites de uso ou mudanças em sistemas integrados; o(a) CONTRATANTE deve acompanhar os avisos e manter procedimento manual alternativo para atividades críticas.
- Decisões que possam afetar de forma relevante clientes, colaboradores ou terceiros do(a) CONTRATANTE devem ter **revisão humana** antes de produzir efeitos, conforme definido no mapeamento. O(A) CONTRATANTE, como controlador, responde pelo atendimento ao direito de revisão de decisões automatizadas previsto no art. 20 da LGPD.
- **Envio automático de mensagens** a terceiros (e-mail, SMS, aplicativos de mensagem) só será configurado para contatos com base legal válida definida pelo(a) CONTRATANTE, com opção de descadastramento quando exigida, e respeitando as políticas das plataformas. A CONTRATADA poderá recusar fluxos que configurem envio massivo não solicitado.

## [necessaria] Testes e aceite
- Cada fluxo será testado em cenários definidos no Termo de Homologação, com dados de teste sempre que possível. O(A) CONTRATANTE terá {{contrato.prazo_homologacao|5}} dias úteis para testar e apontar falhas. **O aceite deve ser expresso**; sem aceite, o fluxo não será ativado em produção, e os prazos da CONTRATADA ficam suspensos.
- A ativação em produção por decisão do(a) CONTRATANTE equivale a aceite do fluxo ativado, sem prejuízo da garantia.

## [necessaria] Garantia
- A CONTRATADA corrigirá sem custo, por {{contrato.garantia_dias|60}} dias após o aceite, falhas dos fluxos em relação ao mapeamento validado. A garantia não cobre mudanças em ferramentas e APIs de terceiros, alterações feitas por outras pessoas nos fluxos ou sistemas, nem dados fora do padrão definido.

{{bloco:terceiros-tecnologia}}

## [necessaria] Titularidade dos fluxos e contas
- As automações serão criadas, sempre que possível, **em contas do(a) CONTRATANTE** nas ferramentas utilizadas. Após o pagamento integral, o(a) CONTRATANTE poderá usar, alterar e manter os fluxos entregues, por si ou por terceiros; scripts e componentes genéricos da CONTRATADA neles utilizados são licenciados de forma perpétua e não exclusiva para esse fim.
- Credenciais e chaves de API serão geradas pelo(a) CONTRATANTE em suas contas e informadas diretamente nas ferramentas, sem envio por mensagem. Ao final, o(a) CONTRATANTE deve revogar as chaves e permissões que não forem mais necessárias.

## [necessaria] Preço
- Pelos serviços, o(a) CONTRATANTE pagará **{{contrato.valor}}** ({{contrato.valor_extenso}}), nas seguintes condições: {{contrato.condicoes_pagamento}}.

{{bloco:financeiro}}

{{bloco:prazos}}

## [necessaria] Prazo e vigência
- O prazo estimado de entrega dos fluxos é de {{contrato.prazo_entrega}}, contado da data de início efetiva e da validação do mapeamento. Este contrato vigora até o fim da garantia e a quitação. Em caso de desistência, são devidas as etapas realizadas.

{{bloco:confidencialidade}}

{{bloco:lgpd}}

{{bloco:atendimento}}

{{bloco:finais}}
