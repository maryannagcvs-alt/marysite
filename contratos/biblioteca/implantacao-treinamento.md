---
{"slug": "implantacao-treinamento", "nome": "Contrato de implantação, configuração e treinamento", "categoria": "principal", "tipo": "A", "descricao": "Implantação de sistema (da MA RY ou de terceiros), configuração inicial, importação de dados e treinamento de usuários, com escopo fechado de horas ou entregas.", "versao": "1.0", "anexos": ["anexo-escopo", "credenciamento-acessos", "dpa", "termo-entrega-aceite"], "operacao": ["valor", "inicio"], "revisao_humana": ["Importação de dados pessoais: qualidade e base legal dos dados de origem (responsabilidade do controlador)."]}
---
# CONTRATO DE PRESTAÇÃO DE SERVIÇOS DE IMPLANTAÇÃO, CONFIGURAÇÃO E TREINAMENTO

{{bloco:partes}}

## [necessaria] Objeto
- Este contrato tem por objeto a implantação, pela CONTRATADA, do sistema **{{contrato.nome_sistema}}** no ambiente do(a) CONTRATANTE, compreendendo as atividades listadas a seguir e no Anexo de Escopo, Prazos e Valores: {{contrato.escopo}}
- A implantação abrange, quando previstas no escopo: (a) levantamento das regras do(a) CONTRATANTE; (b) parametrização e configuração inicial; (c) importação de dados a partir de planilhas no modelo fornecido pela CONTRATADA; (d) treinamento de usuários; (e) acompanhamento assistido nos primeiros dias de uso.
- O treinamento compreende **{{contrato.horas_treinamento|4}} hora(s)**, em até {{contrato.turmas|2}} turma(s), on-line, com material de apoio. Treinamentos adicionais e de novos usuários serão orçados.
- **Não estão incluídos**: {{contrato.nao_incluso|licença ou assinatura do sistema; desenvolvimento de funcionalidades; saneamento de dados de origem; integrações não listadas; suporte após o período de acompanhamento}}.

## [necessaria] Dados para importação
- O(A) CONTRATANTE fornecerá os dados no formato do modelo e é responsável pela sua **exatidão, completude e licitude**, inclusive pela base legal para o tratamento dos dados pessoais neles contidos, como controlador. A CONTRATADA atua como operadora na importação.
- A CONTRATADA fará validações básicas de formato e informará inconsistências encontradas, mas **não corrige nem completa dados de origem**, salvo contratação específica. Importações repetidas por erro nos arquivos do(a) CONTRATANTE, além de {{contrato.importacoes|2}} tentativas, serão orçadas.

## [necessaria] Conclusão e aceite
- Concluídas as atividades, a CONTRATADA apresentará o Termo de Entrega e Aceite, com a lista do que foi configurado, importado e treinado. **O aceite deve ser expresso**; o silêncio não equivale a aceite, mas, decorridos {{contrato.prazo_aprovacao_dias|5}} dias úteis sem manifestação, considera-se cumprida a obrigação para fins de cobrança, e o(a) CONTRATANTE conserva o direito de apontar falhas na execução nos prazos legais.
- Ausências de usuários nos treinamentos agendados, quando não avisadas com 24 horas de antecedência, contam como treinamento realizado.

## [necessaria] Resultados
- A implantação prepara o sistema para uso, mas **o resultado operacional depende da adoção pelos usuários, da qualidade dos dados e dos processos do(a) CONTRATANTE**, que não são garantidos pela CONTRATADA.

{{bloco:terceiros-tecnologia}}

## [necessaria] Preço
- Pela implantação, o(a) CONTRATANTE pagará **{{contrato.valor}}** ({{contrato.valor_extenso}}), nas seguintes condições: {{contrato.condicoes_pagamento}}.

{{bloco:financeiro}}

{{bloco:prazos}}

## [necessaria] Prazo e vigência
- A implantação será concluída em até {{contrato.prazo_entrega}}, contado da data de início efetiva, prorrogado na forma da cláusula de prazos. Este contrato vigora até a conclusão e a quitação; o período de acompanhamento assistido, se previsto, é de {{contrato.acompanhamento|15 (quinze) dias corridos}} após o aceite.
- Em caso de desistência, são devidas as atividades realizadas, e valores de atividades não iniciadas serão devolvidos em até 10 (dez) dias úteis.

{{bloco:confidencialidade}}

{{bloco:lgpd}}

{{bloco:atendimento}}

{{bloco:finais}}
