// @ts-nocheck: the case flow, ported from the prototype (scenario-proposals/prototype/case.js) as plain JavaScript.
// The server checks every answer: this file only shows the evidence for the stage reached and sends the team's input.
import { sound } from './audio.ts';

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
      if (res && !res.correct && out && alive) out.textContent = res.note || '';
    } finally { busy = false; }
  }
  const ev = () => view?.evidence ?? {};

  // ---------- stage transitions ----------
  function solved(next) {
    const rv = view.reveals[shown] ?? { title: '', text: '' };
    desk.hidden = true; api.pinEnabled = false; api.onPin = null; api.follow(null);
    sound.play('sfx_solve', .4); if (STEPS[shown]?.title === 'التلغراف') setTimeout(() => alive && sound.seq(['telegram_mourad']), 1400);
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
      <div class="case-top"><div><p class="step">المرحلة ${shown + 1} من ${STEPS.length}</p><h2>${s.title}</h2></div><button type="button" class="btn-small sheet-toggle" id="sheet-toggle" aria-expanded="${!panel.classList.contains('min')}">${panel.classList.contains('min') ? 'افتح' : 'صغّر'}</button></div>
      <div class="prog" aria-hidden="true">${prog}</div>
      <p class="brief">${s.brief}</p>
      <div class="area" id="area"></div>
      <p class="fb" id="fb" role="status"></p>
      <div class="row">${s.desk ? '<button type="button" class="btn-primary btn-small" id="open-desk">افتح الدليل</button>' : ''}</div>`;
    $('#sheet-toggle', root).onclick = () => { panel.classList.toggle('min'); render(); };
    s.scene && s.scene($('#area', root));
    if (s.desk) { $('#open-desk', root).onclick = () => openDesk(s.title, s.desk(), s.wire); }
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
  const STEPS = [
    // 1. Ghosts of the testimonies
    {
      title: 'أشباح الشهادات',
      brief: 'كل شهادة بتظهر كأشباح ملوّنة: صاحبها قال إنه كان فين، وقال إنه شاف مين. اسحب الوقت لحد ما تلاقي <b>نفس الشخص في مكانين في نفس اللحظة</b>. دوس على الشبح وثبّت التناقض.',
      scene(area) {
        api.pinEnabled = true;
        api.onPin = (gh, t) => { submit({ type: 'pin', subject: gh.subject, t }, $('#msg', root)); return ''; };
        area.innerHTML = '<ul id="witnesses" style="list-style:none;margin:0;padding:0;display:grid;gap:8px"></ul>';
        const list = $('#witnesses', root);
        for (const w of api.WITNESSES) {
          const li = document.createElement('li');
          li.innerHTML = `<label><input type="checkbox" ${api.shown.has(w.id) ? 'checked' : ''} data-w="${w.id}" /><span class="who"><span class="sw" style="background:#${w.color.toString(16).padStart(6, '0')}"></span>${w.name}</span><q>${w.quote}</q></label>`;
          list.appendChild(li);
        }
        list.onchange = e => { const id = e.target.dataset.w; if (!id) return; e.target.checked ? api.shown.add(id) : api.shown.delete(id); api.refreshGhostList(); };
      },
    },

    // 2. Fawkia's slow watch
    {
      title: 'ساعة الحاجة فوقية',
      brief: 'فوقية صحيت على صوت الفرملة وساعتها كانت ٣:٣١. بس ساعتها مش مظبوطة. اعرف الوقت الحقيقي وظبّطه على ساعتها.',
      desk: () => `
        <div class="cols">
          <div class="paper"><h4>مذكرة أمين الشرطة، رصيف ٦ رمسيس</h4>
            <p>"لحظة قيام القطر بصّيت في ساعة الراكبة عبد الصمد (كابينة ٦). كانت <b>8:49</b>. قالت إن الساعة قديمة وبتأخر، وهي ما بتظبطهاش."</p>
            <p class="dim">ساعة الرصيف في اللحظة دي؟ اقفل الدليل واسحب الوقت لأول الليلة، وبص على الساعة المتعلّقة فوق رصيف رمسيس.</p></div>
          <div class="paper"><h4>شهادة الحاجة فوقية</h4>
            <p>"صحيت على صوت فرملة طويلة وخبطة. بصيت في ساعتي: <b>3:31</b>."</p></div>
          <div class="watch-wrap">
            <svg viewBox="0 0 200 200" id="watch" aria-label="ساعة فوقية"></svg>
            <p class="q" id="watch-read" style="font-family:var(--font-mono);font-size:1.4rem;margin:0"></p>
            <div class="row" style="justify-content:center">
              <button type="button" class="btn-small" data-d="60">+ ساعة</button><button type="button" class="btn-small" data-d="-60">− ساعة</button>
              <button type="button" class="btn-small" data-d="10">+10 د</button><button type="button" class="btn-small" data-d="-10">−10 د</button>
              <button type="button" class="btn-small" data-d="1">+1 د</button><button type="button" class="btn-small" data-d="-1">−1 د</button>
            </div>
            <button type="button" class="btn-primary" id="watch-ok">دي الساعة الحقيقية للفرملة</button>
            <p class="fb" id="dfb"></p>
          </div>
        </div>`,
      wire(d) {
        let mins = 3 * 60 + 31;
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

    // 3. The window is a map
    {
      title: 'الشباك خريطة',
      brief: 'القطر وقف ٣:٤٢ في مكان مفيهوش محطة. اسحب الوقت للحظة دي وبص برّه الشباك: كل كيلو على الخط له عمود أبيض عليه رقمه. <b>القطر وقف عند كيلو كام؟</b>',
      scene(area) {
        area.innerHTML = `<label class="q" for="km">رقم الكيلو</label><input type="text" id="km" inputmode="numeric" autocomplete="off" /><button type="button" class="btn-primary" id="km-ok">ثبّت المكان</button>`;
        $('#km-ok', root).onclick = () => submit({ type: 'km', value: $('#km', root).value }, $('#fb', root));
      },
    },

    // 4. The conductor's punch
    {
      title: 'خرامة الكمساري',
      brief: 'الكمساري بيخرم كل تذكرة بشكل مختلف حسب اللي حصل. ارفع التذاكر للنور واعرف مين اتغيّر سريره، وكان في كابينة كام في الأول.',
      desk: () => {
        const T = ev().tickets ?? [];
        return `<div class="legend"><span>● ركب من رمسيس</span><span>▲ اتراجعت في الجيزة</span><span>✚ اتغيّر سريره بأمر الكمساري</span></div>
          <div class="row" style="margin:12px 0"><button type="button" class="btn-small" id="light">ارفع للنور</button></div>
          <div class="tickets" id="tk">${T.map(t => `<div class="ticket"><b>${t.name}</b><br/>عربة / كابينة / سرير<br/><span style="font-family:var(--font-mono)">${t.berth}</span><span class="holes" aria-label="خروم">${t.holes}</span></div>`).join('')}</div>
          <div class="cols" style="margin-top:16px">
            <div><p class="q" id="q-who">مين اتغيّر سريره؟</p><div class="choices" role="radiogroup" aria-labelledby="q-who">${['م. عادل منسي', 'مراد غنيم', 'د. سلوى حمدي', 'ليلى رزق', 'فوقية عبد الصمد'].map((n, i) => `<label><input type="radio" name="who" value="${i}" />${n}</label>`).join('')}</div></div>
            <div><p class="q" id="q-comp">كان في كابينة كام في الأول؟</p><div class="choices" role="radiogroup" aria-labelledby="q-comp">${[2, 3, 4, 5, 6].map(n => `<label><input type="radio" name="comp" value="${n}" />كابينة ${n}</label>`).join('')}</div></div>
          </div>
          <button type="button" class="btn-primary" id="tk-ok" style="margin-top:14px">ثبّت</button><p class="fb" id="dfb"></p>`;
      },
      wire(d) {
        $('#light', d).onclick = () => $('#tk', d).classList.toggle('lit');
        $('#tk-ok', d).onclick = () => {
          const who = $('input[name=who]:checked', d)?.value, comp = $('input[name=comp]:checked', d)?.value;
          if (who == null || comp == null) { $('#dfb', d).textContent = 'اختار الاتنين الأول.'; return; }
          submit({ type: 'tickets', who: +who, comp: +comp }, $('#dfb', d));
        };
      },
    },

    // 5. The stethoscope on the wall
    {
      title: 'السمّاعة على الحيطة',
      brief: 'دكتورة سلوى نسيت سمّاعتها في كابينة ٣. حطّها على حيطة الكابينة واسمع: في وقت معيّن من الليل، اتقال كلام مهم ورا الباب. <b>اسحب الوقت</b> و<b>حرّك السماعة</b> لحد ما الكلام يوضح.',
      scene(area) {
        const phrase = ev().phrase ?? '';
        area.innerHTML = `<div class="stetho">
          <label class="q" for="pos">مكان السماعة على الحيطة</label>
          <input type="range" id="pos" min="0" max="100" value="20" style="direction:ltr;accent-color:var(--brass)" />
          <div class="meter" aria-hidden="true"><i id="clar"></i></div>
          <div class="muffled" id="muf" aria-live="polite"></div>
          <p class="q" id="q-give">عادل سلّم إيه، ولمين؟</p>
          <div class="choices" role="radiogroup" aria-labelledby="q-give">${['الشنطة البنية لصبري', 'الملف الأزرق لسلوى', 'فلوس لمراد', 'مفتاح لليلى'].map((n, i) => `<label><input type="radio" name="give" value="${i}" />${n}</label>`).join('')}</div>
          <button type="button" class="btn-primary" id="st-ok">ثبّت</button></div>`;
        const chars = 'ابتثجحخدذرزسشصضطظعغفقكلمنهوي';
        let wall = null, gone = false; sound.wall().then(w => { if (gone || !alive) w.stop(); else wall = w; });
        frame(() => {
          const muf = $('#muf', root);
          if (!muf) { gone = true; wall && wall.stop(); return false; }
          const t = api.T, pos = +$('#pos', root).value;
          const timeOk = t >= m(23, 45) && t < m(23, 56) ? 1 : (t >= m(23, 40) && t < m(0, 0) ? .35 : 0);
          const clar = Math.max(0, 1 - Math.abs(pos - 18) / 40) * timeOk;
          $('#clar', root).style.transform = `scaleX(${clar.toFixed(3)})`;
          wall && wall.set(clar, timeOk ? 1 : .15);
          let seed = Math.floor(performance.now() / 180);
          const r = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
          muf.textContent = clar < .05 ? '...صوت عجل القطر بس...' : [...phrase].map(c => c === ' ' ? ' ' : (r() < clar * clar * 1.15 ? c : (r() < .5 ? '·' : chars[Math.floor(r() * chars.length)]))).join('');
        });
        $('#st-ok', root).onclick = () => {
          const v = $('input[name=give]:checked', root)?.value;
          if (v == null) { $('#fb', root).textContent = 'اختار إجابة الأول.'; return; }
          submit({ type: 'give', choice: +v }, $('#fb', root));
        };
      },
    },

    // 6. The letter to Mona
    {
      title: 'جواب لمنى',
      brief: 'كاتب البوسطة في المنيا سلّم جواب عادل كان باعته لبنته منى الساعة ١٢:٢٤. الجواب شكله عادي. <b>اطويه</b> وشوف عادل كان عايز يقول لها إيه.',
      desk: () => {
        const L = ev().letter ?? [];
        return `<div class="cols"><div class="paper letter" id="letter"><p class="dim" style="margin:0 0 6px">بنتي الغالية،</p>${L.map(l => `<div class="ln"><span class="first">${l[0]}</span><span class="rest">${l.slice(1)}</span></div>`).join('')}<p class="dim" style="margin:6px 0 0">أبوكي، عادل</p></div>
          <div><label class="q" for="fold">اطوي الجواب</label><input type="range" id="fold" min="0" max="100" value="0" style="width:100%;direction:ltr;accent-color:var(--brass)" />
          <label class="q" for="msg-in" style="display:block;margin-top:14px">عادل كان عايز يقول لها إيه؟</label><input type="text" id="msg-in" autocomplete="off" />
          <button type="button" class="btn-primary" id="lt-ok" style="margin-top:10px">ثبّت</button><p class="fb" id="dfb"></p></div></div>`;
      },
      wire(d) {
        $('#fold', d).oninput = e => { const f = e.target.value / 100; d.querySelectorAll('.rest').forEach(r => { r.style.transform = `scaleX(${1 - f})`; r.style.opacity = 1 - f; }); };
        $('#lt-ok', d).onclick = () => submit({ type: 'letter', value: $('#msg-in', d).value }, $('#dfb', d));
      },
    },

    // 7. The telegram
    {
      title: 'التلغراف',
      brief: 'مراد بيقول إن التلغراف ده بعته لشركته من مكتب المنيا الساعة ١١:١٠، عن شغل عادي ومالوش دعوة بعادل. افحص الإيصال، و<b>اسحب الوقت لـ ١١:١٠</b> وشوف القطر كان فين.',
      desk: () => {
        const r = ev().receipt ?? { stampOver: '', stampUnder: '', serialOver: '', serialUnder: '' };
        return `
        <div class="cols">
          <div class="paper receipt" id="rc"><h4>هيئة التلغراف المصرية · إيصال</h4>
            <p>ختم المكتب: <b class="serial stamp"><span class="over">${r.stampOver}</span><span class="under">${r.stampUnder}</span></b> · 11 مارس 98</p>
            <p>رقم الإيصال: <span class="serial"><span class="under">${r.serialUnder}</span><span class="over">${r.serialOver}</span></span></p>
            <p>إلى: شركة دلتا ميكس، القاهرة</p>
            <p class="dim">أكواد المكاتب: BS بني سويف · MY المنيا · AS أسيوط · SO سوهاج</p></div>
          <div><div class="row"><button type="button" class="btn-small" id="lens">حط العدسة على الإيصال</button></div>
            <p class="q" id="q-tg" style="margin-top:14px">التلغراف اتبعت منين فعلاً؟</p>
            <div class="choices" role="radiogroup" aria-labelledby="q-tg">${['الجيزة', 'بني سويف', 'المنيا', 'أسيوط'].map((n, i) => `<label><input type="radio" name="tg" value="${i}" />${n}</label>`).join('')}</div>
            <button type="button" class="btn-primary" id="tg-ok" style="margin-top:10px">ثبّت</button><p class="fb" id="dfb"></p></div>
        </div>`;
      },
      wire(d) {
        $('#lens', d).onclick = () => $('#rc', d).classList.toggle('lens');
        $('#tg-ok', d).onclick = () => {
          const v = $('input[name=tg]:checked', d)?.value;
          if (v == null) { $('#dfb', d).textContent = 'اختار إجابة الأول.'; return; }
          submit({ type: 'telegram', choice: +v }, $('#dfb', d));
        };
      },
    },

    // 8. The evidence board
    {
      title: 'لوحة الأدلة',
      brief: 'ست ورقات على اللوحة. وصّل بين أي ورقتين فيهم نفس الشخص أو نفس الحادثة أو نفس الشركة. <b>اربط الورق اللي ليه علاقة ببعض في شبكة واحدة بـ ٤ خيوط</b>. ورقة منهم مالهاش علاقة بحاجة.',
      desk: () => {
        const C = [
          ['أ', 'نعي في الأهرام، ١١ مايو ٩٦', 'هاني صبري نور، ٢٤ سنة، مات في انهيار كوبري الزهراء. والده صبري نور كمساري على خط الصعيد.'],
          ['ب', 'كارنيه السكة الحديد', 'صبري نور، كمساري أول، القاهرة – أسوان.'],
          ['ج', 'كشف طوارئ مستشفى الزهراء', 'المريض ١٤: هاني نور. الطبيبة المسؤولة: د. س. حمدي. الوفاة ٥:٥٢م.'],
          ['د', 'شهادة في التحقيق، ٩٦', '"أنا مضيت على كوبري الزهراء على أساس سجل المقاول." – م. عادل منسي'],
          ['هـ', 'كارت شخصي', 'مراد غنيم، منسّق مواقع، شركة دلتا ميكس. المقاول المسؤول: كوبري الزهراء.'],
          ['و', 'كارنيه طالبة', 'ليلى رزق، كلية الهندسة، جامعة أسوان.'],
        ];
        return `<div class="board" id="board"><svg id="strings" aria-hidden="true"></svg>${C.map(([id, h, t]) => `<button type="button" class="bcard" data-id="${id}"><b>${id} · ${h}</b>${t}</button>`).join('')}</div>
          <div class="row" style="margin-top:14px"><button type="button" class="btn-primary" id="bd-ok">ثبّت اللوحة</button><button type="button" class="btn-small" id="bd-clear">شيل كل الخيوط</button></div><p class="fb" id="dfb"></p>`;
      },
      wire(d) {
        const edges = new Set(); let pick = null;
        const key2 = (a, b) => [a, b].sort().join('|');
        const draw = () => {
          if (!$('#board', d)) return;
          const box = $('#board', d).getBoundingClientRect(), svg = $('#strings', d);
          svg.innerHTML = [...edges].map(e => {
            const [a, b] = e.split('|').map(id => d.querySelector(`.bcard[data-id="${id}"]`).getBoundingClientRect());
            return `<line x1="${a.left + a.width / 2 - box.left}" y1="${a.top + a.height / 2 - box.top}" x2="${b.left + b.width / 2 - box.left}" y2="${b.top + b.height / 2 - box.top}" stroke="#d6453a" stroke-width="3" stroke-linecap="round"/>`;
          }).join('');
        };
        d.querySelectorAll('.bcard').forEach(c => c.onclick = () => {
          const id = c.dataset.id;
          if (!pick) { pick = id; c.classList.add('pick'); return; }
          d.querySelector('.bcard.pick')?.classList.remove('pick');
          if (pick !== id) { const k = key2(pick, id); edges.has(k) ? edges.delete(k) : edges.add(k); }
          pick = null; draw();
        });
        new ResizeObserver(draw).observe($('#board', d));
        $('#bd-clear', d).onclick = () => { edges.clear(); draw(); };
        $('#bd-ok', d).onclick = () => submit({ type: 'board', edges: [...edges].map(e => e.split('|')) }, $('#dfb', d));
      },
    },

    // 9. The reconstruction (final)
    {
      title: 'إعادة تمثيل الليلة',
      brief: 'دلوقتي عندك كل الخيوط. جاوب على الأسئلة الخمسة، ولو روايتك صح الليلة هتتعاد قدامك زي ما حصلت بالظبط.',
      desk: () => {
        const Q = [
          ['إيه اللي حصل لعادل منسي؟', ['اتخطف', 'اتأذى', 'نزل من القطر بإرادته', 'ماركبش القطر أصلاً']],
          ['إمتى وفين؟', ['١١:١٠ في بني سويف', '١٢:٢١ في المنيا', '٣:٤٢ عند إشارة كيلو ٤٦٨', '٤:٠٥ في سوهاج']],
          ['مين من اللي في القطر كان عارف إن القطر هيقف، واستنى عادل عند الباب؟', ['مراد غنيم', 'صبري نور الكمساري', 'ليلى رزق', 'د. سلوى حمدي']],
          ['مين شايل الملف الأزرق لأسوان؟', ['ليلى رزق', 'د. سلوى حمدي', 'الحاجة فوقية', 'مراد غنيم']],
          ['مراد كان في القطر ليه؟', ['علشان يسرق عادل', 'علشان يساعده', 'علشان يبلّغ عنه شركة دلتا ميكس', 'صدفة']],
        ];
        return `<div style="display:grid;gap:16px">${Q.map(([q, opts], i) => `<div><p class="q" id="q-f${i}">${i + 1}. ${q}</p><div class="choices" role="radiogroup" aria-labelledby="q-f${i}">${opts.map((o, j) => `<label><input type="radio" name="f${i}" value="${j}" />${o}</label>`).join('')}</div></div>`).join('')}</div>
          <button type="button" class="btn-primary" id="fn-ok" style="margin-top:16px">قدّم الرواية</button><p class="fb" id="dfb"></p>`;
      },
      wire(d) {
        $('#fn-ok', d).onclick = () => {
          const got = [0, 1, 2, 3, 4].map(i => $(`input[name=f${i}]:checked`, d)?.value);
          if (got.includes(undefined)) { $('#dfb', d).textContent = 'جاوب على الأسئلة الخمسة.'; return; }
          submit({ type: 'story', answers: got.map(Number) }, $('#dfb', d));
        };
      },
    },
  ];

  // ---------- finale: the night replayed as it really happened ----------
  const CAPTIONS = [
    [m(23, 38), 'إعادة تمثيل الليلة، زي ما حصلت فعلاً.'],
    [m(23, 40), '١١:٤٠ · مراد بينام بعد كوباية شاي ينسون من الدكتورة «علشان أعصابه».'],
    [m(23, 45), '١١:٤٥ · في الممر، عادل بيسلّم سلوى الملف الأزرق.'],
    [m(0, 18), '١٢:٢٠ · في محطة المنيا، عادل بيسيب جواب لبنته في عربة البوسطة.'],
    [m(0, 35), 'الكل نايم. ومراد أكتر واحد.'],
    [m(3, 14), '٣:١٤ · صبري صاحي قبل الميعاد. الاتفاق اتعمل في القاهرة قبلها بيومين، على تليفون ابن عمه رجب اللي شغال في كشك الإشارة.'],
    [m(3, 34), '٣:٣٤ · عادل بيلبس المعطف الرمادي وياخد الشنطة الصغيرة.'],
    [m(3, 40), '٣:٤٢ · القطر بيقف. سلوى بتراقب الممر. صبري بيفتح الباب الورّاني. ليلى بتبص من ورا الستارة.'],
    [m(3, 44), 'عادل نزل. رجب مستنيه بعربية، وهيوصّله بيت أخته في سوهاج.'],
  ];
  // Each beat: the clock runs to its time while its voice line plays; the next beat waits for both.
  const BEATS = [
    [m(23, 38), ['finale_01']], [m(23, 40), ['finale_02']], [m(23, 45), ['finale_03']], [m(0, 18), ['finale_04']],
    [m(0, 35), ['finale_05']], [m(3, 14), ['finale_06', 'finale_07']], [m(3, 34), ['finale_08']],
    [m(3, 40), ['finale_09']], [m(3, 44), ['finale_10']], [m(3, 50), []],
  ];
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
    sound.preload(BEATS.flatMap(b => b[1]).concat(['ending_01', 'ending_02']));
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
      sound.seq(['ending_01', 'ending_02']);
      mark('finale');
      showModal(`<p class="step">${late ? 'فريق تاني قفل القضية قبلكم' : 'القضية اتقفلت'}</p><h2>مفيش خاطف</h2>
        <p>فيه مهندس مضى على ورقة وهو مصدّق، وأب فقد ابنه، ودكتورة كانت جنبه ساعة ما مات. التلاتة اتفقوا على حاجة واحدة: يوصّلوا الورق الأصلي لقاضية صادقة في أسوان. صبري شاف كارت دلتا ميكس في محفظة مراد وهو بيخرم تذكرته، فنقله بعيد عن عادل. ومراد، الراجل اللي شكله مريب، هو الوحيد اللي ماعملش حاجة غير إنه بلّغ.</p>
        <p>القاضية سميرة إدريس هتستلم الملف الساعة ١٠:٣٠ الصبح من إيد الدكتورة سلوى. وعادل هيتّصل ببنته بالليل.</p>`, 'شوف النتيجة', () => onClose());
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
    }
  }

  // ---------- intro ----------
  api.setMode('investigate');
  function begin(first) {
    started = true;
    shown = view?.step ?? 0;
    if (!view?.ending) render();
    sound.unlock(); sound.loop('sfx_train_loop', .06).catch(() => {});
    if (first) { if (api.T < 5) sound.bed('sfx_station', .08); sound.seq(['intro_01', 'intro_02']); }
    update(view);
  }
  const intro = () => {
    if (view?.ending) { started = true; shown = view.step; startEnding(); return; }
    if (!seen('intro')) {
      showModal(`<p class="step">قضية · القطار الأخير</p><h2>كابينة ٤ فاضية</h2>
        <p>«يا حضرات الظباط، مهندس وزارة الإسكان عادل منسي اختفى من القطر في نص الليل. السرير مترتب، والشنطة الكبيرة موجودة، ومحدش شاف حاجة.</p>
        <p>عندكم شهادات الركاب، وتذاكرهم، والليلة كلها على شريط الوقت تحت. كل واحد في القطر ده بيقول الحقيقة... بس مش كلها.»</p>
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
