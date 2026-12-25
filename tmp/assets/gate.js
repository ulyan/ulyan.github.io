/* Private cases: the page and its pictures are stored encrypted and open in the browser with a password. */
(() => {
  const v = document.currentScript.dataset, $ = (s, r = document) => r.querySelector(s), form = $('.gate-f'), box = $('#pw'), msg = $('.gate-m'), go = $('.gate-r button');
  if (!isSecureContext && location.protocol === 'http:') { location.protocol = 'https:'; return; }
  const S = crypto.subtle, slot = 'case:' + location.pathname, get = (n) => fetch(n + '?v=' + v.files).then((r) => { if (!r.ok) throw new Error('net'); return r.arrayBuffer(); });
  let file = null;
  const page = () => (file = file || get('00.bin').catch((e) => { file = null; throw e; }));
  const b64 = (u) => btoa(String.fromCharCode(...u)), raw = (t) => Uint8Array.from(atob(t), (c) => c.charCodeAt(0));
  const load = (bits) => S.importKey('raw', bits, 'AES-GCM', false, ['decrypt']);
  const open = (key, buf, name, from = 0) => { const u = new Uint8Array(buf); return S.decrypt({ name: 'AES-GCM', iv: u.subarray(from, from + 12), additionalData: new TextEncoder().encode(name) }, key, u.subarray(from + 12)); };
  const derive = async (word, salt) => new Uint8Array(await S.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: 600000 }, await S.importKey('raw', new TextEncoder().encode(word), 'PBKDF2', false, ['deriveBits']), 256));

  const show = async (key, buf) => {
    const p = JSON.parse(new TextDecoder().decode(await open(key, buf, '00', 16)));
    const t = document.createElement('template'); t.innerHTML = p.h;
    const pics = [...t.content.querySelectorAll('img[data-enc]')];
    pics.forEach((i) => { i.src = `data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='${i.getAttribute('width')}' height='${i.getAttribute('height')}'/%3E`; });
    const css = document.createElement('style'); css.textContent = p.c; document.head.append(css);
    document.title = p.t; document.body.className = ''; document.body.replaceChildren(t.content); scrollTo({ top: 0, behavior: 'instant' });
    const main = $('#main'); main.tabIndex = -1; main.style.outline = 'none'; main.focus({ preventScroll: true });
    const js = document.createElement('script'); js.src = '../assets/main.min.js?v=' + v.main; document.body.append(js);
    const own = document.createElement('script'); own.textContent = p.j; document.body.append(own);
    const put = async (i, again = true) => {
      const n = i.dataset.enc + ('big' in i.dataset && innerWidth * devicePixelRatio > 2900 ? 'x' : '');
      try { i.src = URL.createObjectURL(new Blob([await open(key, await get(n + '.bin'), n)], { type: 'image/webp' })); i.removeAttribute('data-enc'); }
      catch (e) { if (again) { await new Promise((r) => setTimeout(r, 1500)); return put(i, false); } }
    };
    for (const i of pics) await put(i);
  };

  form.addEventListener('submit', async (e) => {
    e.preventDefault(); if (go.disabled) return;
    const word = box.value.trim().toLowerCase().replace(/[\s\u2010-\u2015-]+/g, '-'); if (!word) return;
    go.disabled = true; msg.textContent = 'Opening…'; box.removeAttribute('aria-invalid');
    try {
      const buf = await page(), bits = await derive(word, new Uint8Array(buf, 0, 16));
      await show(await load(bits), buf);
      try { sessionStorage.setItem(slot, b64(bits)); } catch (x) {}
    } catch (x) {
      const wrong = x && x.name === 'OperationError'; go.disabled = false;
      msg.textContent = wrong ? 'That password doesn’t match. Check it and try again.' : 'The page didn’t load. Check your connection and try again.';
      if (wrong) { box.setAttribute('aria-invalid', 'true'); box.focus(); box.select(); }
    }
  });
  // a reload in the same tab doesn't ask again
  let kept = null; try { kept = sessionStorage.getItem(slot); } catch (x) {}
  if (kept) { form.style.visibility = 'hidden'; (async () => { try { await show(await load(raw(kept)), await page()); } catch (x) { form.style.visibility = ''; box.focus(); } })(); } else box.focus({ preventScroll: true });
})();
