let circulo = document.querySelector(".circulo");
let imagemCopo = document.querySelector(".imagem-copo")

function mudarCor(cor){
    circulo.style.backgroundColor = cor;
    circulo.style.transition = "background-color 0.5s ease";
}

function trocaImagem(imagem){
    imagemCopo.src = imagem;
    imagemCopo.style.transition = "transform 0.5s ease";
}

/*
    ANIMAÇÃO DE FLUTUAÇÃO (em JS)
    Uso: startFloating(selector, { amplitude, speed, delay })
    - selector: string CSS (ex: '.imagem-copo' ou '.botao-menu')
    - amplitude: deslocamento em pixels (padrão 10)
    - speed: velocidade/rapidez (padrão 1). Valores maiores = mais rápido
    - delay: atraso em ms antes de iniciar (padrão 0)

    Exemplos:
        startFloating('.imagem-copo', { amplitude: 12, speed: 1.2 });
        startFloating('.botao-menu', { amplitude: 6, speed: 1.6, delay: 200 });
*/

const _floatingInstances = new WeakMap();

function lerp(a, b, t) { return a + (b - a) * t; }

function startFloating(selector, options = {}) {
    // opções mais suaves por padrão
    const { amplitude = 8, speed = 0.6, delay = 0, smoothness = 0.12 } = options;

    // respeita preferência do usuário por reduzir movimento
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        return; // não iniciar animação
    }

    const nodes = document.querySelectorAll(selector);
    nodes.forEach(node => {
        if (_floatingInstances.has(node)) return; // já animando

        let start = null;
        const entry = { id: null, timeout: null, prevY: 0 };
        _floatingInstances.set(node, entry);

            const raf = (timestamp) => {
                if (!start) start = timestamp;
                const t = (timestamp - start) / 1000 * speed;
                const targetY = Math.sin(t) * amplitude;
                // suaviza usando lerp entre o valor anterior e o alvo
                const y = lerp(entry.prevY, targetY, 1 - smoothness);
                entry.prevY = y;
                // usa variável CSS para o translateY para não sobrescrever possíveis scales no CSS
                node.style.setProperty('--float-y', `${y}px`);
                node.style.willChange = 'transform';
                entry.id = requestAnimationFrame(raf);
            };

        if (delay > 0) {
            entry.timeout = setTimeout(() => {
                entry.id = requestAnimationFrame(raf);
                entry.timeout = null;
            }, delay);
        } else {
            entry.id = requestAnimationFrame(raf);
        }
    });
}

function stopFloating(selector) {
    const nodes = document.querySelectorAll(selector);
    nodes.forEach(node => {
        const entry = _floatingInstances.get(node);
        if (!entry) return;
        if (entry.id) cancelAnimationFrame(entry.id);
        if (entry.timeout) clearTimeout(entry.timeout);
        _floatingInstances.delete(node);
        node.style.transform = '';
        node.style.willChange = '';
    });
}

// Inicia animação por padrão (mais suave)
document.addEventListener('DOMContentLoaded', () => {
    startFloating('.imagem-copo', { amplitude: 8, speed: 0.6, smoothness: 0.12 });
    startFloating('.botao-menu', { amplitude: 4, speed: 1.0, smoothness: 0.15, delay: 150 });
});

// Ajuste dinâmico para evitar corte do copo grande na viewport
function adjustImageOffset() {
    const caixa = document.querySelector('.caixa-imagem');
    const copo = document.querySelector('.imagem-copo');
    if (!caixa || !copo) return;

    // reset temporário para medir corretamente
    caixa.style.setProperty('--caixa-img-offset', '0px');

    const rect = copo.getBoundingClientRect();
    const safeTop = 12; // px de folga superior
    const safeBottom = window.innerHeight - 12; // px de folga inferior

    let offset = 0;
    // se estiver acima do topo, empurra para baixo
    if (rect.top < safeTop) {
        offset += (safeTop - rect.top);
    }
    // se estiver além do fundo da viewport, puxa para cima
    if (rect.bottom > safeBottom) {
        offset -= (rect.bottom - safeBottom);
    }

    // limitar deslocamento para não mover demais (máx 25vh)
    const maxOffset = Math.max(window.innerHeight * 0.25, 120);
    offset = Math.max(-maxOffset, Math.min(maxOffset, offset));

    caixa.style.setProperty('--caixa-img-offset', `${offset}px`);
}

window.addEventListener('resize', () => {
    // debounce simples
    clearTimeout(window._adjustImgOffsetTimer);
    window._adjustImgOffsetTimer = setTimeout(adjustImageOffset, 80);
});

// aguarda imagens carregarem um pouco e ajusta
window.addEventListener('load', () => {
    adjustImageOffset();
    // também rodar logo após o DOMContent para cobrir casos
    setTimeout(adjustImageOffset, 120);
});