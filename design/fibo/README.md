# Fibo: o mascote em 3D

O Fibo é um coelho de massinha, uma referência aos coelhos de Fibonacci: a sequência 1, 1, 2, 3, 5, 8…
nasceu de um problema sobre a reprodução de coelhos. A espiral áurea na barriga dele vem da mesma sequência.

A cena é montada em código com three.js (`scene.html`): primitivas, material de massinha e luz de estúdio.
O site não carrega three.js; ele usa só as imagens renderizadas em `img/fibo/` e `icons/`.

## Renderizar de novo

```bash
cd design/fibo
npm i --no-save three@0.179.1
python3 -m http.server 8870 &
node render.js "idle|pose=idle&size=1024" "happy|pose=happy&size=1024" "sad|pose=sad&size=1024" "cheer|pose=cheer&size=1024" "icon|pose=idle&view=icon&size=1024"
```

Parâmetros da URL: `pose` = idle | happy | sad | cheer; `view` = full | icon; `size` em px; `bg` = cor sólida (hex sem #).
Depois, recorte as quatro poses pela mesma caixa e exporte 512×512 em WebP para `img/fibo/`.
Os ícones (`icons/*.png`) são o render `icon` sobre o fundo `#120d0a` com um brilho laranja.
