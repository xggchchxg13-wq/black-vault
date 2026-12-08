// @ts-nocheck: the case flow, ported from the prototype (scenario-proposals/prototype/case.js) as plain JavaScript.
// The server checks every answer: this file only shows the evidence for the stage reached and sends the team's input.
import { sound } from './audio.ts';
import { filmFrame } from './film.ts';
import { roadMap } from './map.ts';

const $ = (sel, root) => root.querySelector(sel);

/**
 * Drives the panel, evidence desk, modals and finale over the 3D scene.
 * `send` posts an action and resolves to the server's outcome (null when the platform refused it).
 * `onClose` hides the game once the ending has been shown, so the platform's results show through.
 */
export function createFlow(root, api, send, onClose) {
  const { m } = api;
  const panel = $('#case', root), desk = $('#desk', root), modal = $('#modal', root), caption = $('#caption', root);
  let view = null, shown = 0, started = false, busy = false, alive = true, finaleOn = false;
  // Animation loops: each keeps only its latest frame id, so closing the game can cancel them all.
  const loops = new Set();
  const frame = fn => {
    const loop = { id: 0 };
    loops.add(loop);
    const tick = () => { if (!alive) return; if (fn() === false) { loops.delete(loop); return; } loop.id = requestAnimationFrame(tick); };
    tick();
  };

  // Once-per-room flags, kept for this tab only.
  const key = s => `lt.${location.pathname}.${s}`;
  const seen = s => { try { return sessionStorage.getItem(key(s)) === '1'; } catch { return false; } };
  const mark = s => { try { sessionStorage.setItem(key(s), '1'); } catch {} };

  // ---------- shared UI ----------
  function showModal(html, button, onOk) {
    modal.innerHTML = `<div class="modal-box" role="dialog" aria-modal="true">${html}<button type="button" class="btn-primary" id="modal-ok">${button}</button></div>`;
    modal.hidden = false; $('#modal-ok', root).focus();
    $('#modal-ok', root).onclick = () => { modal.hidden = true; onOk && onOk(); };
  }
  function openDesk(title, html, wire) {
    desk.innerHTML = `<div class="desk-head"><h2>${title}</h2><button type="button" class="btn-small" id="desk-close">اقفل الدليل</button></div>${html}`;
    sound.play('sfx_paper', .35);
    desk.hidden = false; desk.scrollTop = 0; $('#desk-close', root).onclick = () => { desk.hidden = true; };
    wire && wire(desk);
  }
  // Sends an answer. A wrong one shows the server's note; a right one advances when the new view arrives.
  async function submit(action, out) {
    if (busy || !alive) return;
    busy = true;
    try {
      const res = await send(action);
      // A wrong answer explains itself; a right one may still carry a note (a pinned contradiction).
      if (res && out && alive && (!res.correct || res.note)) out.textContent = res.note || '';
    } finally { busy = false; }
  }
  const ev = () => view?.evidence ?? {};

  // ---------- stage transitions ----------
  function solved(next) {
    const rv = view.reveals[shown] ?? { title: '', text: '' };
    desk.hidden = true; api.pinEnabled = false; api.onPin = null; api.follow(null);
    sound.play('sfx_solve', .4);
    finaleOn = true; // hold further updates until the team moves on
    showModal(`<p class="step">المرحلة ${shown + 1} اتحلّت</p><h2>${rv.title}</h2><p>${rv.text}</p>`, 'كمّل التحقيق', () => {
      finaleOn = false; shown = next; panel.classList.remove('min'); render(); update(view);
    });
  }

  function render() {
    const s = STEPS[shown];
    if (!s) return;
    const prog = STEPS.map((_, i) => `<i class="${i < shown ? 'done' : i === shown ? 'now' : ''}"></i>`).join('');
    panel.innerHTML = `
      <div class="case-top"><div><p class="step">${s.chapter} · المرحلة ${shown + 1} من ${STEPS.length}</p><h2>${s.title}</h2></div><button type="button" class="btn-small sheet-toggle" id="sheet-toggle" aria-expanded="${!panel.classList.contains('min')}">${panel.classList.contains('min') ? 'افتح' : 'صغّر'}</button></div>
      <div class="prog" aria-hidden="true">${prog}</div>
      <p class="brief">${s.brief}</p>
      <div class="area" id="area"></div>
      <p class="fb" id="fb" role="status"></p>
      <div class="row">${s.desk ? '<button type="button" class="btn-primary btn-small" id="open-desk">افتح الدليل</button>' : ''}${shown ? `<button type="button" class="btn-small" id="open-file">ملف القضية (${shown.toLocaleString('ar-EG')})</button>` : ''}</div>`;
    $('#sheet-toggle', root).onclick = () => { panel.classList.toggle('min'); render(); };
    s.scene && s.scene($('#area', root));
    if (s.desk) { $('#open-desk', root).onclick = () => openDesk(s.title, s.desk(), s.wire); }
    const file = $('#open-file', root);
    if (file) file.onclick = openFile;
  }

  // Everything solved so far, to look back on (names, ports, times). Read-only.
  function openFile() {
    const items = (view?.reveals ?? []).slice(0, shown).map((rv, i) => `<article class="paper solved-card">
        <p class="step">المرحلة ${(i + 1).toLocaleString('ar-EG')} · ${STEPS[i]?.chapter ?? ''} · ${STEPS[i]?.title ?? ''}</p>
        <h4>${rv.title}</h4><p>${rv.text}</p></article>`).join('');
    openDesk('ملف القضية', `<p class="dim">كل اللي حلّيتوه لحد دلوقتي. ارجعوا له وقت ما تحبوا.</p><div class="solved-list">${items}</div>`);
  }

  // Phone: the panel is a bottom sheet; tell the scene how tall it is so the train stays in view above it.
  const phone = matchMedia('(max-width: 700px)');
  let sheetH = -1;
  const syncSheet = () => {
    const h = phone.matches && !panel.hidden ? Math.round(panel.getBoundingClientRect().height) : 0;
    if (h === sheetH) return; sheetH = h;
    root.style.setProperty('--sheet', h + 'px');
    dispatchEvent(new CustomEvent('sheet', { detail: h }));
  };
  const ro = new ResizeObserver(syncSheet); ro.observe(panel); phone.addEventListener('change', syncSheet);

  // ---------- the stages ----------
  const toLatin = v => String(v).replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d));
  // A typed answer with a button: Enter sends it too.
  const answerRow = (id, label, ph = '') => `<label class="q" for="${id}">${label}</label><div class="answer"><input type="text" id="${id}" autocomplete="off" placeholder="${ph}" /><button type="button" class="btn-primary" id="${id}-ok">ثبّت</button></div><p class="fb" id="dfb"></p>`;
  const wireAnswer = (d, id, make) => {
    const go = () => submit(make($('#' + id, d).value), $('#dfb', d) || $('#fb', root));
    $('#' + id + '-ok', d).onclick = go;
    $('#' + id, d).onkeydown = e => { if (e.key === 'Enter') go(); };
  };
  // A key drawn from its four cut depths (1 shallow to 4 deep).
  const keySvg = (cuts, wax = false) => {
    const x0 = 70, step = 34, top = 30, h = 34;
    let path = `M${x0} ${top}`;
    cuts.forEach((c, i) => { const x = x0 + i * step; const y = top + h - 4 - c * 7; path += ` L${x + 6} ${top + h} L${x + 14} ${y} L${x + 22} ${y} L${x + 30} ${top + h}`; });
    path += ` L${x0 + 4 * step + 14} ${top + h - 10} L${x0 + 4 * step + 14} ${top} Z`;
    const fill = wax ? '#b8442f' : '#c89a52';
    return `<svg viewBox="0 0 230 80" class="key-svg" aria-hidden="true">${wax ? '' : `<circle cx="34" cy="${top + h / 2}" r="26" fill="none" stroke="${fill}" stroke-width="9"/>`}<path d="${path}" fill="${fill}" stroke="#2a1f14" stroke-width="1.5"/></svg>`;
  };

  const STEPS = [
    // ===== Chapter 1: the locked cabin =====
    {
      chapter: 'الكابينة المقفولة',
      title: 'علبة الدوا',
      brief: 'جنب السرير في كابينة ٤: علبة لانوكسين، دوا القلب بتاع فؤاد، وكوباية شاي فاضية. افتح الدليل، اقرا العلبة، وعدّ اللي فاضل فيها. <b>كام قرص ناقص من غير ما يتاخدوا كجرعة؟</b>',
      desk: () => {
        const b = ev().bottle ?? { label: [], left: 0 };
        let seed = 11; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
        const pills = Array.from({ length: b.left }, (_, i) => { const col = i % 6, row = Math.floor(i / 6); return `<ellipse cx="${30 + col * 42 + r() * 14}" cy="${34 + row * 46 + r() * 16}" rx="13" ry="9" transform="rotate(${Math.round(r() * 180)} ${30 + col * 42} ${34 + row * 46})" fill="#f3efe4" stroke="#b9ae96" stroke-width="2"/>`; }).join('');
        return `<div class="cols">
          <div class="paper"><h4>بطاقة العلبة</h4>${b.label.map(l => `<p style="margin:0">${l}</p>`).join('')}</div>
          <div><div class="tray"><svg viewBox="0 0 270 140" aria-label="الأقراص اللي في العلبة">${pills}</svg></div>
            <div class="paper" style="margin-top:12px"><h4>مذكرة النيابة</h4><p style="margin:0">الجثة اتلاقت الساعة ٥:١٠ صباح ١٢ مارس، قبل جرعة الصبح. في قعر كوباية الشاي بودرة بيضا.</p></div></div>
        </div>${answerRow('pills', 'عدد الأقراص الناقصة', 'رقم')}`;
      },
      wire(d) { wireAnswer(d, 'pills', value => ({ type: 'pills', value })); },
    },
    {
      chapter: 'الكابينة المقفولة',
      title: 'بصمة الشمع',
      brief: 'صبري بيقول إن الباب كان مقفول بالترباس من جوه. فني المعمل أخد بصمة شمع من كالون الباب من برّه. <b>أنهي مفتاح من التمانية اتلفّ في الكالون ده؟</b> اكتب رقمه.',
      desk: () => {
        const k = ev().keys ?? { impression: [], keys: [] };
        return `<div class="cols">
          <div class="paper"><h4>بصمة الشمع · كالون كابينة ٤ من برّه</h4>${keySvg(k.impression, true)}<p class="dim" style="margin:6px 0 0">آثار نحاس جديدة جوه الكالون. الشمع بيمسك صورة المفتاح زي المراية: من السن للراس.</p></div>
        </div>
        <div class="keys">${k.keys.map(x => `<div class="keycard"><b>مفتاح ${x.no}</b>${keySvg(x.cuts)}<span>${x.label}</span></div>`).join('')}</div>
        ${answerRow('key', 'رقم المفتاح', 'رقم')}`;
      },
      wire(d) { wireAnswer(d, 'key', value => ({ type: 'key', value })); },
    },

    // ===== Chapter 2: the ghosts =====
    {
      chapter: 'الأشباح',
      title: 'أشباح الشهادات',
      brief: 'الشخصيات الشفافة الملوّنة في القطر هي <b>أشباح الشهادات</b>: كل شاهد ليه لون، وأشباحه بتوري هو قال إنه كان فين، وقال إنه شاف مين. فيه <b>٣ شهود كدابين</b>.',
      scene(area) {
        api.pinEnabled = true;
        api.onPin = (gh, t) => { submit({ type: 'pin', subject: gh.subject, t: Math.round(t) }, $('#msg', root)); return ''; };
        const n = '٠١٢٣'[(ev().pinned ?? []).length];
        area.innerHTML = `<ol class="how">
            <li>اسحب شريط الوقت اللي تحت، وخلّي عينك على القطر.</li>
            <li>دوّر على لحظة يظهر فيها <b>نفس الشخص مرتين</b>: مثلاً نايم في كابينته حسب كلامه، وفي الممر حسب شاهد تاني.</li>
            <li>دوس على الشبح اللي في الممر، وفي الكارت اللي هيطلع دوس <b>«ثبّت التناقض هنا»</b>.</li>
          </ol>
          <p class="pins" id="pins">التناقضات المتثبّتة: ${n} من ٣</p>
          <p class="wlist-head">الشهادات (شيل العلامة علشان تخبّي أشباح شاهد لو الزحمة كتير):</p><ul id="witnesses"></ul>`;
        const list = $('#witnesses', root);
        for (const w of api.WITNESSES) {
          const li = document.createElement('li');
          li.innerHTML = `<label><input type="checkbox" ${api.shown.has(w.id) ? 'checked' : ''} data-w="${w.id}" /><span class="who"><span class="sw" style="background:#${w.color.toString(16).padStart(6, '0')}"></span>${w.name}</span><q>${w.quote}</q></label>`;
          list.appendChild(li);
        }
        list.onchange = e => { const id = e.target.dataset.w; if (!id) return; e.target.checked ? api.shown.add(id) : api.shown.delete(id); api.refreshGhostList(); };
      },
      refresh() { const p = $('#pins', root); if (p) p.textContent = `التناقضات المتثبّتة: ${'٠١٢٣'[(ev().pinned ?? []).length]} من ٣`; },
    },
    {
      chapter: 'الأشباح',
      title: 'ساعة الحاجة فوقية',
      brief: 'فوقية اعترفت: «صحيت تاني على صوت مفتاح بيلفّ في باب كابينة ٤ من برّه. بصيت في ساعتي: <b>٣:٢٠</b>.» بس ساعتها مش مظبوطة. اعرف الوقت الحقيقي وظبّطه على ساعتها.',
      desk: () => `
        <div class="cols">
          <div class="paper"><h4>مذكرة أمين الشرطة، رصيف ٦ رمسيس</h4>
            <p>"لحظة قيام القطر بصّيت في ساعة الحاجة فوقية (كابينة ٦). كانت <b>8:49</b>. قالت إن الساعة قديمة وبتأخر، وهي ما بتظبطهاش."</p>
            <p class="dim">والساعة كانت كام فعلاً لحظة قيام القطر؟ اقفل الدليل، واسحب الوقت لأول الليلة، وبص على الساعة الكبيرة اللي فوق على الشمال (بنظام الـ ٢٤ ساعة: 21:00 يعني ٩ بالليل).</p></div>
          <div class="watch-wrap">
            <svg viewBox="0 0 200 200" id="watch" aria-label="ساعة فوقية"></svg>
            <p class="q" id="watch-read" style="font-family:var(--font-mono);font-size:1.4rem;margin:0"></p>
            <div class="row" style="justify-content:center">
              <button type="button" class="btn-small" data-d="60">+ ساعة</button><button type="button" class="btn-small" data-d="-60">− ساعة</button>
              <button type="button" class="btn-small" data-d="10">+10 د</button><button type="button" class="btn-small" data-d="-10">−10 د</button>
              <button type="button" class="btn-small" data-d="1">+1 د</button><button type="button" class="btn-small" data-d="-1">−1 د</button>
            </div>
            <button type="button" class="btn-primary" id="watch-ok">ده الوقت الحقيقي للمفتاح</button>
            <p class="fb" id="dfb"></p>
          </div>
        </div>`,
      wire(d) {
        let mins = 3 * 60 + 20;
        const draw = () => {
          const h = (mins / 60) % 12, mm = mins % 60, a = x => x * Math.PI * 2;
          const hand = (ang, len, w, c) => `<line x1="100" y1="100" x2="${100 + Math.sin(ang) * len}" y2="${100 - Math.cos(ang) * len}" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`;
          let ticks = ''; for (let i = 0; i < 12; i++) { const an = a(i / 12); ticks += `<line x1="${100 + Math.sin(an) * 74}" y1="${100 - Math.cos(an) * 74}" x2="${100 + Math.sin(an) * 84}" y2="${100 - Math.cos(an) * 84}" stroke="#2a1f14" stroke-width="4"/>`; }
          $('#watch', d).innerHTML = `<circle cx="100" cy="100" r="96" fill="#7a5a32"/><circle cx="100" cy="100" r="88" fill="#efe6cf" stroke="#c89a52" stroke-width="5"/>${ticks}${hand(a(h / 12), 46, 7, '#2a1f14')}${hand(a(mm / 60), 70, 4, '#2a1f14')}<circle cx="100" cy="100" r="5" fill="#2a1f14"/>`;
          $('#watch-read', d).textContent = `${String(Math.floor(mins / 60) % 12 || 12).padStart(2, '0')}:${String(mins % 60).padStart(2, '0')}`;
        };
        d.querySelectorAll('[data-d]').forEach(b => b.onclick = () => { mins = (mins + +b.dataset.d + 720) % 720; draw(); });
        $('#watch-ok', d).onclick = () => submit({ type: 'watch', mins }, $('#dfb', d));
        draw();
      },
    },

    // ===== Chapter 3: the body =====
    {
      chapter: 'الجثة',
      title: 'الملف الطبي',
      brief: 'سلوى عندها ملف فؤاد الطبي من ١٠ سنين. وطبيب الأقصر كتب وصف الجثة. قارن السطور. <b>علّم على التلات حاجات اللي مستحيل تبقى في نفس الراجل.</b>',
      desk: () => {
        const rows = ev().med ?? [];
        return `<table class="med"><thead><tr><th></th><th>ملف فؤاد الشريف (د. سلوى)</th><th>وصف الجثة (كابينة ٤)</th><th>مش مطابق</th></tr></thead><tbody>
          ${rows.map(r => `<tr><th scope="row">${r.field}</th><td>${r.file}</td><td>${r.body}</td><td><input type="checkbox" data-id="${r.id}" aria-label="${r.field} مش مطابق" /></td></tr>`).join('')}
          </tbody></table>
          <div class="row" style="margin-top:14px"><button type="button" class="btn-primary" id="med-ok">ثبّت</button></div><p class="fb" id="dfb"></p>`;
      },
      wire(d) {
        $('#med-ok', d).onclick = () => submit({ type: 'med', ids: [...d.querySelectorAll('.med input:checked')].map(i => i.dataset.id) }, $('#dfb', d));
      },
    },
    {
      chapter: 'الجثة',
      title: 'النيجاتيف',
      brief: 'حسام صوّر فؤاد ومحاسبه في عربية الأكل. الفيلم لسه نيجاتيف على ترابيزة النور، ويمكن متحطوط مقلوب. <b>اقرا الرقم اللي في الوشم على دراع المحاسب.</b>',
      desk: () => {
        const f = ev().film ?? { frames: [], tattoo: '' };
        const art = fr => filmFrame(fr.no, f.tattoo);
        return `<div class="row"><button type="button" class="btn-small" id="pos">نوّر الترابيزة</button><button type="button" class="btn-small" id="flip">اقلب الفيلم</button></div>
          <div class="lightbox"><div class="strip neg flip" id="strip">${f.frames.map(fr => `<figure class="frame"><span class="edge">KODAK 400 · ${fr.no}</span>${art(fr)}<span class="edge">${fr.no} ▸</span></figure>`).join('')}</div></div>
          <div class="paper" style="margin-top:12px"><h4>نوتة حسام</h4>${f.frames.map(fr => `<p style="margin:0">${fr.no}. ${fr.caption}</p>`).join('')}</div>
          ${answerRow('tattoo', 'الرقم اللي في الوشم', 'رقم')}`;
      },
      wire(d) {
        $('#pos', d).onclick = () => $('#strip', d).classList.toggle('neg');
        $('#flip', d).onclick = () => $('#strip', d).classList.toggle('flip');
        wireAnswer(d, 'tattoo', value => ({ type: 'tattoo', value }));
      },
    },
    {
      chapter: 'الجثة',
      title: 'سجلات التجنيد',
      brief: 'الجثة عليها وشم مرساة على الساعد الشمال، والرقم اللي قريتوه في الصورة هو رقم الوحدة. النيابة جابت سجلات كل الرجالة اللي ليهم علاقة بالقضية. <b>مين صاحب الوشم؟</b> اكتب رقمه العسكري.',
      desk: () => `<div class="records">${(ev().records ?? []).map(r => `<div class="paper record"><h4>${r.name}</h4><p style="margin:0">${r.branch} · الوحدة ${r.unit}</p><p style="margin:0">${r.cls}</p><p style="margin:0">علامات مميزة: ${r.mark}</p><p class="dim" style="margin:4px 0 0">الرقم العسكري: ${r.no}</p></div>`).join('')}</div>${answerRow('rec', 'الرقم العسكري', 'رقم')}`,
      wire(d) { wireAnswer(d, 'rec', value => ({ type: 'record', value })); },
    },

    // ===== Chapter 4: the man who got off =====
    {
      chapter: 'الراجل اللي نزل',
      title: 'الشباك خريطة',
      brief: 'القطر وقف ٣:٤٢ في مكان مفيهوش محطة، وفؤاد نزل بمعطف رشدي. اسحب الوقت للحظة دي وبص برّه الشباك: كل كيلو على الخط له عمود أبيض عليه رقمه. <b>القطر وقف عند كيلو كام؟</b>',
      scene(area) {
        area.innerHTML = `<label class="q" for="km">رقم الكيلو</label><input type="text" id="km" inputmode="numeric" autocomplete="off" /><button type="button" class="btn-primary" id="km-ok">ثبّت المكان</button>`;
        const go = () => submit({ type: 'km', value: $('#km', root).value }, $('#fb', root));
        $('#km-ok', root).onclick = go; $('#km', root).onkeydown = e => { if (e.key === 'Enter') go(); };
      },
    },
    {
      chapter: 'الراجل اللي نزل',
      title: 'شريط مورس',
      brief: 'كاتب التلغراف في محطة أسيوط فاكر راكب بمعطف بني من عربة النوم بعت تلغراف الساعة ٢:١٠. الشريط لسه عنده. <b>فكّ الرسالة واكتبها.</b>',
      desk: () => {
        const MC = { A: '.-', B: '-...', C: '-.-.', D: '-..', E: '.', F: '..-.', G: '--.', H: '....', I: '..', J: '.---', K: '-.-', L: '.-..', M: '--', N: '-.', O: '---', P: '.--.', Q: '--.-', R: '.-.', S: '...', T: '-', U: '..-', V: '...-', W: '.--', X: '-..-', Y: '-.--', Z: '--..', 0: '-----', 1: '.----', 2: '..---', 3: '...--', 4: '....-', 5: '.....', 6: '-....', 7: '--...', 8: '---..', 9: '----.' };
        const tape = (ev().morse ?? '').replace(/\./g, '•').replace(/-/g, '▬');
        return `<div class="paper"><h4>هيئة التلغراف · مكتب محطة أسيوط · ١٢ مارس ٩٨ · ٢:١٠</h4><p style="margin:0">إلى: سيد عبد الباسط، قنا</p><div class="tape" dir="ltr">${tape}</div><p class="dim" style="margin:0">المسافة بين الحروف، و / بين الكلمات.</p></div>
          <div class="morse" dir="ltr">${Object.entries(MC).sort(([a], [b]) => /\d/.test(a) - /\d/.test(b) || a.localeCompare(b)).map(([c, code]) => `<span><b>${c}</b> ${code.replace(/\./g, '•').replace(/-/g, '▬')}</span>`).join('')}</div>
          ${answerRow('mc', 'الرسالة', 'KM...')}`;
      },
      wire(d) { wireAnswer(d, 'mc', value => ({ type: 'morse', value })); },
    },
    {
      chapter: 'الراجل اللي نزل',
      title: 'الخريطة والمراكب',
      brief: 'فؤاد ركب العربية عند كيلو ٤٦٨ ورايح على «أول مركب». معاه باسبور مالوش منع سفر. <b>أنهي ميناء، وأنهي مركب؟</b>',
      desk: () => {
        const r = ev().roads ?? { roads: [], ferries: [], leave: '', speed: 0, start: '' };
        return `<div class="stack">
          <div class="paper"><h4>خريطة الطرق</h4>${roadMap(r.roads, r.start)}
            <p style="margin:0">العربية قامت من ${r.start} الساعة <b>${r.leave}</b>. سرعتها بالليل حوالي <b>${r.speed} كم/س</b>.</p></div>
          <div class="paper"><h4>مواعيد العبّارات · ١٢ مارس ١٩٩٨</h4><table class="ferries"><tbody>${r.ferries.map(f => `<tr><td>${f.from}</td><td>← ${f.to}</td><td dir="ltr">${f.at}</td></tr>`).join('')}</tbody></table></div>
        </div>
        <p class="q" style="margin-top:14px">الميناء</p><div class="choices row">${[['hurghada', 'الغردقة'], ['safaga', 'سفاجا'], ['qusseir', 'القصير'], ['marsa', 'مرسى علم']].map(([v, n]) => `<label><input type="radio" name="port" value="${v}" />${n}</label>`).join('')}</div>
        ${answerRow('ft', 'ميعاد المركب', 'مثلاً 9:15')}`;
      },
      wire(d) {
        wireAnswer(d, 'ft', time => ({ type: 'ferry', port: $('input[name=port]:checked', d)?.value ?? '', time: toLatin(time) }));
      },
    },

    // ===== Chapter 5: the notebook and the call =====
    {
      chapter: 'الدفتر',
      title: 'الكلمات المتقاطعة',
      brief: 'رشدي كان شايل دفتر أسود فيه حسابات الشركة الحقيقية، وفؤاد قلب شنطته ومالقاهوش. في جرنال رشدي، الكلمات المتقاطعة متحلولة بإيده الشمال، وفيه حروف متعلّم عليها. <b>رشدي خبّى الدفتر فين؟</b>',
      desk: () => {
        const C = ev().crossword ?? [];
        return `<div class="paper xword"><h4>الأهرام · ١١ مارس ١٩٩٨ · الكلمات المتقاطعة</h4>
          ${C.map((c, i) => `<div class="xrow"><span class="xclue">${i + 1}. ${c.clue} (${c.len})</span><span class="xcells">${Array.from({ length: c.len }, (_, j) => `<input maxlength="1" class="${j + 1 === c.mark ? 'circ' : ''}" aria-label="كلمة ${i + 1} حرف ${j + 1}" />`).join('')}</span></div>`).join('')}
          </div>${answerRow('xw', 'الدفتر فين؟')}`;
      },
      wire(d) {
        // Typing a letter moves to the next box of the same word.
        d.querySelectorAll('.xcells input').forEach(inp => inp.oninput = () => { if (inp.value && inp.nextElementSibling) inp.nextElementSibling.focus(); });
        wireAnswer(d, 'xw', value => ({ type: 'crossword', value }));
      },
    },
    {
      chapter: 'المكالمة',
      title: 'المكالمة',
      brief: 'الساعة ٧:١٥. عندك خط مباشر لشرطة الميناء. قولهم يوقفوا مين، وفين، وعلى أنهي مركب. <b>اتأكد من الاسم: الشرطة بتدوّر بالاسم اللي في الباسبور.</b>',
      desk: () => `<div class="phone paper">
          <h4>☎ شرطة الموانئ · البحر الأحمر</h4>
          <label class="q" for="cn">اسم الراكب زي ما هو في الباسبور</label><input type="text" id="cn" autocomplete="off" />
          <p class="q" style="margin-top:12px">الميناء</p><div class="choices row">${[['hurghada', 'الغردقة'], ['safaga', 'سفاجا'], ['qusseir', 'القصير'], ['marsa', 'مرسى علم']].map(([v, n]) => `<label><input type="radio" name="cport" value="${v}" />${n}</label>`).join('')}</div>
          <label class="q" for="ct" style="margin-top:12px;display:block">ميعاد المركب</label><input type="text" id="ct" autocomplete="off" />
          <button type="button" class="btn-primary" id="call-ok" style="margin-top:14px">اتصل</button><p class="fb" id="dfb"></p>
        </div>`,
      wire(d) {
        $('#call-ok', d).onclick = () => submit({ type: 'call', name: $('#cn', d).value, port: $('input[name=cport]:checked', d)?.value ?? '', time: toLatin($('#ct', d).value) }, $('#dfb', d));
      },
    },
  ];

  // ---------- finale: the night replayed as it really happened ----------
  const CAPTIONS = [
    [m(21, 28), 'إعادة تمثيل الليلة، زي ما حصلت فعلاً.'],
    [m(21, 30), '٩:٣٠ · فؤاد بيدّي صبري ظرف فيه ألفين جنيه عند الباب الورّاني.'],
    [m(23, 8), '١١:١٠ · رشدي بيخبّي الدفتر الأسود جوه جلدة كتاب بنته.'],
    [m(0, 38), '١٢:٤٠ · فؤاد بيعزم رشدي على شاي في كابينته: «نتكلم زي الرجالة».'],
    [m(1, 4), '١:٠٥ · سلوى بتخبط بالدوا. فؤاد بيفتح فتحة صغيرة: «أخدته يا دكتورة».'],
    [m(2, 8), '٢:١٠ · محطة أسيوط. فؤاد بيبعت التلغراف، ورشدي بيموت في الكابينة.'],
    [m(2, 38), '٢:٤٠ · فؤاد بياخد معطف رشدي وشنطته من كابينة ٢. فوقية شايفاه من بعيد.'],
    [m(2, 58), '٣:٠٠ · البيجامة، والدبلة، والمحفظة، والنضارة. رشدي بقى فؤاد.'],
    [m(3, 29), '٣:٣١ · صبري بيقفل الكابينة من برّه بمفتاح الخدمة.'],
    [m(3, 40), '٣:٤٢ · فرملة الطوارئ عند كيلو ٤٦٨. فؤاد نازل بمعطف رشدي... وليلى شايفاه.'],
    [m(3, 44), 'عربية من قنا مستنياه. قدّامه أربع ساعات لحد البحر.'],
  ];
  // Each beat: the clock runs to its time while its voice line plays; the next beat waits for both.
  const BEATS = CAPTIONS.map(([t], i) => [t, [`v2_finale_${String(i + 1).padStart(2, '0')}`]]).concat([[m(3, 50), []]]);
  function finale(late) {
    finaleOn = true;
    modal.hidden = true; desk.hidden = true; api.pinEnabled = false; api.onPin = null;
    api.setMode('truth'); api.follow(null);
    caption.hidden = false; panel.hidden = true; syncSheet();
    frame(() => {
      if (caption.hidden) return false;
      let text = ''; for (const [t, c] of CAPTIONS) if (api.T >= t) text = c;
      caption.innerHTML = `<span>${text}</span>`;
    });
    sound.preload(BEATS.flatMap(b => b[1]).concat(['v2_ending_solved', 'v2_ending_late']));
    const beat = i => {
      if (!alive) return;
      const [t0, lines] = BEATS[i];
      if (i === BEATS.length - 1) return end();
      const t1 = BEATS[i + 1][0];
      let left = 2; const go = () => { if (--left === 0) beat(i + 1); };
      if (t0 <= m(3, 42) && t1 > m(3, 42)) setTimeout(() => alive && sound.play('sfx_brake', .3), 900);
      api.play(t0, t1, Math.max(2.2, (t1 - t0) / 6), go);
      sound.seq(lines).then(go);
    };
    const end = () => {
      caption.hidden = true;
      sound.seq([late ? 'v2_ending_late' : 'v2_ending_solved']);
      mark('finale');
      const body = late
        ? `<p>المركب قامت من سفاجا الساعة ٧:٣٠، وفؤاد الشريف عليها باسم راجل ميت. نزل ضبا قبل ما حد يفهم.</p>
           <p>بس الدفتر الأسود كان في جلدة كتاب ليلى طول الوقت. الساعة ١٠:٣٠ وقفت قدّام محكمة جنايات أسوان وشهدت مكان أبوها. وعرفت إن أبوها مات شاهد، مش قاتل.</p>`
        : `<p>الساعة ٧:٢٥، عند سلم مركب ضبا، الظابط قرا الاسم في الباسبور: رشدي عزمي عبد الله. ورفع عينه، فشاف وش فؤاد الشريف.</p>
           <p>الساعة ١٠:٣٠، ليلى وقفت قدّام محكمة جنايات أسوان، ومعاها دفتر أبوها الأسود، وشهدت مكانه. أبوها ماكانش قاتل. كان آخر شاهد.</p>`;
      showModal(`<p class="step">${late ? 'فريق تاني قفل القضية قبلكم' : 'القضية اتقفلت'}</p><h2>الراجل اللي نزل باسم غيره</h2>${body}
        <p class="dim">صبري اتقبض عليه وهو في الأقصر. وسلوى طلبت تشهد هي كمان.</p>`, 'شوف النتيجة', () => onClose());
    };
    beat(0);
  }

  // ---------- following the server ----------
  function startEnding() {
    const late = view.ending === 'late';
    if (seen('finale')) { onClose(); return; }
    finaleOn = true;
    const go = () => { sound.unlock(); finale(late); };
    if (late) showModal('<p class="step">الوقت خلص</p><h2>فريق تاني حل القضية قبلكم</h2><p>اتفرجوا على اللي حصل فعلاً في الليلة دي.</p>', 'شوف اللي حصل', go);
    else if (!sound.running) showModal('<p class="step">القضية اتقفلت</p><h2>روايتكم صح</h2><p>الليلة هتتعاد قدامكم زي ما حصلت بالظبط.</p>', 'شوف اللي حصل', go);
    else go();
  }

  function update(v) {
    view = v;
    if (!alive || finaleOn || !v) return;
    // The ending can arrive while the start screen is still up (the room finished as this screen opened).
    if (!started) { if (v.ending) { started = true; shown = v.step; startEnding(); } return; }
    if (v.ending) {
      // The winning answer moves straight into the replay; a team that was beaten sees why first.
      if (v.ending === 'solved' && shown === v.step - 1) { shown = v.step; }
      startEnding();
      return;
    }
    if (v.step > shown) {
      if (v.step === shown + 1) solved(v.step);
      else { shown = v.step; render(); }
    } else if (v.step === shown) STEPS[shown]?.refresh?.();
  }

  // ---------- intro ----------
  api.setMode('investigate');
  function begin(first) {
    started = true;
    shown = view?.step ?? 0;
    if (!view?.ending) render();
    sound.unlock();
    if (first) { if (api.T < 5) sound.bed('sfx_station', .08); sound.seq(['v2_intro_01', 'v2_intro_02']); }
    update(view);
  }
  const intro = () => {
    if (view?.ending) { started = true; shown = view.step; startEnding(); return; }
    if (!seen('intro')) {
      showModal(`<p class="step">قضية · القطار الأخير</p><h2>الراجل اللي نزل باسم غيره</h2>
        <p>«يا حضرات الظباط، الساعة ٥:١٠ الصبح الكمساري لقى رجل الأعمال فؤاد الشريف ميت في كابينة ٤، والباب مقفول. ومحاسبه رشدي عزمي نزل من القطر الساعة ٣:٤٢ في وقفة في نص الغيط، ومحدش شافه من ساعتها.</p>
        <p>الكل متأكد إن رشدي سمّم مديره وهرب. عندكم أدلة الكابينة، وشهادات الركاب، والليلة كلها على شريط الوقت تحت. اتأكدوا بنفسكم.»</p>
        <p class="dim">اسحبوا شريط الوقت علشان تتنقّلوا في الليلة، ودوسوا على أي شبح علشان تقرّبوا عليه. لو اتزنقتوا، المضيف هيبعتلكم تلميح على البيجر.</p>`, 'ابدأ التحقيق', () => { mark('intro'); begin(true); });
    } else {
      showModal(`<p class="step">قضية · القطار الأخير</p><h2>رجعتوا للتحقيق</h2><p>وصلتوا للمرحلة ${(view?.step ?? 0) + 1} من ${STEPS.length}.</p>`, 'كمّل التحقيق', () => begin(false));
    }
  };

  let lastT = api.T;
  frame(() => {
    const t = api.T;
    if (caption.hidden && lastT < m(3, 42) && t >= m(3, 42) && t - lastT < 30) sound.play('sfx_brake', .25);
    lastT = t;
  });
  const mute = document.createElement('button');
  mute.type = 'button'; mute.className = 'btn-small mute'; mute.textContent = sound.muted ? 'الصوت: مقفول' : 'الصوت: شغّال';
  mute.onclick = () => { mute.textContent = sound.toggle() ? 'الصوت: مقفول' : 'الصوت: شغّال'; };
  $('.bottom', root).appendChild(mute);

  let introShown = false;
  return {
    update(v) {
      if (!introShown) { view = v; introShown = true; intro(); return; }
      update(v);
    },
    dispose() {
      alive = false;
      loops.forEach(l => cancelAnimationFrame(l.id));
      ro.disconnect(); phone.removeEventListener('change', syncSheet);
      sound.stopAll();
    },
  };
}
