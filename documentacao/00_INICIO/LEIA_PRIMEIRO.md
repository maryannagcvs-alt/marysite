---
marca: "MA RY — Criatividade, Caos & Soluções"
versao: "1.0"
status: "modelo — preencher e aprovar antes de usar"
---

# MA RY OS — Instruções de implantação

Este pacote reúne documentos e formulários-modelo para cadastrar no MA RY OS. Os arquivos não representam contratos já assinados nem atos executados.

## Identidade
- Marca: **MA RY — Criatividade, Caos & Soluções**.
- Instagram: **@madosaas**.
- Paleta de referência atual: **#FEFFC7**, **#FB0790**, **#B03D9F**. Esta paleta não deve ser imposta à identidade dos clientes.
- Nena: atendimento comercial do site público.
- Nany: atendimento autenticado do cliente.
- Nana: secretária executiva e coordenação administrativa.
- Mary: alter ego, direção criativa e controle de qualidade.

## Regras essenciais
1. Crie uma **instância isolada por cliente**, substituindo campos `{{...}}` antes do uso.
2. Não envie os arquivos em `90_INTERNO_ADMIN` ao portal do cliente.
3. Documentos de caráter contratual, jurídico ou de privacidade são **minutas**, não instrumentos assinados: revisão jurídica e adequação ao contexto brasileiro antes de disponibilizar para assinatura.
4. Não gere informações fictícias, números de métricas ou prazos não confirmados.
5. Sempre mantenha aprovação humana necessária para publicação de conteúdos, mudanças contratuais e despesas fora de limites aprovados.
6. Não armazene senha, segredo de API, token ou credencial em formulários e documentos; use permissões oficiais e gerenciador de segredos.
7. Permita ao cliente visualizar apenas seus próprios registros, e mantenha trilha de auditoria e histórico de versões.
8. Os arquivos Markdown podem ser importados como modelos de documento; os JSON representam formulários e estruturas sugeridas, não dados de clientes preenchidos.

## Implantação sugerida
1. Importar `manifest.json` e cadastrar os modelos; atribuir permissões.
2. Converter os formulários da pasta `70_FORMULARIOS_JSON` em formulários nativos do sistema.
3. Configurar preenchimento de campos com dados reais confirmados.
4. Criar etapas de aprovação e assinatura para documentos jurídicos.
5. Conectar Nany à área autenticada do cliente e Nana ao painel administrativo.
6. Testar isolamento de clientes, edição, upload, histórico, aprovação e exportação.

## Marcadores comuns
`{{NOME_CLIENTE}}`, `{{RAZAO_SOCIAL_CLIENTE}}`, `{{CPF_CNPJ_CLIENTE}}`, `{{REPRESENTANTE_CLIENTE}}`, `{{EMAIL_CLIENTE}}`, `{{CONTATO_CLIENTE}}`, `{{NOME_PROJETO}}`, `{{SERVICO}}`, `{{ESCOPO}}`, `{{VALOR}}`, `{{DATA_INICIO}}`, `{{DATA_FIM}}`, `{{DATA_EMISSAO}}`, `{{PRAZO}}`, `{{LINK_PROJETO}}`, `{{ID_CONTRATO}}`, `{{RAZAO_SOCIAL_MARY}}`, `{{CNPJ_MARY}}`, `{{ENDERECO_MARY}}`, `{{REPRESENTANTE_MARY}}`.

**Campos não confirmados devem permanecer vazios, identificados como pendentes, e nunca ser preenchidos por suposição.**
