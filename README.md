# Forma 3D

Vitrine de modelos de Mario Marques, publicada no GitHub Pages. A página inicial destaca o primeiro modelo publicado. A coleção aparece quando há dois ou mais modelos publicados.

## Gerenciar publicações

Acesse [o painel de administração](https://mariomarques01.github.io/visual-3d/admin/) e conecte um [token de acesso pessoal de escopo restrito](https://github.com/settings/personal-access-tokens/new) do GitHub.

1. Em **Repository access**, selecione apenas **visual-3d**.
2. Em **Repository permissions → Contents**, selecione **Read and write**.
3. No painel, cole o token e clique em **Conectar**.

O painel permite publicar um STL de até 20 MB com miniatura automática, editar o nome e a categoria, ocultar e republicar. A alteração entra em um commit na branch `main` e o GitHub Pages atualiza o site. O token fica na memória da aba. Ocultar retira o modelo da vitrine e mantém os arquivos no repositório público.

STL binários compatíveis com a extensão Materialise Magics usam as cores embutidas. Para outros STL, o painel permite escolher uma cor ao publicar.

## Abrir localmente

Execute `python3 -m http.server 3000` na raiz e acesse `http://localhost:3000`. A renderização 3D usa WebGL 2. A licença do Three.js está em `vendor/THREE-LICENSE`.
