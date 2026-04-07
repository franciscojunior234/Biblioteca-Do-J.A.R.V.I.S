# J.A.R.V.I.S Books API

Um clone da interface da Netflix, mas focado na recomendação de Livros através da Inteligência Artificial.
Este projeto roda puramente com HTML, CSS e JavaScript sem back-end Node.js instalado.

## Como Usar:
1. Abra o arquivo `.env` e cole lá a sua CHAVE da API do Groq no lugar de `coloque_sua_chave_aqui`.
2. Como não possuímos um backend para compilação, você deve usar a extensão **Live Server** no VSCode para rodar o arquivo `index.html` ou simplesmente abrir o arquivo index.html no navegador (obs: abrir via "file://" pode restringir o JavaScript de ler o arquivo `.env`).
3. Cadastre um usuário no botão "Entrar", e ele ficará salvo no "banco.json" virtual através do LocalStorage do navegador.
4. Digite seus gostos na caixa de pesquisa principal e receba a indicação animada nos cartões como se fosse a Netflix!
