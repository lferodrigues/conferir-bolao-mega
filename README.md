<p align="center"><img src="public/capa.jpg" alt="Confere-Mega" width="640"></p>

# Confere-Mega

Confira jogos de todas as loterias da CAIXA pelo PDF ou pela foto dos recibos. O sistema lê os números, busca o resultado oficial e mostra, jogo por jogo, quais ganharam. Na Mega-Sena: **quadra** (4 acertos), **quina** (5) ou **sena completa** (6).

<p align="center"><a href="https://feliperodrigues.net"><img src=".github/marca-felipe-rodrigues.svg" alt="Felipe Rodrigues, analista de sistemas e segurança da informação" width="230"></a></p>

Projeto open source, criado por **Felipe Rodrigues**: [feliperodrigues.net](https://feliperodrigues.net)

![Tela da conferência](public/telas/conferir.webp)

## O que ele faz

- Lê PDF escaneado com vários recibos, comprovante do app da CAIXA, foto da galeria ou foto tirada na hora com a câmera do celular.
- Mostra o recorte do recibo ao lado das dezenas lidas, para você comparar e corrigir.
- Confere a quantidade de jogos com o valor pago impresso no recibo e avisa se faltar algum.
- Busca o resultado oficial pelo número do concurso ou aceita as dezenas digitadas. Se o concurso ainda não foi sorteado, ele avisa e nunca usa o sorteio anterior.
- Guarda os jogos por 90 dias, separados por usuário. O PDF e as fotos enviados ficam junto, para baixar nesse prazo (dá para desmarcar ao salvar).
- **Relatório em PDF** com os números sorteados, todos os jogos e os acertos de cada um. Pode levar um botão que abre o bolão pela internet, como visitante, sem login.
- Foto de perfil, convertida para WebP no aparelho e salva no banco.
- Cada pessoa ganha um @ no cadastro (editável em **Perfil**) e pode compartilhar bolões pelo @. Quem compartilha decide se a outra pessoa pode **apenas visualizar** ou também **adicionar**, **editar** e **remover** jogos e **baixar** os recibos.
- Aba **Meus jogos** com tudo em um lugar: feitos por você, compartilhados com você (e por quem) e os que você compartilhou.
- Privacidade conforme a LGPD: aceite no cadastro, aviso de cookies a cada login e tela **Meus dados** para ver, baixar e excluir tudo.
- **Vandinho**, a inteligência artificial do site, está na página inicial e em um botão em todas as telas. Ensina a usar o Confere-Mega e tira dúvidas sobre regras, preços e probabilidade das loterias da CAIXA. Ele não fala de outro assunto.
- Login com Google ou com e-mail e senha.
- PWA: instala no celular e no computador, com pop-up próprio.

## Loterias aceitas

| Loteria | Leitura do recibo | Ganha com |
| --- | --- | --- |
| Mega-Sena, Lotofácil, Quina, Lotomania, Dupla Sena | automática | todas as faixas da CAIXA; na Dupla Sena, nos dois sorteios |
| +Milionária, Dia de Sorte, Timemania | automática para os números; trevos, mês e time são informados na revisão | números e extras |
| Super Sete, Loteca, Loteria Federal | digitada, ou com a IA (opcional) | colunas, partidas, prêmios principais e derivados |

O sistema descobre a loteria pela quantidade de números, pelo valor pago e pelo concurso impresso. Dá para trocar na revisão. Se um PDF tiver recibos de loterias diferentes, cada uma vira um bolão.

O leitor foi conferido com recibos reais só da **Mega-Sena**. Nas outras loterias, os testes usam recibos simulados com a mesma fonte.

## Como colocar no ar

### 1. Firebase (obrigatório)

No [console do Firebase](https://console.firebase.google.com/project/confere-mega-sena), projeto `confere-mega-sena`:

1. **Authentication > Método de login**: ative **E-mail/senha** e **Google**.
2. **Authentication > Configurações > Domínios autorizados**: adicione o endereço do site no Vercel (por exemplo, `conferir-bolao-mega.vercel.app`) e o seu domínio próprio, se tiver.
3. **Realtime Database > Regras**: apague o que estiver lá, cole o conteúdo de [`database.rules.json`](database.rules.json) e publique.

**Atualizou o projeto? Refaça o passo 3.** O @, o compartilhamento, as permissões, o registro do aceite, a foto de perfil, os recibos para baixar, o link de visitante e as loterias além da Mega-Sena só funcionam com a versão mais nova das regras.

Sem o passo 3, o banco fica fechado para todos ou aberto para qualquer pessoa, dependendo de como foi criado.

### 2. Vercel

Em [vercel.com/new](https://vercel.com/new), importe este repositório e clique em **Deploy**. Não precisa mudar nenhuma configuração.

### 3. Variáveis de ambiente (opcionais)

Em **Settings > Environment Variables** do projeto no Vercel. Depois de salvar, faça um novo deploy.

| Variável | Para que serve |
| --- | --- |
| `GROQ_API_KEY` | Liga a IA do Vandinho e o botão "Reler com IA", que lê fotos difíceis e nomes escritos à mão |
| `GROQ_MODELO` | Troca o modelo que lê imagens. Padrão: `qwen/qwen3.8-27b` |
| `GROQ_MODELO_VANDINHO` | Troca o modelo do Vandinho. Padrão: `openai/gpt-oss-120b` |
| `FIREBASE_SERVICE_ACCOUNT` | JSON da conta de serviço, em uma linha, para a limpeza diária dos jogos vencidos |
| `CRON_SECRET` | Senha longa qualquer, usada pelo Vercel para chamar a limpeza |

Nunca coloque essas chaves no código. A configuração do Firebase em `src/dados/firebase.js` é pública por natureza: quem protege os dados são as regras do banco.

**Sobre os 90 dias:** os jogos vencidos são apagados quando o dono abre o sistema. Com `FIREBASE_SERVICE_ACCOUNT` e `CRON_SECRET`, uma rotina diária apaga também os de quem nunca mais entrou.

## Rodar no computador

Precisa do Node.js 22 ou mais novo.

```bash
npm install
npm run dev     # abre em http://localhost:5173
npm test        # testes do leitor, da conferência e das rotas
npm run build
```

`npm run dev` não executa as rotas em `/api`. Para testá-las, use `npx vercel dev`.

## Como a leitura funciona

1. PDF com texto: os números são extraídos direto.
2. PDF escaneado ou foto: `src/leitor/recibo.js` procura as linhas de dezenas pelo espaçamento e lê cada dígito com uma rede neural pequena (cerca de 14 KB), treinada para a fonte larga do terminal da lotérica. Funciona com o recibo de cabeça para baixo, deitado ou levemente torto. Depois, `src/leitor/interpretar.js` junta as linhas em jogos e descobre a loteria.
3. Se não achar um recibo, usa o Tesseract, que lê o comprovante do app e listas impressas.
4. Só se a pessoa tocar em "Reler com IA", a imagem daquela página é enviada ao Groq.

Os passos 1 a 3 acontecem no aparelho da pessoa.

O leitor procura o **recibo impresso**. O volante preenchido à caneta não é lido, porque não comprova a aposta.

## Como o Vandinho funciona

O que ele sabe sobre o site está em `src/comum/ajuda.js`: assuntos, respostas, para onde levar a pessoa e as sugestões de cada tela. **Mudou uma tela ou o nome de um botão? Atualize esse arquivo.** Ele não tem acesso à conta nem aos jogos de ninguém.

As probabilidades são calculadas em `src/comum/loterias.js`, não pela IA. A rota `/api/vandinho` manda para o Groq só a ajuda e os fatos ligados à pergunta, o nome da tela e a instrução de não sair do assunto. Sem `GROQ_API_KEY`, ou se o Groq falhar, ele responde às perguntas mais comuns com o próprio cálculo.

A rota é aberta a visitantes, então tem limites: só aceita chamadas do próprio site, perguntas de até 400 letras e 15 perguntas a cada 5 minutos por endereço de internet. Esse último limite vale por instância do servidor; para uma trava mais forte, defina também um limite de gasto na conta do Groq.

Preços e dias de sorteio foram conferidos em dezembro de 2026. Se a CAIXA mudar, atualize `src/comum/loterias.js`.

## Como o compartilhamento funciona

| Caminho no banco | O que guarda |
| --- | --- |
| `arrobas/{@}` | de quem é cada @, para não repetir |
| `publico/{pessoa}` | nome e @, que outros usuários podem ver |
| `membros/{dono}/{bolao}/{pessoa}` | quem tem acesso ao bolão e o que pode fazer: `adicionar`, `editar`, `remover` |
| `comigo/{pessoa}/{bolao}` | atalho para os bolões recebidos |

Um usuário só encontra outro digitando o @ exato: não dá para listar as pessoas cadastradas.

As permissões são garantidas pelas regras do banco, não só pela tela. Quem edita também lança o resultado. Só o dono muda o nome, apaga o bolão ou dá acesso a alguém, e um convidado não consegue remover o último jogo.

## Arquivos dos recibos e foto de perfil

| Caminho no banco | O que guarda |
| --- | --- |
| `arquivos/{dono}/{bolao}/{arquivo}` | nome, tipo e tamanho |
| `conteudos/{dono}/{bolao}/{arquivo}` | o arquivo, em pedaços de texto (base64) |
| `publico/{pessoa}/foto` | avatar em WebP, 192 x 192 |

- O PDF é guardado como veio; a foto do recibo vira WebP para ocupar menos espaço. O limite é de 12 MB por arquivo.
- Só o dono baixa, ou quem ele liberar em **Baixar recibos**. Depois de 90 dias, as regras do banco bloqueiam o download.
- Tudo fica no Realtime Database porque o Cloud Storage não está no plano grátis do Firebase. Esse plano dá 1 GB guardado e 10 GB baixados por mês, somando todos os usuários. O base64 ocupa um terço a mais que o arquivo.
- Recibos podem ter CPF e conta bancária. Configure a limpeza diária (`FIREBASE_SERVICE_ACCOUNT` e `CRON_SECRET`), senão os vencidos só são apagados quando o dono abrir o sistema.

## Relatório em PDF e link de visitante

O PDF é montado no aparelho (`src/relatorio.js`, com a biblioteca `pdf-lib`) e funciona para todas as loterias.

O botão do PDF abre `/v/{token}`. O token tem 22 caracteres sorteados e fica em `visitas/{token}`, que aponta para o bolão. Só o dono liga ou desliga o link, e ninguém consegue listar os tokens. O visitante só lê: jogos, nomes e resultado. Recibos, perfis e permissões continuam fechados. O link para no fim dos 90 dias.

## Privacidade e LGPD

| Onde | O que faz |
| --- | --- |
| `/privacidade`, `/termos`, `/cookies` | os documentos, abertos a qualquer visitante |
| Cadastro | duas caixas desmarcadas: idade e aceite. A versão e a hora ficam em `usuarios/{pessoa}/aceite` |
| Aviso de cookies | na primeira visita e a cada login. O Google Analytics só é carregado com permissão |
| `/meus-dados` | ver, baixar (JSON), corrigir e excluir jogos ou a conta inteira |

Tudo o que os textos dizem sobre dados e cookies vem de `src/comum/privacidade.js`. Se o tratamento mudar, atualize esse arquivo e a `VERSAO`: o site pede o aceite de novo a todos.

**Se você publicar a sua própria cópia**, troque `RESPONSAVEL` e `CONTATO` nesse arquivo, porque você passa a ser o controlador dos dados. Os textos são um ponto de partida e não substituem a revisão de um advogado.

Na conta do Groq, ative **Zero Data Retention** em *Data Controls* para que ele não retenha imagens nem perguntas. Se ativar, ajuste os prazos em `src/comum/privacidade.js`.

## Estrutura

```
api/                  rotas do Vercel: resultado, Vandinho, leitura com IA, limpeza
database.rules.json   regras de segurança do banco
public/               logo, ícones, manifesto, service worker e telas da landing page
src/comum/            conferência, probabilidades, Vandinho, ajuda do site e resultados
src/dados/            Firebase, resultado e IA
src/leitor/           leitura de PDF e foto
src/partes/           câmera, perfil, recibos, compartilhamento, permissões, cookies, Vandinho e outras peças
src/telas/            landing page, documentos, login, cadastro, meus jogos, envio, conferência e meus dados
testes/               testes automáticos, com recibos inventados
```

## Contribuir

Abra uma *issue* contando o problema ou mande um *pull request*. **Não envie recibos reais**: eles podem ter nome, CPF e conta bancária. O `.gitignore` já bloqueia PDFs.

## Aviso

Projeto independente, sem ligação com a CAIXA. O recibo impresso é o único comprovante da aposta. Confirme prêmios em uma lotérica ou nos canais oficiais.

## Licença

[MIT](LICENSE)
