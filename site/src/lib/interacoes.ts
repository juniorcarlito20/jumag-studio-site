// Interações do site: menu, cabeçalho, revelação ao rolar, inclinação 3D, vídeos preguiçosos,
// galeria ampliada e formulários. Tudo respeita prefers-reduced-motion.
const reduzir = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const temHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

// Cabeçalho e menu do celular
const cabecalho = document.getElementById('cabecalho');
const aoRolar = () => cabecalho?.classList.toggle('rolou', window.scrollY > 24);
aoRolar();
window.addEventListener('scroll', aoRolar, { passive: true });

const botaoMenu = document.querySelector<HTMLButtonElement>('.menu-botao');
const menu = document.getElementById('menu');
const fecharMenu = () => {
  menu?.classList.remove('aberto');
  botaoMenu?.setAttribute('aria-expanded', 'false');
};
botaoMenu?.addEventListener('click', () => {
  const abrir = !menu?.classList.contains('aberto');
  menu?.classList.toggle('aberto', abrir);
  botaoMenu.setAttribute('aria-expanded', String(abrir));
});
menu?.querySelectorAll('a').forEach((a) => a.addEventListener('click', fecharMenu));
document.addEventListener('keydown', (e) => e.key === 'Escape' && fecharMenu());

// Revelação ao rolar
const reveladores = document.querySelectorAll<HTMLElement>('.revelar');
if (reduzir || !('IntersectionObserver' in window)) {
  reveladores.forEach((el) => el.classList.add('visto'));
} else {
  const obs = new IntersectionObserver(
    (itens) => {
      itens.forEach((i) => {
        if (i.isIntersecting) {
          i.target.classList.add('visto');
          obs.unobserve(i.target);
        }
      });
    },
    { threshold: 0.12, rootMargin: '0px 0px -6% 0px' }
  );
  reveladores.forEach((el) => obs.observe(el));
}

// Inclinação 3D nos cartões (só com mouse)
if (!reduzir && temHover) {
  document.querySelectorAll<HTMLElement>('[data-tilt]').forEach((el) => {
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      el.style.setProperty('--ry', `${x * 12}deg`);
      el.style.setProperty('--rx', `${-y * 10}deg`);
      el.style.setProperty('--bx', `${(x + 0.5) * 100}%`);
      el.style.setProperty('--by', `${(y + 0.5) * 100}%`);
    });
    el.addEventListener('pointerleave', () => {
      el.style.setProperty('--ry', '0deg');
      el.style.setProperty('--rx', '0deg');
    });
  });
}

// Vídeos dos cartões: carregam só ao entrar na tela
const videos = document.querySelectorAll<HTMLVideoElement>('video[data-src]');
if (videos.length && !reduzir && 'IntersectionObserver' in window) {
  const obsVideo = new IntersectionObserver(
    (itens) => {
      itens.forEach((i) => {
        const v = i.target as HTMLVideoElement;
        if (i.isIntersecting) {
          if (!v.src) {
            v.src = v.dataset.src!;
            v.load();
          }
          // Em telas de toque o vídeo toca enquanto o cartão está visível
          if (!temHover) v.play().catch(() => {});
        } else if (!temHover) {
          v.pause();
        }
      });
    },
    { threshold: 0.5, rootMargin: '200px 0px' }
  );
  videos.forEach((v) => {
    obsVideo.observe(v);
    if (temHover) {
      const cartao = v.closest<HTMLElement>('[data-cartao]') ?? v;
      cartao.addEventListener('pointerenter', () => v.play().catch(() => {}));
      cartao.addEventListener('focusin', () => v.play().catch(() => {}));
      cartao.addEventListener('pointerleave', () => v.pause());
      cartao.addEventListener('focusout', () => v.pause());
    }
  });
}

// Vídeo da abertura: sem movimento quando o usuário pediu para reduzir
if (reduzir) {
  document.querySelectorAll<HTMLVideoElement>('video[data-fundo]').forEach((v) => {
    v.removeAttribute('autoplay');
    v.pause();
  });
}

// Galeria ampliada
document.querySelectorAll<HTMLElement>('[data-ampliar]').forEach((botao) => {
  botao.addEventListener('click', () => {
    const dialogo = document.getElementById('ampliada') as HTMLDialogElement | null;
    const img = dialogo?.querySelector('img');
    const legenda = dialogo?.querySelector('figcaption');
    if (!dialogo || !img) return;
    img.src = botao.dataset.ampliar!;
    img.alt = botao.dataset.alt ?? '';
    if (legenda) legenda.textContent = botao.dataset.alt ?? '';
    dialogo.showModal();
  });
});
document.getElementById('ampliada')?.addEventListener('click', (e) => {
  const d = e.currentTarget as HTMLDialogElement;
  if ((e.target as HTMLElement).tagName !== 'IMG') d.close();
});

// Formulários (avisar e contato)
document.querySelectorAll<HTMLFormElement>('form[data-api-form]').forEach((form) => {
  const ok = form.querySelector<HTMLElement>('[data-estado="ok"]');
  const erro = form.querySelector<HTMLElement>('[data-estado="erro"]');
  const invalido = form.querySelector<HTMLElement>('[data-estado="invalido"]');
  const botao = form.querySelector<HTMLButtonElement>('button[type="submit"]');
  const rotuloBotao = botao?.textContent ?? '';
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (ok) ok.hidden = true;
    if (erro) erro.hidden = true;
    if (invalido) invalido.hidden = true;
    const dados = Object.fromEntries(new FormData(form).entries()) as Record<string, string>;
    const api = (form.dataset.api ?? '').replace(/\/$/, '');
    if (botao) {
      botao.disabled = true;
      botao.textContent = form.dataset.rotuloEnviando ?? '...';
    }
    try {
      if (!api) throw new Error('sem-api');
      const resp = await fetch(`${api}${form.dataset.endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...dados, idioma: form.dataset.idioma }),
      });
      // 400: a API recusou os dados (e-mail inválido, campo faltando). Mantém o que foi digitado.
      if (resp.status === 400) {
        if (invalido) invalido.hidden = false;
        return;
      }
      // 200 (já estava na lista) e 201 (novo) são sucesso.
      if (!resp.ok) throw new Error(String(resp.status));
      form.reset();
      if (ok) ok.hidden = false;
    } catch {
      if (erro) erro.hidden = false;
    } finally {
      if (botao) {
        botao.disabled = false;
        botao.textContent = rotuloBotao;
      }
    }
  });
});
