# Passagem de bastão (22/12/2026)

Leia isto antes de continuar o projeto. O repositório é **público**: não grave aqui dados de clientes, e-mails, chaves ou a lista de lojas.

## Como trabalhar com o dono do projeto
- É o Felipe, que cria sites para pequenos negócios. Escreve em português, muitas vezes ditando. Responda em português simples e curto.
- O app é pessoal e privado. Usa mais no celular. Visual: verde escuro e preto suave.
- Sem PR, a não ser que peça. Branch de trabalho: `claude/pensive-gates-q2azy0` (o trabalho está nele).

## O que existe
| Pasta | O que é |
|---|---|
| `prospector/` | O app. Artefato "Prospector de empresas": https://claude.ai/artifact/DsPa3hqcgCHqcChK8ftgBs (só o dono abre) |
| `enviador/` | Programa para o computador que envia a fila da campanha pelo WhatsApp. Ver `enviador/LEIA.txt` |
| `.claude/skills/site-para-cliente/` | Skill que pesquisa uma loja, monta um site de exemplo e escreve as mensagens |
| `clientes/` | Sites de exemplo. Fora do git de propósito |
| `cliente-artifact.html`, `index.html` | Página de apresentação para o cliente |
| `video/` | Vídeo vertical 3D para o Instagram |

Arquivos principais do app: `app.js` (busca, mapa, conferência de sites, telas), `campanhas.js` (fila do dia, sequência, ritmo, ponte com o enviador), `sync.js` (banco e aparelhos), `base.js` e `enderecos.js` (lojas e endereços do Brasil).

## Regras que o dono pediu
- Só mostrar loja **sem site**, **com telefone** e com WhatsApp ou Instagram.
- Nunca marcar "sem site" sem duas pesquisas completas (6 ou mais buscas, depois 5 ou mais). Já houve erro e isso irritou.
- Página de pedidos ou agendamento fica em grupo separado.
- Mensagem curta: 2 linhas, até 22 palavras.

## Publicar o app
- Use `publish_files` no artefato, só com os arquivos que mudaram, a partir da versão atual (`get_artifact`).
- O artefato está quase no limite de tamanho (256 MiB): não adicione dados grandes.
- Diga "atualizei o artefato", não "publiquei".

## Tarefa agendada
"Prospector: conferir sites" (`trig_01CvKut73paaqenncgZmPXG4`), ligada, aos 51 minutos de cada hora. Confere lojas quando o app está fechado. Lê e grava no banco do artefato. As outras tarefas da conta não são deste projeto.

## Onde paramos
- Campanhas completas no app e envio automático pelo computador: feitos e enviados ao GitHub.
- O enviador **nunca foi testado com o WhatsApp de verdade** (só com um falso). O dono ainda não disse se tem computador, nem se é Windows ou Mac.
- O WhatsApp proíbe envio automático e pode bloquear o número. Foi avisado, com a sugestão de um chip separado.
- Primeiro teste real: campanha com uma loja só, apontando para um número do próprio dono.

## O que falta testar
- A conferência de sites feita com o app aberto, com pesquisas de verdade.
- A skill em outros ramos (só foi testada com um salão).

## Testes
Os testes automáticos ficaram na pasta temporária da sessão e **não estão no repositório**. Para mudar o app ou o enviador, refaça-os: Playwright com um `window.claude` falso (banco, usuário, pesquisa) e relógio simulado para as datas; o enviador aceita um WhatsApp falso via `criaEnviador`.
