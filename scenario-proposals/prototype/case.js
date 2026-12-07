// The Midnight Express: case flow, puzzles, hints, finale.
// Prototype: answers are checked here. In the platform each `check` becomes a server `act()`; the client only sends the team's input.

const $ = (sel, root = document) => root.querySelector(sel);
const norm = s => String(s).replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[\s‏‎:.,-]/g, '').replace(/[أإآ]/g, 'ا').toLowerCase();
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

import { sound } from './audio.js';

export function initCase(api) {
  const { m, fmt } = api;
  const panel = $('#case'), desk = $('#desk'), modal = $('#modal'), caption = $('#caption');
  const st = { step: 0, wrong: 0, hints: 0, hintShown: 0, started: 0, before: 0 };

  // ---------- saved progress: the step reached, mistakes, hints and time played. Never answers. ----------
  const SAVE = 'train-progress';
  const played = () => st.before + (st.started ? performance.now() - st.started : 0);
  const load = () => { try { const v = JSON.parse(localStorage.getItem(SAVE)); return v && v.step > 0 && v.step < STEPS.length ? v : null; } catch { return null; } };
  const save = () => { if (!st.started || st.done) return; try { localStorage.setItem(SAVE, JSON.stringify({ step: st.step, wrong: st.wrong, hints: st.hints, played: Math.round(played()) })); } catch {} };
  const forget = () => { try { localStorage.removeItem(SAVE); } catch {} };
  setInterval(save, 5000); addEventListener('pagehide', save);

  // ---------- shared UI ----------
  function showModal(html, button, onClose) {
    modal.innerHTML = `<div class="modal-box" role="dialog" aria-modal="true">${html}<button type="button" class="btn-primary" id="modal-ok">${button}</button></div>`;
    modal.hidden = false; $('#modal-ok').focus();
    $('#modal-ok').onclick = () => { modal.hidden = true; onClose && onClose(); };
  }
  function openDesk(title, html, wire) {
    desk.innerHTML = `<div class="desk-head"><h2>${title}</h2><button type="button" class="btn-small" id="desk-close">اقفل الدليل</button></div>${html}`;
    sound.play('sfx_paper', .35);
    desk.hidden = false; desk.scrollTop = 0; $('#desk-close').onclick = () => { desk.hidden = true; };
    wire && wire(desk);
  }
  const fb = msg => { const el = $('#fb'); if (el) el.textContent = msg; };
  function wrong(msg) { st.wrong++; fb(msg); return msg; }
  function solve() {
    const s = STEPS[st.step];
    const rv = typeof s.reveal === 'function' ? s.reveal() : s.reveal;
    desk.hidden = true; api.pinEnabled = false; api.onPin = null; api.follow(null);
    sound.play('sfx_solve', .4); if (STEPS[st.step].title === 'التلغراف') setTimeout(() => sound.seq(['telegram_mourad']), 1400);
    showModal(`<p class="step">المرحلة ${st.step + 1} اتحلّت</p><h2>${rv.title}</h2><p>${rv.text}</p>`, st.step + 1 < STEPS.length ? 'كمّل التحقيق' : 'شوف اللي حصل', () => { st.step++; st.hintShown = 0; panel.classList.remove('min'); render(); });
  }

  function render() {
    const s = STEPS[st.step];
    if (!s) return;
    save();
    const prog = STEPS.map((_, i) => `<i class="${i < st.step ? 'done' : i === st.step ? 'now' : ''}"></i>`).join('');
    const hints = s.hints.slice(0, st.hintShown).map(h => `<div class="hint-box">${h}</div>`).join('');
    panel.innerHTML = `
      <div class="case-top"><div><p class="step">المرحلة ${st.step + 1} من ${STEPS.length}</p><h2>${s.title}</h2></div><button type="button" class="btn-small sheet-toggle" id="sheet-toggle" aria-expanded="${!panel.classList.contains('min')}">${panel.classList.contains('min') ? 'افتح' : 'صغّر'}</button></div>
      <div class="prog" aria-hidden="true">${prog}</div>
      <p class="brief">${s.brief}</p>
      <div class="area" id="area"></div>
      <p class="fb" id="fb" role="status"></p>
      ${hints}
      <div class="row">
        ${s.desk ? '<button type="button" class="btn-primary btn-small" id="open-desk">افتح الدليل</button>' : ''}
        ${st.hintShown < s.hints.length ? `<button type="button" class="btn-small" id="hint">تلميح ${st.hintShown + 1}</button>` : ''}
        ${st.step > 0 ? '<button type="button" class="btn-small" id="restart">ابدأ من الأول</button>' : ''}
      </div>
      ${SOLO ? `<details class="hint-box" style="margin-top:10px"><summary>اعرض الحل</summary><p>${SOL[st.step]}</p><button type="button" class="btn-small" id="skip">تخطّى المرحلة</button></details>` : ''}
      <label class="truth dev-only"><input type="checkbox" id="truth" /> اعرض اللي حصل فعلاً</label>`;
    $('#sheet-toggle').onclick = () => { panel.classList.toggle('min'); render(); };
    s.scene && s.scene($('#area'));
    if (s.desk) { $('#open-desk').onclick = () => openDesk(s.title, s.desk(), s.wire); }
    const rs = $('#restart'); if (rs) rs.onclick = () => { if (confirm('تبدأ القضية من الأول؟ المراحل اللي اتحلت هتتمسح.')) { forget(); st.started = 0; location.reload(); } };
    const hb = $('#hint'); if (hb) hb.onclick = () => { st.hintShown++; st.hints++; render(); };
    const sk = $('#skip'); if (sk) sk.onclick = () => { if (st.step === STEPS.length - 1) { desk.hidden = true; finale(); } else solve(); };
    $('#truth').onchange = e => api.setMode(e.target.checked ? 'truth' : 'investigate');
  }

  // Phone: the panel is a bottom sheet; tell the scene how tall it is so the train stays in view above it.
  const phone = matchMedia('(max-width: 700px)');
  let sheetH = -1;
  const syncSheet = () => {
    const h = phone.matches && !panel.hidden ? Math.round(panel.getBoundingClientRect().height) : 0;
    if (h === sheetH) return; sheetH = h;
    document.documentElement.style.setProperty('--sheet', h + 'px');
    dispatchEvent(new CustomEvent('sheet', { detail: h }));
  };
  new ResizeObserver(syncSheet).observe(panel); phone.addEventListener('change', syncSheet);

  // ---------- solo mode (?solo): solution + skip under every step, for the designer only ----------
  const SOLO = new URLSearchParams(location.search).has('solo');
  const SOL = [
    'اسحب الوقت لـ ٣:٤٢، ودوس على شبح سلوى اللي في الممر أو شبح الكمساري عند الباب الورّاني (الاتنين حسب ليلى)، وبعدين "ثبّت التناقض هنا".',
    'ساعة فوقية كانت ٨:٤٩ وساعة الرصيف ٩:٠٠، يعني متأخرة ١١ دقيقة. ٣:٣١ + ١١ = <b>٣:٤٢</b>.',
    'عند ٣:٤٢ العمود اللي جنب الإشارة الحمرا مكتوب عليه <b>٤٦٨</b>.',
    'التذكرة اللي عليها ✚ هي تذكرة <b>مراد غنيم</b>، وكابينته الأصلية <b>٤</b>.',
    'خلّي الوقت بين ١١:٤٥ و١١:٥٥ والسماعة ناحية الشمال (حوالي ٢٠٪). الإجابة: <b>الملف الأزرق لسلوى</b>.',
    'أوائل السطور: م ش ه و ص ل، يعني <b>مش هوصل</b>.',
    'الساعة ١١:١٠ القطر كان بين بني سويف والمنيا ومفيش مكتب، فالختم مزوّر. العدسة بتكشف تحت الحبر الكود <b>BS</b> والوقت <b>22:51</b>. جدول الأكواد بيقول BS يعني بني سويف، وشريط الوقت بيأكد إن القطر كان واقف هناك من ١٠:٤٩ لـ ١٠:٥٤. الإجابة: <b>بني سويف</b>.',
    'أي ٤ خيوط تربط أ وب وج ود وهـ في شبكة واحدة، مثلاً <b>أ–ب</b>، <b>أ–ج</b>، <b>أ–د</b>، <b>د–هـ</b>. ورقة ليلى (و) تفضل لوحدها.',
    '١: نزل بإرادته. ٢: ٣:٤٢ عند إشارة كيلو ٤٦٨. ٣ (مين كان عارف الوقفة واستنى عند الباب): صبري الكمساري. ٤: د. سلوى. ٥: يبلّغ عنه دلتا ميكس.',
  ];

  // ---------- the steps ----------
  const STEPS = [
    // 1. Ghosts of the testimonies
    {
      title: 'أشباح الشهادات',
      brief: 'كل شهادة بتظهر كأشباح ملوّنة: صاحبها قال إنه كان فين، وقال إنه شاف مين. اسحب الوقت لحد ما تلاقي <b>نفس الشخص في مكانين في نفس اللحظة</b>. دوس على الشبح وثبّت التناقض.',
      hints: ['الأشباح بتتزحم ساعة ما القطر وقف في الضلمة. اسحب الوقت لآخر الليل.', 'قارن شهادة ليلى بشهادة سلوى حوالين الساعة ٣:٤٠.'],
      scene(area) {
        api.pinEnabled = true;
        api.onPin = (gh, t) => {
          // Two true contradictions in Laila's account: the doctor in the corridor, the conductor at the back door.
          if ((gh.subject === 'salwa' && t >= m(3, 40) && t < m(3, 44)) || (gh.subject === 'sabry' && t >= m(3, 40) && t < m(3, 43))) {
            st.pinned = gh.subject; solve(); return '';
          }
          return wrong('الشبح ده متّسق مع باقي الشهادات في اللحظة دي.');
        };
        area.innerHTML = '<ul id="witnesses" style="list-style:none;margin:0;padding:0;display:grid;gap:8px"></ul>';
        const list = $('#witnesses');
        for (const w of api.WITNESSES) {
          const li = document.createElement('li');
          li.innerHTML = `<label><input type="checkbox" ${api.shown.has(w.id) ? 'checked' : ''} data-w="${w.id}" /><span class="who"><span class="sw" style="background:#${w.color.toString(16).padStart(6, '0')}"></span>${w.name}</span><q>${w.quote}</q></label>`;
          list.appendChild(li);
        }
        list.onchange = e => { const id = e.target.dataset.w; if (!id) return; e.target.checked ? api.shown.add(id) : api.shown.delete(id); api.refreshGhostList(); };
      },
      // One reveal for both answers; it opens with the ghost the team pinned, so neither reads as the wrong one.
      reveal: () => {
        const salwa = 'الدكتورة سلوى واقفة في الممر، وهي قالت إنها نامت من الساعة واحدة لحد الصبح';
        const sabry = 'الكمساري عند الباب الورّاني ماسك كشاف، وهو قال إنه فضل في مكانه عند الإشارة';
        const [first, second] = st.pinned === 'sabry' ? [sabry, salwa] : [salwa, sabry];
        return { title: 'في ٣:٤٢، اتنين مش في المكان اللي قالوه', text: `ليلى صحيت على الفرملة وبصّت من الستارة: ${first}. وفي نفس اللحظة، ${second}. شهادتين بيقعوا مع بعض في لحظة ما القطر وقف في الضلمة. وفوقية صحيت على صوت فرملة... بس ساعتها بتقول ٣:٣١.` };
      },
    },

    // 2. Fawkia's slow watch
    {
      title: 'ساعة الحاجة فوقية',
      brief: 'فوقية صحيت على صوت الفرملة وساعتها كانت ٣:٣١. بس ساعتها مش مظبوطة. اعرف الوقت الحقيقي وظبّطه على ساعتها.',
      hints: ['بص على ساعة الرصيف في رمسيس لحظة قيام القطر (أول الشريط)، وقارنها بساعة فوقية في نفس اللحظة.', 'ساعتها متأخرة ١١ دقيقة. زوّدهم على ٣:٣١.'],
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
        $('#watch-ok', d).onclick = () => {
          if (mins === 3 * 60 + 42) solve();
          else { st.wrong++; $('#dfb', d).textContent = 'ده مش الوقت الحقيقي. قارن ساعتها بساعة الرصيف.'; }
        };
        draw();
      },
      reveal: { title: 'الساعة ٣:٤٢ بالظبط', text: 'ساعة فوقية متأخرة ١١ دقيقة، يعني الفرملة كانت ٣:٤٢. القطر وقف في وسط الغيط في مكان مفيهوش محطة، في نفس اللحظة اللي سلوى كانت فيها في الممر.' },
    },

    // 3. The window is a map
    {
      title: 'الشباك خريطة',
      brief: 'القطر وقف ٣:٤٢ في مكان مفيهوش محطة. اسحب الوقت للحظة دي وبص برّه الشباك: كل كيلو على الخط له عمود أبيض عليه رقمه. <b>القطر وقف عند كيلو كام؟</b>',
      hints: ['اسحب الوقت لـ ٣:٤٢ بالظبط، وبص في الشبابيك اللي في النص.', 'جنب الإشارة الحمرا فيه عمود أبيض صغير عليه رقم.'],
      scene(area) {
        area.innerHTML = `<label class="q" for="km">رقم الكيلو</label><input type="text" id="km" inputmode="numeric" autocomplete="off" /><button type="button" class="btn-primary" id="km-ok">ثبّت المكان</button>`;
        $('#km-ok').onclick = () => { norm($('#km').value) === '468' ? solve() : wrong('الرقم ده مش مكان الوقفة. اتأكد إنك على ٣:٤٢.'); };
      },
      reveal: { title: 'إشارة كيلو ٤٦٨', text: 'الإشارة دي بقت حمرا من ٣:١٥ لحد ٣:٤٦: أطول من أي وقفة عادية. في كشك الإشارة نور، يعني فيه حد صاحي. حد طلب إن القطر يقف هنا.' },
    },

    // 4. The conductor's punch
    {
      title: 'خرامة الكمساري',
      brief: 'الكمساري بيخرم كل تذكرة بشكل مختلف حسب اللي حصل. ارفع التذاكر للنور واعرف مين اتغيّر سريره، وكان في كابينة كام في الأول.',
      hints: ['دوس "ارفع للنور" علشان الخروم تبان، وبص على الدليل اللي فوق التذاكر.', 'التذكرة اللي فيها علامة ✚ هي اللي سريرها اتغيّر. الكابينة الأصلية مكتوبة على التذكرة نفسها.'],
      desk: () => {
        const T = [['م. عادل منسي', '٢ / ٤ / أ', '● ▲'], ['مراد غنيم', '٢ / ٤ / ب', '● ▲ ✚'], ['د. سلوى حمدي', '٢ / ٣ / أ', '● ▲'], ['ليلى رزق', '٢ / ٥ / أ', '● ▲'], ['فوقية عبد الصمد', '٢ / ٦ / أ', '● ▲']];
        return `<div class="legend"><span>● ركب من رمسيس</span><span>▲ اتراجعت في الجيزة</span><span>✚ اتغيّر سريره بأمر الكمساري</span></div>
          <div class="row" style="margin:12px 0"><button type="button" class="btn-small" id="light">ارفع للنور</button></div>
          <div class="tickets" id="tk">${T.map(([n, b, h]) => `<div class="ticket"><b>${n}</b><br/>عربة / كابينة / سرير<br/><span style="font-family:var(--font-mono)">${b}</span><span class="holes" aria-label="خروم">${h}</span></div>`).join('')}</div>
          <div class="cols" style="margin-top:16px">
            <div><p class="q">مين اتغيّر سريره؟</p><div class="choices">${['م. عادل منسي', 'مراد غنيم', 'د. سلوى حمدي', 'ليلى رزق', 'فوقية عبد الصمد'].map((n, i) => `<label><input type="radio" name="who" value="${i}" />${n}</label>`).join('')}</div></div>
            <div><p class="q">كان في كابينة كام في الأول؟</p><div class="choices">${[2, 3, 4, 5, 6].map(n => `<label><input type="radio" name="comp" value="${n}" />كابينة ${n}</label>`).join('')}</div></div>
          </div>
          <button type="button" class="btn-primary" id="tk-ok" style="margin-top:14px">ثبّت</button><p class="fb" id="dfb"></p>`;
      },
      wire(d) {
        $('#light', d).onclick = () => $('#tk', d).classList.toggle('lit');
        $('#tk-ok', d).onclick = () => {
          const who = $('input[name=who]:checked', d)?.value, comp = $('input[name=comp]:checked', d)?.value;
          if (who === '1' && comp === '4') solve(); else { st.wrong++; $('#dfb', d).textContent = 'مش مظبوط. ارفع التذاكر للنور وبص على العلامات.'; }
        };
      },
      reveal: { title: 'مراد كان مفروض ينام جنب عادل', text: 'مراد اشترى السرير اللي جنب عادل في كابينة ٤ بعده بدقيقتين بس. والكمساري نقله لكابينة ٢ الساعة ٩:٥٠. هل الكمساري كان بيحمي عادل؟' },
    },

    // 5. The stethoscope on the wall
    {
      title: 'السمّاعة على الحيطة',
      brief: 'دكتورة سلوى نسيت سمّاعتها في كابينة ٣. حطّها على حيطة الكابينة واسمع: في وقت معيّن من الليل، اتقال كلام مهم ورا الباب. <b>اسحب الوقت</b> و<b>حرّك السماعة</b> لحد ما الكلام يوضح.',
      hints: ['الكلام ده اتقال قبل ما الناس تنام، قبل نص الليل.', 'جرّب الوقت بين ١١:٤٥ و١١:٥٥، وحرّك السماعة ناحية باب الكابينة (الناحية الشمال من الشريط).'],
      scene(area) {
        const phrase = 'عادل: الملف الأزرق ده أمانة معاكي يا دكتورة، لحد ما يوصل إيد القاضية في أسوان. ومحدش يعرف إنه معاكي.';
        area.innerHTML = `<div class="stetho">
          <label class="q" for="pos">مكان السماعة على الحيطة</label>
          <input type="range" id="pos" min="0" max="100" value="20" style="direction:ltr;accent-color:var(--brass)" />
          <div class="meter" aria-hidden="true"><i id="clar"></i></div>
          <div class="muffled" id="muf" aria-live="polite"></div>
          <p class="q">عادل سلّم إيه، ولمين؟</p>
          <div class="choices">${['الشنطة البنية لصبري', 'الملف الأزرق لسلوى', 'فلوس لمراد', 'مفتاح لليلى'].map((n, i) => `<label><input type="radio" name="give" value="${i}" />${n}</label>`).join('')}</div>
          <button type="button" class="btn-primary" id="st-ok">ثبّت</button></div>`;
        const chars = 'ابتثجحخدذرزسشصضطظعغفقكلمنهوي';
        let raf, wall = null; sound.wall().then(w => { wall = w; });
        const tick = () => {
          if (!document.body.contains($('#muf'))) { wall && wall.stop(); return cancelAnimationFrame(raf); }
          const t = api.T, pos = +$('#pos').value;
          const timeOk = t >= m(23, 45) && t < m(23, 56) ? 1 : (t >= m(23, 40) && t < m(0, 0) ? .35 : 0);
          const clar = Math.max(0, 1 - Math.abs(pos - 18) / 40) * timeOk;
          $('#clar').style.width = Math.round(clar * 100) + '%';
          wall && wall.set(clar, timeOk ? 1 : .15);
          let seed = Math.floor(performance.now() / 180);
          const r = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
          $('#muf').textContent = clar < .05 ? '...صوت عجل القطر بس...' : [...phrase].map(c => c === ' ' ? ' ' : (r() < clar * clar * 1.15 ? c : (r() < .5 ? '·' : chars[Math.floor(r() * chars.length)]))).join('');
          raf = requestAnimationFrame(tick);
        };
        tick();
        $('#st-ok').onclick = () => { $('input[name=give]:checked')?.value === '1' ? solve() : wrong('مش ده اللي اتقال. اسمع تاني.'); };
      },
      reveal: { title: 'الملف بقى مع سلوى', text: 'قبل نص الليل بربع ساعة، عادل سلّم الملف الأزرق للدكتورة سلوى وطلب منها توصله للقاضية في أسوان. يعني لو حد عايز الملف، مش هيلاقيه مع عادل.' },
    },

    // 6. The letter to Mona
    {
      title: 'جواب لمنى',
      brief: 'كاتب البوسطة في المنيا سلّم جواب عادل كان باعته لبنته منى الساعة ١٢:٢٤. الجواب شكله عادي. <b>اطويه</b> وشوف عادل كان عايز يقول لها إيه.',
      hints: ['حرّك "اطوي الجواب" لحد الآخر. اللي هيفضل باين هو أول حرف من كل سطر.', 'اقرا الحروف من فوق لتحت.'],
      desk: () => {
        const L = ['متقلقيش من كلام الدكتور يا منى،', 'شوية تعب في القلب، والباقي عنيد زي ما انتي عارفة.', 'هتسمعي صوتي في التليفون قريب.', 'ورق الشغل كله مع ناس أمينة.', 'صدّقيني، هكون في أمان ودفا في مكان تاني.', 'لو حد سألك، قوليله أبويا رجّع اللي استلفه.'];
        return `<div class="cols"><div class="paper letter" id="letter"><p class="dim" style="margin:0 0 6px">بنتي الغالية،</p>${L.map(l => `<div class="ln"><span class="first">${l[0]}</span><span class="rest">${l.slice(1)}</span></div>`).join('')}<p class="dim" style="margin:6px 0 0">أبوكي، عادل</p></div>
          <div><label class="q" for="fold">اطوي الجواب</label><input type="range" id="fold" min="0" max="100" value="0" style="width:100%;direction:ltr;accent-color:var(--brass)" />
          <label class="q" for="msg" style="display:block;margin-top:14px">عادل كان عايز يقول لها إيه؟</label><input type="text" id="msg" autocomplete="off" />
          <button type="button" class="btn-primary" id="lt-ok" style="margin-top:10px">ثبّت</button><p class="fb" id="dfb"></p></div></div>`;
      },
      wire(d) {
        $('#fold', d).oninput = e => { const f = e.target.value / 100; d.querySelectorAll('.rest').forEach(r => { r.style.transform = `scaleX(${1 - f})`; r.style.opacity = 1 - f; }); };
        $('#lt-ok', d).onclick = () => { norm($('#msg', d).value) === norm('مش هوصل') ? solve() : (st.wrong++, $('#dfb', d).textContent = 'مش دي الرسالة. اطوي الجواب لحد الآخر.'); };
      },
      reveal: { title: '«مش هوصل»', text: 'عادل كان عارف من الأول إنه مش هيوصل أسوان، وكان بيطمّن بنته إنه هيبقى في أمان. ده مش خطف. ده راجل اختار يختفي.' },
    },

    // 7. The telegram
    {
      title: 'التلغراف',
      brief: 'مراد بيقول إنه بعت تلغراف لمراته من مكتب المنيا الساعة ١١:١٠، يعني ماكانش جنب الكابينة. افحص الإيصال، و<b>اسحب الوقت لـ ١١:١٠</b> وشوف القطر كان فين.',
      hints: ['اسحب الوقت لـ ١١:١٠ وبص على المكان تحت الساعة فوق.', 'استعمل العدسة على الختم ورقم الإيصال: الحبر الأصلي باين تحت. وبعدين اتأكد من شريط الوقت إن القطر كان في المحطة دي ساعتها.'],
      desk: () => `
        <div class="cols">
          <div class="paper receipt" id="rc"><h4>هيئة التلغراف المصرية · إيصال</h4>
            <p>ختم المكتب: <b class="serial stamp"><span class="over">المنيا · 23:10</span><span class="under">تحت الحبر: BS · 22:51</span></b> · 11 مارس 98</p>
            <p>رقم الإيصال: <span class="serial"><span class="under">BS-0472</span><span class="over">MY-0472</span></span></p>
            <p>إلى: شركة دلتا ميكس، القاهرة</p>
            <p class="dim">أكواد المكاتب: BS بني سويف · MY المنيا · AS أسيوط · SO سوهاج</p></div>
          <div><div class="row"><button type="button" class="btn-small" id="lens">حط العدسة على الإيصال</button></div>
            <p class="q" style="margin-top:14px">التلغراف اتبعت منين فعلاً؟</p>
            <div class="choices">${['الجيزة', 'بني سويف', 'المنيا', 'أسيوط'].map((n, i) => `<label><input type="radio" name="tg" value="${i}" />${n}</label>`).join('')}</div>
            <button type="button" class="btn-primary" id="tg-ok" style="margin-top:10px">ثبّت</button><p class="fb" id="dfb"></p></div>
        </div>`,
      wire(d) {
        $('#lens', d).onclick = () => $('#rc', d).classList.toggle('lens');
        $('#tg-ok', d).onclick = () => { $('input[name=tg]:checked', d)?.value === '1' ? solve() : (st.wrong++, $('#dfb', d).textContent = 'مش مظبوط. القطر كان فين الساعة ١١:١٠؟'); };
      },
      reveal: { title: 'التلغراف اتبعت من بني سويف', text: 'الساعة ١١:١٠ القطر كان بين بني سويف والمنيا ومفيش مكتب. الختم الحقيقي تحت الحبر: بني سويف ٢٢:٥١، يعني وقت ما القطر كان واقف هناك. مراد غيّر المكتب والوقت. ونسخة الكربون في أجندة مراد بتقول: <b>«الهدف في عربة ٢ كابينة ٤. منتظر التعليمات»</b>. مراد كان بيبلّغ عن عادل من أول الليلة.' },
    },

    // 8. The evidence board
    {
      title: 'لوحة الأدلة',
      brief: 'ست ورقات على اللوحة. وصّل بين أي ورقتين فيهم نفس الشخص أو نفس الحادثة أو نفس الشركة. <b>اربط الورق اللي ليه علاقة ببعض في شبكة واحدة بـ ٤ خيوط</b>. ورقة منهم مالهاش علاقة بحاجة.',
      hints: ['دوس على ورقة وبعدين على ورقة تانية علشان توصلهم. دوس تاني على نفس الخيط علشان تشيله.', 'الخيوط الصح: الكوبري في النص. ابن صبري، والدكتورة، والمهندس، والشركة.'],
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
        const key = (a, b) => [a, b].sort().join('-');
        const draw = () => {
          if (!$('#board', d)) return;
          const box = $('#board', d).getBoundingClientRect(), svg = $('#strings', d);
          svg.innerHTML = [...edges].map(e => {
            const [a, b] = e.split('-').map(id => d.querySelector(`.bcard[data-id="${id}"]`).getBoundingClientRect());
            return `<line x1="${a.left + a.width / 2 - box.left}" y1="${a.top + a.height / 2 - box.top}" x2="${b.left + b.width / 2 - box.left}" y2="${b.top + b.height / 2 - box.top}" stroke="#d6453a" stroke-width="3" stroke-linecap="round"/>`;
          }).join('');
        };
        d.querySelectorAll('.bcard').forEach(c => c.onclick = () => {
          const id = c.dataset.id;
          if (!pick) { pick = id; c.classList.add('pick'); return; }
          d.querySelector('.bcard.pick')?.classList.remove('pick');
          if (pick !== id) { const k = key(pick, id); edges.has(k) ? edges.delete(k) : edges.add(k); }
          pick = null; draw();
        });
        new ResizeObserver(draw).observe($('#board', d));
        $('#bd-clear', d).onclick = () => { edges.clear(); draw(); };
        $('#bd-ok', d).onclick = () => {
          // Any 4 strings that tie the five related cards into one web count; Laila's card (و) must stay loose.
          const linked = ['أ', 'ب', 'ج', 'د', 'هـ'], par = Object.fromEntries(linked.map(x => [x, x]));
          const find = x => par[x] === x ? x : (par[x] = find(par[x]));
          let stray = false;
          for (const e of edges) { const [a, b] = e.split('-'); if (a === 'و' || b === 'و') { stray = true; continue; } par[find(a)] = find(b); }
          const one = linked.every(x => find(x) === find('أ'));
          if (one && !stray && edges.size === 4) solve();
          else { st.wrong++; $('#dfb', d).textContent = stray ? 'فيه ورقة مالهاش علاقة بالباقي، شيل خيوطها.' : !one ? 'لسه فيه ورقة مش متوصّلة بالباقي.' : `استعمل ٤ خيوط بالظبط (عندك ${edges.size}).`; }
        };
      },
      reveal: { title: 'كل الخيوط بتلفّ حوالين الكوبري', text: 'كمساري فقد ابنه. دكتورة كانت ماسكة إيده وهو بيموت. مهندس مضى على الكوبري وهو مصدّق. وشركة كسبت. محدش في القطر ده غريب عن التاني... غير ليلى.' },
    },

    // 9. The reconstruction (final)
    {
      title: 'إعادة تمثيل الليلة',
      brief: 'دلوقتي عندك كل الخيوط. جاوب على الأسئلة الخمسة، ولو روايتك صح الليلة هتتعاد قدامك زي ما حصلت بالظبط.',
      hints: ['كل إجابة ليها دليل اتحلّ قبل كده: الجواب، والساعة، والتذاكر، والسماعة، والتلغراف.', 'محدش اتخطف. فكّر مين كان مستني الوقفة قبل ما تحصل، ومين شايل الملف دلوقتي.', 'ارجع لأشباح الساعة ٣:٤٢: مين كان عند الباب الورّاني وقال إنه ماتحركش؟ وشوف كمان مين صحي قبل ما الإشارة تبقى حمرا.'],
      desk: () => {
        const Q = [
          ['إيه اللي حصل لعادل منسي؟', ['اتخطف', 'اتأذى', 'نزل من القطر بإرادته', 'ماركبش القطر أصلاً'], 2],
          ['إمتى وفين؟', ['١١:١٠ في بني سويف', '١٢:٢١ في المنيا', '٣:٤٢ عند إشارة كيلو ٤٦٨', '٤:٠٥ في سوهاج'], 2],
          ['مين من اللي في القطر كان عارف إن القطر هيقف، واستنى عادل عند الباب؟', ['مراد غنيم', 'صبري نور الكمساري', 'ليلى رزق', 'د. سلوى حمدي'], 1],
          ['مين شايل الملف الأزرق لأسوان؟', ['ليلى رزق', 'د. سلوى حمدي', 'الحاجة فوقية', 'مراد غنيم'], 1],
          ['مراد كان في القطر ليه؟', ['علشان يسرق عادل', 'علشان يساعده', 'علشان يبلّغ عنه شركة دلتا ميكس', 'صدفة'], 2],
        ];
        return `<div style="display:grid;gap:16px">${Q.map(([q, opts], i) => `<div><p class="q">${i + 1}. ${q}</p><div class="choices">${opts.map((o, j) => `<label><input type="radio" name="f${i}" value="${j}" />${o}</label>`).join('')}</div></div>`).join('')}</div>
          <button type="button" class="btn-primary" id="fn-ok" style="margin-top:16px">قدّم الرواية</button><p class="fb" id="dfb"></p>`;
      },
      wire(d) {
        const key = [2, 2, 1, 1, 2];
        $('#fn-ok', d).onclick = () => {
          const got = key.map((_, i) => $(`input[name=f${i}]:checked`, d)?.value);
          if (got.includes(undefined)) { $('#dfb', d).textContent = 'جاوب على الأسئلة الخمسة.'; return; }
          if (got.every((v, i) => +v === key[i])) { desk.hidden = true; finale(); }
          else {
            // A short lock after a wrong story, so five multiple-choice questions can't be brute-forced.
            st.wrong++; $('#dfb', d).textContent = 'الرواية فيها حاجة مش مظبوطة. راجع الأدلة، وجرّب تاني بعد ٥ ثواني.';
            const b = $('#fn-ok', d); b.disabled = true; setTimeout(() => { b.disabled = false; }, 5000);
          }
        };
      },
      reveal: { title: '', text: '' },
    },
  ];

  // ---------- finale: the night replayed as it really happened ----------
  const CAPTIONS = [
    [m(23, 38), 'إعادة تمثيل الليلة، زي ما حصلت فعلاً.'],
    [m(23, 40), '١١:٤٠ · مراد بينام بعد كوباية شاي ينسون من الدكتورة «علشان أعصابه».'],
    [m(23, 45), '١١:٤٥ · في الممر، عادل بيسلّم سلوى الملف الأزرق.'],
    [m(0, 18), '١٢:٢٠ · في محطة المنيا، عادل بيسيب جواب لبنته في عربة البوسطة.'],
    [m(0, 35), 'الكل نايم. ومراد أكتر واحد.'],
    [m(3, 14), '٣:١٤ · صبري بيكلّم ابن عمه رجب في كشك الإشارة: «خلّي الإشارة حمرا».'],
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
  function finale() {
    st.done = true; forget();
    api.setMode('truth'); api.follow(null);
    caption.hidden = false; panel.hidden = true;
    let raf;
    const tick = () => {
      let text = ''; for (const [t, c] of CAPTIONS) if (api.T >= t) text = c;
      caption.innerHTML = `<span>${text}</span>`;
      raf = requestAnimationFrame(tick);
    };
    tick();
    sound.preload(BEATS.flatMap(b => b[1]).concat(['ending_01', 'ending_02']));
    const beat = i => {
      const [t0, lines] = BEATS[i];
      if (i === BEATS.length - 1) return end();
      const t1 = BEATS[i + 1][0];
      let left = 2; const go = () => { if (--left === 0) beat(i + 1); };
      if (t0 <= m(3, 42) && t1 > m(3, 42)) setTimeout(() => sound.play('sfx_brake', .3), 900);
      api.play(t0, t1, Math.max(2.2, (t1 - t0) / 6), go);
      sound.seq(lines).then(go);
    };
    const end = () => {
      cancelAnimationFrame(raf); caption.hidden = true;
      const mins = Math.max(1, Math.round(played() / 60000));
      sound.seq(['ending_01', 'ending_02']);
      showModal(`<p class="step">القضية اتقفلت</p><h2>مفيش خاطف</h2>
        <p>فيه مهندس مضى على ورقة وهو مصدّق، وأب فقد ابنه، ودكتورة كانت جنبه ساعة ما مات. التلاتة اتفقوا على حاجة واحدة: يوصّلوا الورق الأصلي لقاضية صادقة في أسوان. ومراد، الراجل اللي شكله مريب، هو الوحيد اللي ماعملش حاجة غير إنه بلّغ.</p>
        <p>القاضية سميرة إدريس هتستلم الملف الساعة ١٠:٣٠ الصبح من إيد الدكتورة سلوى. وعادل هيتّصل ببنته بالليل.</p>
        <div class="stats"><span><b>${mins}</b>دقيقة</span><span><b>${st.wrong}</b>محاولة غلط</span><span><b>${st.hints}</b>تلميح</span></div>`, 'العب القضية تاني', () => location.reload());
    };
    beat(0);
  }

  // ---------- intro ----------
  api.setMode('investigate');
  const saved = load();
  showModal(`<p class="step">قضية · القطار الأخير</p><h2>كابينة ٤ فاضية</h2>
    <p>«يا حضرات الظباط، مهندس وزارة الإسكان عادل منسي اختفى من القطر في نص الليل. السرير مترتب، والشنطة الكبيرة موجودة، ومحدش شاف حاجة.</p>
    <p>عندكم شهادات الركاب، وتذاكرهم، والليلة كلها على شريط الوقت تحت. كل واحد في القطر ده بيقول الحقيقة... بس مش كلها.»</p>
    <p class="dim">اسحب شريط الوقت علشان تتنقّل في الليلة، ودوس على أي شبح علشان تقرّب عليه.</p>
    ${saved ? `<p class="hint-box">فيه تحقيق محفوظ: وصلتوا للمرحلة ${saved.step + 1} من ${STEPS.length}.</p>` : ''}`, saved ? 'كمّل التحقيق' : 'ابدأ التحقيق', () => {
    if (saved) Object.assign(st, { step: saved.step, wrong: saved.wrong | 0, hints: saved.hints | 0, before: saved.played | 0 });
    st.started = performance.now(); render();
    sound.unlock(); sound.loop('sfx_train_loop', .06).catch(() => {});
    if (api.T < 5) sound.bed('sfx_station', .08);
    sound.seq(['intro_01', 'intro_02']);
  });
  if (saved) {
    const fresh = document.createElement('button');
    fresh.type = 'button'; fresh.className = 'btn-small'; fresh.style.marginInlineStart = '10px'; fresh.textContent = 'ابدأ من الأول';
    fresh.onclick = () => { forget(); location.reload(); };
    $('#modal-ok').after(fresh);
  }

  let lastT = api.T;
  (function watchBrake() {
    const t = api.T;
    if (caption.hidden && lastT < m(3, 42) && t >= m(3, 42) && t - lastT < 30) sound.play('sfx_brake', .25);
    lastT = t; requestAnimationFrame(watchBrake);
  })();
  const mute = document.createElement('button');
  mute.type = 'button'; mute.className = 'btn-small mute'; mute.textContent = sound.muted ? 'الصوت: مقفول' : 'الصوت: شغّال';
  mute.onclick = () => { mute.textContent = sound.toggle() ? 'الصوت: مقفول' : 'الصوت: شغّال'; };
  document.body.appendChild(mute);

  window.__case = { st, solve, render, STEPS, sound };
}
