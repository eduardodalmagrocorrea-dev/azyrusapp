# AZYRUS

PWA pessoal para iPhone com hábitos, tarefas, metas, treinos, dieta e finanças.

## Rodar
Requer Node 18+.

```bash
npm install
npm run dev
```

## Testar build/PWA

```bash
npm run build
npm run preview
```

O Service Worker é ativado no build/preview.

## Publicar

1. Envie o projeto para um repositório GitHub.
2. Importe o repositório na Vercel.
3. Abra o endereço publicado no Safari do iPhone.
4. Compartilhar → Adicionar à Tela de Início.

## Dados

Os dados ficam localmente no navegador/app. Use **Mais → Exportar dados** para manter um backup JSON.

### Fisioterapia no calendário

Registre presença, falta ou dia sem sessão apenas no dia atual. Cada
check-in exige uma foto capturada ao vivo no aplicativo (sem seletor de
arquivos); o GPS é opcional. Ao capturar, o navegador calcula SHA-256 da foto
e o servidor devolve uma assinatura HMAC com o horário do recebimento,
o dia de Brasília, o status e o hash. A verificação posterior recomputa o
hash e valida a assinatura no servidor. O horário não usa o relógio do
aparelho e registros certificados não são editáveis pela interface.

A certificação exige internet. Fotos/GPS ficam no IndexedDB; a API recebe
apenas hash, data, status e o comprovante para verificação. Registros antigos
não são certificados retroativamente. A assinatura detecta alteração dos
dados originais, mas não é prova independente de presença física nem de
captura ao vivo contra alguém que controla o cliente/servidor. A rotação do
AUTH_SECRET impede a verificação de assinaturas antigas. Os registros não
entram na exportação JSON atual nem sobrevivem à limpeza do armazenamento.

Ative o lembrete no cartão de Fisioterapia. Ele usa a sincronização de push
existente, diariamente às 18h30 (America/Sao_Paulo), sem virar um hábito
visível. O toque na notificação abre o calendário. O opt-in é por aparelho.

Teste isolado: `node tests/physiotherapy-local.cjs`.

### Alterações em lote na AZYRUS AI

Cada comando pode reunir até 100 operações. A prévia compara os valores atuais
com os propostos e pede uma escolha quando vários registros têm o mesmo nome
na mesma categoria. O comando inclui um catálogo de nomes, tipos e contagens
de homônimos, limitado a 1.000 nomes distintos por tipo no total.

Uma única transação do IndexedDB salva o lote confirmado. As notas existentes
são lidas do armazenamento anterior até a primeira gravação de notas no
IndexedDB. A cópia anterior permanece no aparelho.

A API interpreta comandos com o Gemini 3.5 Flash-Lite. Valida cada proposta,
normaliza formatos inequívocos e faz no máximo uma nova consulta para tentar
corrigir a resposta. Propostas válidas permanecem na prévia e as demais
aparecem como pendências. A confirmação de gravação vem do aplicativo depois
que o IndexedDB conclui a transação.

Os testes locais simulam o Gemini e o IndexedDB. O teste separado
`node tests/ai-gemini-live.cjs` envia comandos fictícios ao modelo real quando
`GEMINI_API_KEY` está disponível no ambiente do processo. Ele cobre um
comando simples e um lote em todas as categorias, sem gravar registros.

Não há login, comunidade, analytics ou servidor próprio.
