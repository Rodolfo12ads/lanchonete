# Lanchonete Spark V8 — Entrega e retirada

Atualização incremental baseada nos arquivos V7 entregues anteriormente. Preserve a pasta do projeto, `.env`, `.firebaserc`, dependências, arquivos de versões anteriores e todos os dados no Firebase. Não exclua a pasta src. Não requer Functions, Storage, API de mapas ou novas dependências. Faça backup da versão V7 local e das regras publicadas antes de substituir arquivos. Caso tenha editado os mesmos arquivos por conta própria, compare antes de sobrescrever.

## Instalação
Pare o Vite (Ctrl+C) e extraia este ZIP na raiz `C:\Projetos\lanchonete`. Autorize a substituição dos arquivos. Execute no PowerShell:

```powershell
cd C:\Projetos\lanchonete
node --test tests/domain.test.mjs tests/dashboard.test.mjs tests/appearance.test.mjs tests/offers.test.mjs tests/delivery.test.mjs
npm run build
$jdk = Get-ChildItem 'C:\Program Files\Microsoft' -Directory -Filter 'jdk-21*' | Sort-Object Name -Descending | Select-Object -First 1
if (-not $jdk) { throw 'JDK 21 nao encontrado' }
$env:JAVA_HOME = $jdk.FullName
$env:Path = "$env:JAVA_HOME\bin;$env:Path"
firebase emulators:exec --only firestore --project demo-lanchonete "node --test tests/firestore.rules.test.mjs"
```

Se faltar @firebase/rules-unit-testing, execute `npm install --no-save --package-lock=false @firebase/rules-unit-testing@5` antes do emulador. Esperado: 26 testes unitários e 12 testes contabilizados no Firestore (11 subtestes mais teste pai). Os PERMISSION_DENIED de assertFails são esperados; qualquer teste com falha deve ser investigado. Em particular, o teste de entrega válida com quatro produtos deve passar sem ultrapassar o limite de expressões do Firestore. Os 26 testes unitários e a análise sintática JS/JSX passaram no ambiente de criação. O build completo e o emulador ainda não foram executados nele. Não publique se houver falhas.

Após os testes aprovados e a conferência de compatibilidade com outras versões em uso, execute:

```powershell
firebase deploy --only firestore:rules --project lanchonete-41a32
npm run dev
```

Não é necessário publicar índices, Functions, Storage ou Hosting. Nenhum envio ao GitHub foi feito. Use a V8 para administrar os novos pedidos; V7 e anteriores não mostram seus dados de entrega corretamente.

## Configuração do proprietário
1. Abra http://localhost:5173/burger-house/admin usando a conta proprietária e vá em **Entrega e retirada**.
2. Cadastre bairros: Centro (R$ 5,00), Jardim São Carlos (R$ 7,00), e outro bairro de teste com taxa R$ 0,00. Estes são exemplos, não taxas reais. Inclua a cidade no nome se atender mais de uma localidade. Salve cada bairro e mantenha-o ativo.
3. Defina pedido mínimo R$ 20,00, prazo estimado 40 minutos e habilite entrega. Salve. A loja precisa também estar aceitando pedidos nas configurações gerais.
4. Abra o cardápio com uma conta cliente. Adicione produtos, escolha entrega, selecione um bairro, informe rua, número (ou S/N), complemento opcional e telefone. Confira subtotal, taxa e total. O pedido mínimo usa o subtotal, sem taxa. Tente um pedido abaixo do mínimo e um com retirada, que não tem taxa nem mínimo de entrega.
5. Confira o endereço, taxa, pagamento, prazo e modalidade em Meus pedidos e na Central de pedidos. Use o filtro Entrega e retirada. Confirme recebimento somente quando o dinheiro for efetivamente recebido; o fluxo de status é o mesmo de antes.
6. Altere a taxa de um bairro, recarregue o cardápio e confirme que pedidos futuros usam a nova taxa e os antigos mantêm o valor original. Desative a entrega e confira que a retirada continua. Teste com a segunda loja e uma conta não proprietária.

## Arquitetura e limites
- `stores/{slug}/preferences/delivery`: enabled, minimumCents, etaMinutes; ausente = delivery desativado.
- `stores/{slug}/deliveryZones/{id}`: name, feeCents, active; somente o proprietário escreve, e bairros ativos são públicos para a loja ativa.
- `stores/{slug}/orders/{id}`: retirada permanece no formato antigo. Entrega acrescenta o mapa `delivery` com bairro, taxa, prazo e endereço/telefone. `totalCents` inclui a taxa. O dashboard de recebimentos considera o total recebido (incluindo entrega); ainda não separa custo de frete, receita de produtos e lucro.
- O serviço lê o preço dos produtos, configuração e bairro durante uma transação; regras verificam o preço, taxa, mínimo e pertencimento à loja no momento da criação. Pedidos antigos não são migrados. Endereço e taxa do pedido não podem ser alterados pelo aplicativo após criação. Somente o próprio cliente e proprietário autorizado da loja ativa podem ler pedidos, conforme as regras existentes. Acesso administrativo pelo console/IAM continua separado.
- O limite de 4 produtos/versões diferentes e 20 unidades por versão permanece. O caso máximo de entrega tem 7 documentos consultados pelas regras de criação: loja, 4 produtos, configuração de entrega e bairro. As regras têm limite adicional de expressões; é necessário confirmar no emulador. Nunca flexibilize a validação para contornar o limite.
- Não há cálculo por distância, GPS, confirmação automática do endereço ou integração com entregadores. A taxa é fixa pelo bairro escolhido; o estabelecimento precisa conferir se o endereço pertence ao bairro selecionado. O prazo é estimado, não rastreamento. A retirada sempre está disponível quando a loja está aberta. Pagamentos continuam manuais. Não foi adicionado um status específico de saída para entrega nesta etapa. O usuário deve proteger os dados pessoais dos clientes e definir política de retenção/privacidade antes do uso comercial.
