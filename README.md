# Forma 3D

Vitrine de modelos de Mario Marques. Inclui **Controle Nilton**, a partir do STL enviado, e quatro modelos gerados por código com Three.js.

## Abrir localmente

Execute `python3 -m http.server 3000` na raiz do repositório e acesse `http://localhost:3000`. O visualizador precisa de um navegador com WebGL 2. As imagens dos modelos servem como prévia quando a renderização 3D está indisponível.

## Adicionar um STL à coleção

O visualizador usa as cores embutidas nos STL binários compatíveis com a extensão Materialise Magics. Arquivos sem cor aparecem em cinza neutro.

1. Coloque o arquivo STL em `models/` e a imagem de prévia em `assets/`, com o mesmo identificador. Por exemplo, `models/minha-peca.stl` e `assets/minha-peca.webp`.
2. Acrescente uma entrada à lista `models` em `models.js`, seguindo o exemplo de **Controle Nilton**.
3. Envie a alteração para a branch `main`. O GitHub Pages serve a raiz dessa branch.

Os arquivos e dependências do visualizador usam caminhos relativos, compatíveis com o endereço do projeto no GitHub Pages. A licença do Three.js está em `vendor/THREE-LICENSE`.
