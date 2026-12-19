# Lady Mariana Ateliê — Abertura cinematográfica

## Como subir
Envie **todo o conteúdo desta pasta** (index.html, css/, js/, assets/) para a raiz do seu site (ex.: `public_html`).
Não precisa instalar nada. GSAP, Three.js e as fontes vêm de CDN.

## Estrutura
- `index.html`  → cenas da intro + homepage de exemplo
- `css/style.css` → visual (paleta champagne, nude, off-white, rosé, dourado, marrom)
- `js/intro.js` → animação (GSAP + CSS 3D + Three.js), botão pular, movimento reduzido
- `assets/img/` e `assets/video/` → coloque aqui suas fotos e vídeos reais

## Sequência (~20 s, com botão "Pular introdução" e tecla Esc)
1. Tela escura + luz champagne surgindo; câmera 3D entra numa bancada de produtos personalizados
2. Close-ups: impressão da arte, aplicação de detalhe, gravação de nome, embalagem, laço
3. Transição: papel especial + fita de cetim cruzando a câmera revelam a composição de produtos
4. Logo "LADY MARIANA ATELIÊ" + "Transformamos ideias em presentes únicos."
5. Câmera entra no presente, ele se abre e revela a home

## Personalizar (topo de js/intro.js, objeto CONFIG)
- `speed` — velocidade geral (1 = mais lento, 1.5 = mais rápido)
- `showOncePerSession` — mostra 1x por sessão. Para rever: `index.html?intro=1`. Para desligar: `?intro=0`
- `redirectAfterIntro` — URL da sua loja atual. A intro roda e leva o visitante para lá
- `videoSrc` / `videoDuration` — usa SEU vídeo real no lugar das cenas 1 e 2
- `photos` — PNG/WebP com fundo transparente dos seus produtos reais (caixa, caneca, garrafa, copo, agenda, cartões, tag, presente)

## Usar sua home atual
Em `index.html`, apague o bloco `<div id="site"> ... </div>` e cole o conteúdo da sua página dentro dele,
ou defina `redirectAfterIntro` com o endereço da loja.

## Acessibilidade e desempenho
- Respeita `prefers-reduced-motion`: mostra só a marca, com fade simples
- Botão "Pular introdução" sempre visível; Esc também pula
- Celulares e aparelhos fracos: menos partículas e sem desfoque de profundidade
- Se GSAP/CDN falhar, o site abre direto, sem travar
- Sem áudio

## Observações
- Os produtos da bancada são ilustrações vetoriais (SVG), usadas como base. Para o aspecto fotográfico, use `photos` e/ou `videoSrc`.
- Framer Motion não foi usado: ele só funciona dentro de React. O GSAP faz o mesmo papel aqui. Se sua loja for React/Next.js, dá para converter.
