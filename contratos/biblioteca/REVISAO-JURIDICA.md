# Pontos para revisão jurídica humana

As minutas desta pasta foram redigidas com apoio de IA, com base na legislação brasileira citada em cada uma, e **não substituem a revisão de advogado(a) inscrito(a) na OAB**. Todas nascem com o estado **"Em revisão jurídica"** na Central Jurídica e não podem ser enviadas a clientes até a Mary marcar "Aprovado para uso", depois da revisão.

Cada modelo traz também, no próprio cabeçalho (`revisao_humana`), os pontos específicos dele, que aparecem na Central Jurídica.

## 1. Pontos gerais (valem para todas as minutas)

1. **Citações legais.** Conferir a redação atual de cada artigo citado. Foram citados apenas dispositivos conhecidos (Código Civil, CDC, LGPD, Lei de Direitos Autorais, Lei de Software, Lei da Propriedade Industrial, Marco Civil da Internet, Lei nº 14.063/2020, MP 2.200-2/2001, CPC art. 63, Decreto nº 7.962/2013). Nenhuma jurisprudência foi citada.
2. **Juros e correção (Lei nº 14.905/2024).** As minutas usam multa de 2%, juros de 1% ao mês e IPCA. Confirmar a adequação após as mudanças do Código Civil sobre juros legais e atualização monetária, especialmente para clientes pessoa física.
3. **Multa de 2% e art. 52, §1º, do CDC.** O limite é aplicado por cautela a todos os clientes consumidores. Avaliar se a MA RY quer um percentual diferente para contratos entre empresas.
4. **Foro (art. 63 do CPC, com a redação dada pela Lei nº 14.879/2024).** Confirmar que o foro escolhido tem pertinência com o domicílio das partes ou o local da obrigação, e manter a ressalva do consumidor.
5. **Contrato de adesão (art. 54 do CDC).** As cláusulas limitativas estão em negrito; conferir tamanho de fonte (mínimo corpo 12) no PDF final e se outras cláusulas precisam de destaque.
6. **Aceite eletrônico por caixa de seleção (documentos tipo B).** Confirmar quais documentos podem ser aceitos assim e quais exigem assinatura eletrônica avançada ou qualificada. Pela decisão da fundadora, todo contrato principal (tipo A) depende de assinatura com evidência.
7. **Assinatura pelo gov.br.** Confirmar o uso da assinatura avançada gov.br para contratos com empresas e a conferência em validar.iti.gov.br.
8. **LGPD.** Validar as bases legais indicadas por tratamento, a figura do encarregado (ou dispensa como agente de pequeno porte, conforme regulamento da ANPD), os prazos de guarda e a lista de suboperadores.
9. **Direitos autorais.** Validar a separação entre peça final (cessão), arquivo editável (não incluído), licença de elementos de terceiros e componentes próprios, e a interpretação restritiva (art. 4º da Lei nº 9.610/1998).
10. **Software (art. 4º da Lei nº 9.609/1998).** Na encomenda, as minutas estipulam a titularidade do código específico para o cliente após o pagamento, com licença perpétua dos componentes preexistentes da MA RY. Confirmar se é a política comercial desejada.
11. **Limitação de responsabilidade.** Só prevista para contratos entre empresas (software sob encomenda). Avaliar se deve constar em outros modelos.
12. **Inteligência artificial.** Acompanhar a regulação brasileira sobre IA e atualizar as minutas de agentes de IA e automação.

## 2. Campos que a MA RY precisa decidir ou preencher (nada foi inventado)

- **Atendimento aos sábados** (`empresa.atendimento_sabado`): ainda a definir. Enquanto vazio, todo documento que menciona horário de atendimento fica com campo pendente e não pode ser enviado.
- **Encarregado de dados** (`empresa.encarregado`) e **fornecedores que tratam dados** (`empresa.fornecedores_dados`), usados na Política de Privacidade.
- **Dados da MA RY** (razão social, CNPJ/CPF, endereço, e-mail) na Central → Clientes → Dados da MA RY.
- Em cada geração: valores, datas, quantidades, foro e demais parâmetros do contrato.

## 3. Classificação das cláusulas

Cada cláusula está marcada no próprio arquivo:

- **[necessaria]** legalmente necessária ou essencial à validade e à segurança do negócio;
- **[recomendada]** comercialmente recomendada;
- **[opcional:chave]** pode ser retirada na geração (por exemplo, `fidelidade` no social media e `multa_nda` no NDA).

O(a) advogado(a) revisor(a) pode reclassificar qualquer cláusula; basta editar o arquivo e importar a nova versão na Central Jurídica.
