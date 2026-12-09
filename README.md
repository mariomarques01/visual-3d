# Forma 3D

Vitrine de modelos de Mario Marques no GitHub Pages. A página inicial destaca o Controle Nilton enquanto ele estiver publicado. A coleção aparece quando há dois ou mais modelos publicados.

## Gerenciar publicações

Entre no GitHub com a conta **mariomarques01** e abra o [painel de administração](https://mariomarques01.github.io/visual-3d/admin/). O GitHub verifica a permissão de escrita ao confirmar cada alteração.

- Para publicar, clique em **Enviar modelo no GitHub**, envie o arquivo para a pasta `models` e confirme em **Commit changes** na branch `main`. O limite de upload pelo navegador é 25 MB.
- Para editar, ocultar ou republicar, use os botões no painel e confirme **Commit changes** no editor do GitHub. Ocultar retira o modelo da vitrine e mantém os arquivos no repositório público.

O GitHub Pages usa Jekyll para gerar o catálogo da vitrine a partir dos STL e 3MF em `models/`. Os ajustes do painel ficam em `_data/publicacoes/`. O site é atualizado a cada publicação do Pages.

O Modelo Suporte Maker usa uma versão GLB da mesma malha e uma miniatura em `assets/` para abrir mais rápido no navegador. O 3MF original fica em `models/`.

STL binários compatíveis com a extensão Materialise Magics usam as cores embutidas. A renderização 3D usa WebGL 2. A licença do Three.js está em `vendor/THREE-LICENSE`.
