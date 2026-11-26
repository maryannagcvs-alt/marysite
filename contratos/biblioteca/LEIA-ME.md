# Biblioteca de minutas da MA RY

Minutas integrais usadas pela **Central Jurídica** (`src/juridico.js`). Cada arquivo `.md` desta pasta é um modelo; a pasta `blocos/` guarda cláusulas reutilizadas por vários modelos (partes, financeiro, LGPD, disposições finais etc.).

**Situação de todas as minutas: Em revisão jurídica.** Nenhuma pode ser enviada a cliente antes de um advogado inscrito na OAB revisar e de a Mary marcar o modelo como "Aprovado para uso" na Central Jurídica. Pontos de revisão: `REVISAO-JURIDICA.md`.

## Formato de cada arquivo

```
---
{ "slug": "...", "nome": "...", "categoria": "principal | complementar | termo | politica",
  "tipo": "A | B", "declaracao": "ciencia | concordancia | autorizacao | solicitacao",
  "descricao": "...", "versao": "1.0", "anexos": [...], "revisao_humana": [...] }
---
# TÍTULO

Texto livre de abertura (não numerado).

## [necessaria] Título da cláusula
- Parágrafo numerado automaticamente (vira 1.1, 1.2...).
  - Alínea (vira a, b, c...).

## [recomendada] Outra cláusula
## [opcional:chave] Cláusula que pode ser retirada na geração
```

- **Tipo A**: contrato principal e instrumentos bilaterais. Exige assinatura eletrônica. Sem integração com serviço de assinatura, o sistema mostra "Assinatura pendente" e só marca "Assinado" depois que a MA RY registra a evidência (PDF assinado e conferido em validar.iti.gov.br).
- **Tipo B**: termos, políticas e notificações. Aceite por caixa de seleção, nunca pré-marcada, com a declaração própria do termo (ciência, concordância, autorização ou solicitação).
- **Classes de cláusula**: `necessaria` = legalmente necessária ou essencial à validade e à segurança do negócio; `recomendada` = comercialmente recomendada; `opcional` = pode ser retirada na geração (`[opcional:chave]`).
- **Campos**: `{{grupo.campo}}` é preenchido pelo cadastro do cliente, pelo CRM, pelos Dados da MA RY ou pelos parâmetros da geração. `{{campo|valor}}` usa o valor sugerido quando nada for informado. Campo vazio vira **[PREENCHER: ...]**, e o documento não pode ser enviado. Lista completa: `campos.json`.
- **Blocos**: `{{bloco:nome}}` insere o arquivo `blocos/nome.md` no ponto indicado.
- `{{assinaturas}}` insere o quadro de assinaturas; `{{aceite}}` insere a orientação de aceite eletrônico (tipo B).

Não há dados reais aqui: CPF, CNPJ, endereço, conta bancária e valores sempre vêm do cadastro ou ficam pendentes.
