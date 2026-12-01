// Avisos no celular (e no computador) das mensagens do bate-papo, mesmo com o site fechado.
// Pergunta uma vez, com um botão (o navegador exige um toque). No iPhone, só com o site instalado na tela inicial.
(function avisos() {
  if (window.MaryAvisos) return;
  const suporta = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  const b64 = s => { const p = '='.repeat((4 - s.length % 4) % 4), b = atob((s + p).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from(b, c => c.charCodeAt(0)); };
  async function registrar() { return navigator.serviceWorker.register('/assets/sw.js', { scope: '/assets/' }); }
  async function ativar() {
    if (!suporta) throw new Error('Este navegador não recebe avisos. No iPhone, instale o site na tela inicial primeiro (Compartilhar › Adicionar à Tela de Início).');
    const perm = await Notification.requestPermission();
    if (perm !== 'granted') throw new Error('Os avisos ficaram bloqueados. Dá para liberar no cadeado ao lado do endereço do site.');
    const reg = await registrar(); await navigator.serviceWorker.ready;
    const { chave } = await (await fetch('/api/push/chave')).json();
    let sub = await reg.pushManager.getSubscription();
    if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(chave) });
    const r = await fetch('/api/push/assinar', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ assinatura: sub.toJSON() }) });
    if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || 'Não deu para ativar os avisos.');
    return true;
  }
  function faixa() {
    if (document.querySelector('.av-faixa')) return;
    const f = document.createElement('div'); f.className = 'av-faixa'; f.setAttribute('role', 'region'); f.setAttribute('aria-label', 'Avisos de mensagens');
    f.innerHTML = '<img src="/assets/app-icon-192.png" alt="" width="34" height="34"><span><b>Avisos das mensagens</b><small>Receba no celular quando chegar mensagem no bate-papo.</small></span><button type="button" class="av-sim">Ativar</button><button type="button" class="av-nao" aria-label="Agora não">×</button>';
    const css = document.createElement('style');
    css.textContent = '.av-faixa{position:fixed;z-index:10040;left:50%;transform:translateX(-50%);top:10px;width:min(440px,calc(100vw - 16px));display:flex;align-items:center;gap:.6rem;padding:.5rem .6rem;border:2px solid #fb0790;border-radius:16px;background:#fff;color:#6d1254;box-shadow:0 8px 24px #6d125440;font:13px Verdana,sans-serif}.av-faixa img{border-radius:9px}.av-faixa span{flex:1;line-height:1.25}.av-faixa small{display:block;color:#8a3b6d}.av-sim{border:0;border-radius:999px;padding:.45rem .9rem;background:#e41486;color:#fff;font-weight:800;cursor:pointer}.av-nao{border:0;background:none;font-size:1.3rem;color:#8a3b6d;cursor:pointer}';
    document.head.append(css); document.body.append(f);
    f.querySelector('.av-nao').addEventListener('click', () => { try { localStorage.setItem('mary-avisos', 'depois:' + Date.now()); } catch {} f.remove(); });
    f.querySelector('.av-sim').addEventListener('click', async () => {
      try { await ativar(); f.innerHTML = '<span><b>Pronto! 💗</b><small>Você vai receber os avisos das mensagens.</small></span>'; setTimeout(() => f.remove(), 2500); }
      catch (e) { f.querySelector('small').textContent = e.message; }
    });
  }
  async function iniciar() {
    if (!suporta) return;
    // quem já permitiu: garante que este aparelho está cadastrado (sem perguntar de novo)
    if (Notification.permission === 'granted') { ativar().catch(() => {}); return; }
    if (Notification.permission === 'denied') return;
    let adiado = ''; try { adiado = localStorage.getItem('mary-avisos') || ''; } catch {}
    if (adiado.startsWith('depois:') && Date.now() - Number(adiado.slice(7)) < 7 * 864e5) return; // pergunta de novo em 7 dias
    faixa();
  }
  window.MaryAvisos = { ativar, iniciar };
  // só para quem tem conversa: administração, crianças e adultos liberados no bate-papo
  const pronto = () => fetch('/api/criancas/conversas', { cache: 'no-store' }).then(r => r.ok ? r.json() : {}).then(d => { if (d.participa) iniciar(); }).catch(() => {});
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(pronto, 2500)); else setTimeout(pronto, 2500);
})();
