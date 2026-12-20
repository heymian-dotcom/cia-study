window.installTraining = function(C) {
  'use strict';
  const { esc } = C;
  const { pct } = StudyCoach;
  const draftKey = 'cia_exam_v2';
  const tab = Date.now()+'-'+Math.random();
  const $ = id => document.getElementById(id);
  const jumpTop = () => window.scrollTo(0,0);
  let activeSession = null; // null = setup screen; object = running practice or mock
  let examInterval = null;
  let setup = {
    tab: 'practice', // 'practice' | 'mock'
    part: 0,
    section: '',
    topic: '',
    status: 'all',   // 'all' | 'unseen' | 'wrong' | 'bookmarked'
    diff: 0,         // 0 | 1 | 2 | 3
    count: 7,
    mockPart: StudyCoach.focus(C),
    mockVariant: 'T',
  };

  function clearExamTimer() {
    if (examInterval) { clearInterval(examInterval); examInterval = null; }
  }

  function hasActiveExam() {
    return activeSession && activeSession.kind === 'mock' && !activeSession.finished;
  }

  const live=()=>activeSession?.kind==='practice'&&!activeSession.finished;
  function stillHere(s){
    if(s!==activeSession)return false;
    if(StudyRounds.owns(s))return true;
    activeSession=null;
    if(C.getRouteKey?.()==='practice')C.rerender();
    C.toast('练习已在另一个页面开启。可以从练习列表继续。');
    return false;
  }
  function trackQuestion(s){
    if(!s.since)return;
    // Include reading and mental work. Exclude feedback, background tabs,
    // visits to other pages and unattended screens.
    const add=Math.min(600000,Math.max(0,Date.now()-s.since))/1000;
    s.spent[s.idx]=(s.spent[s.idx]||0)+add;
    s.since=0;
  }
  function shelvePractice(){
    const s=activeSession;
    if(!live()||!stillHere(s))return;
    trackQuestion(s);
    StudyRounds.persist(C,s);
  }
  function resumeOnReload(){
    if(!StudyRounds.current(C)?.paused)activeSession=StudyRounds.resume(C);
  }
  function watchPractice(){
    if(!live()||!stillHere(activeSession))return;
    if(document.hidden){shelvePractice();return;}
    const s=activeSession;
    if(C.getRouteKey()==='practice'&&s.answers[s.idx]===undefined&&!s.since)s.since=Date.now();
  }
  addEventListener('pagehide',shelvePractice);
  addEventListener('pageshow',watchPractice);
  document.addEventListener('visibilitychange',watchPractice);
  addEventListener('storage',e=>{
    if(e.key===StudyRounds.key&&live()&&activeSession.stored)stillHere(activeSession);
  });
  function startSeven(part=0,transfer=false,previous=[],n=StudySeven.SIZE){
    const model=StudySeven.analyze(C);
    const reserved=StudyRounds.list(C).flatMap(s=>s.qids);
    const without=previous.concat(reserved);
    const make=transfer?StudySeven.transfer:StudySeven.session;
    let ids=make(C,model,part,n,without);
    if(ids.length<n&&!transfer)ids=make(C,model,part,n,previous);
    if(!ids.length){C.toast('暂时没有到期的换题，先练一组新题。');return startSeven(part,false,previous);}
    return startPractice(ids,(part?'Part '+part:'综合')+(transfer?' · 隔日换题':n===7?' · 每组七题':' · 计划练习'),{subject:part,transfer});
  }
  // ---------- Question pool filter ----------
  function filterQuestions(cfg) {
    return C.QUESTIONS.filter(q => {
      if (q.form && !(cfg.status === 'wrong' || cfg.status === 'bookmarked')) return false;
      if (cfg.part && q.part !== cfg.part) return false;
      if (cfg.section && q.sectionId !== cfg.section) return false;
      if (cfg.topic && q.topicId !== cfg.topic) return false;
      if (cfg.diff && q.difficulty !== cfg.diff) return false;
      if (cfg.status === 'unseen') {
        const s = C.state.qStats[q.id];
        if (s?.attempts || C.state.exposed[q.id]) return false;
      } else if (cfg.status === 'wrong') {
        if (!C.state.wrongSrs[q.id]) return false;
      } else if (cfg.status === 'bookmarked') {
        if (!C.state.bookmarks[q.id]) return false;
      }
      return true;
    });
  }

  function startPractice(qids, title = '专项练习', { skipRerender = false, subject, transfer=false } = {}) {
    if (hasActiveExam()) return;
    setup.tab = 'practice';
    if (!qids.length) { C.toast('当前筛选条件下没有题目'); return; }
    clearExamTimer();
    if(live())shelvePractice();
    const s = {
      id:StudyProgress.key(subject==null?'P':(transfer?'X':'D')+subject), kind: 'practice', subject,
      title,
      qids,
      idx: 0, orders: {}, doubts: {}, fresh: {},
      answers: {}, // idx -> chosen
      finished: false,
      startedAt: Date.now(),
    };
    if(!StudyRounds.claim(C,s))return;
    activeSession=s;
    if (!skipRerender) window.CIA.rerender();
    scrollTopFast();
  }

  function renderSetup(el) {
    C.updateNavBadges();
    const pool = filterQuestions(setup);
    const secs = setup.part ? C.PART_MAP[setup.part].sections : C.SECTIONS;
    const tops = setup.section
      ? C.SECTION_MAP[setup.section].topics
      : (setup.part ? C.TOPICS.filter(t => t.part === setup.part) : C.TOPICS);

    el.innerHTML = `
      <div class="fade-in stack">
        <div class="page-head">
          <div>
            <span class="eyebrow">双语场景题库 · 2025 考纲</span>
            <h1>练习与模拟考试</h1>
            <p>基础题随答随看解析。诊断和模拟卷另有独立题库，交卷后统一复盘。</p>
          </div>
          <div class="seg">
            <button class="${setup.tab === 'practice' ? 'on' : ''}" id="tab-prac">专项刷题</button>
            <button class="${setup.tab === 'mock' ? 'on' : ''}" id="tab-mock">限时模考</button>
          </div>
        </div>

        ${setup.tab === 'practice' ? `
          ${StudyRounds.links(C)}
          <div class="card seven-panel">
            <div><h2>每组 7 题</h2><p>交替练新考点和到期题，作答后立即看解析。</p></div>
            <div class="row"><button class="btn primary" id="daily-seven">${setup.part?'Part '+setup.part:'三科综合'} · 开始 7 题 ${C.IC.arrowR}</button></div>
          </div>
          <div class="card stack">
            <h2>自选练习</h2>
            <div class="grid g3">
              <label class="field">科目 (Part)
                <select id="f-part">
                  <option value="0" ${setup.part === 0 ? 'selected' : ''}>全部三科</option>
                  ${C.PARTS.map(p => `<option value="${p.part}" ${setup.part === p.part ? 'selected' : ''}>Part ${p.part} ${esc(p.titleZh)} (${p.questionIds.length}题)</option>`).join('')}
                </select>
              </label>
              <label class="field">模块 (Section)
                <select id="f-sec">
                  <option value="">全部模块</option>
                  ${secs.map(s => `<option value="${s.id}" ${setup.section === s.id ? 'selected' : ''}>${s.id} ${esc(s.titleZh)} (${s.weight}%)</option>`).join('')}
                </select>
              </label>
              <label class="field">知识点 (Topic)
                <select id="f-top">
                  <option value="">全部知识点</option>
                  ${tops.map(t => `<option value="${t.id}" ${setup.topic === t.id ? 'selected' : ''}>${t.id} ${esc(t.titleZh)}</option>`).join('')}
                </select>
              </label>
            </div>

            <div class="grid g3">
              <label class="field">题目状态
                <select id="f-status">
                  <option value="all" ${setup.status === 'all' ? 'selected' : ''}>全部基础题</option>
                  <option value="unseen" ${setup.status === 'unseen' ? 'selected' : ''}>仅未见过的基础题</option>
                  <option value="wrong" ${setup.status === 'wrong' ? 'selected' : ''}>错题及没把握的题</option>
                  <option value="bookmarked" ${setup.status === 'bookmarked' ? 'selected' : ''}>仅收藏题</option>
                </select>
              </label>
              <label class="field">难度筛选
                <select id="f-diff">
                  <option value="0" ${setup.diff === 0 ? 'selected' : ''}>全部难度</option>
                  <option value="1" ${setup.diff === 1 ? 'selected' : ''}>基础记忆 (Level 1)</option>
                  <option value="2" ${setup.diff === 2 ? 'selected' : ''}>实务应用 (Level 2)</option>
                  <option value="3" ${setup.diff === 3 ? 'selected' : ''}>综合分析 (Level 3)</option>
                </select>
              </label>
              <label class="field">本次题量
                <select id="f-count">
                  ${[5, 7, 10, 15, 25, 40, C.QUESTIONS.length].map(n => `<option value="${n}" ${setup.count === n ? 'selected' : ''}>${n === C.QUESTIONS.length ? '全部匹配题目' : `${n} 题`}</option>`).join('')}
                </select>
              </label>
            </div>

            <hr class="sep" />
            <div class="row between">
              <div>
                <div style="font-weight:600">匹配到 <span class="mono" style="color:var(--primary)">${pool.length}</span> 道题目</div>
                <div class="faint" style="font-size:13px">快捷键：<span class="kbd">A–D</span> / <span class="kbd">1–4</span> 选择，<span class="kbd">Enter</span> 下一题，<span class="kbd">S</span> 收藏，<span class="kbd">K</span> 计算器</div>
              </div>
              <button class="btn primary lg" id="start-prac" ${pool.length ? '' : 'disabled'}>开始专项刷题 ${C.IC.arrowR}</button>
            </div>
          </div>
        ` : `

          ${renderPaperPicker()}
        `}
      </div>
    `;
    document.getElementById('tab-prac').onclick = () => { setup.tab = 'practice'; if (C.replaceHash) C.replaceHash('#/practice'); renderSetup(el); };
    document.getElementById('tab-mock').onclick = () => { setup.tab = 'mock'; if (setup.part) setup.mockPart = setup.part; setup.mockVariant=preferredMode(setup.mockPart); if (C.replaceHash) C.replaceHash('#/practice'); renderSetup(el); };

    if (setup.tab === 'practice') {
      $('daily-seven').onclick=()=>startSeven(setup.part);
      document.getElementById('f-part').onchange = e => {
        setup.part = Number(e.target.value); setup.section = ''; setup.topic = ''; if (C.replaceHash) C.replaceHash('#/practice'); renderSetup(el);
      };
      document.getElementById('f-sec').onchange = e => {
        setup.section = e.target.value; setup.topic = ''; renderSetup(el);
      };
      document.getElementById('f-top').onchange = e => {
        setup.topic = e.target.value; renderSetup(el);
      };
      document.getElementById('f-status').onchange = e => { setup.status = e.target.value; renderSetup(el); };
      document.getElementById('f-diff').onchange = e => { setup.diff = Number(e.target.value); renderSetup(el); };
      document.getElementById('f-count').onchange = e => { setup.count = Number(e.target.value); renderSetup(el); };
      document.getElementById('start-prac').onclick = () => {
        const picked = C.shuffle(pool).slice(0, setup.count).map(q => q.id);
        const lbl = setup.topic
          ? `${setup.topic} ${C.TOPIC_MAP[setup.topic].titleZh}`
          : setup.section
            ? `${setup.section} ${C.SECTION_MAP[setup.section].titleZh}`
            : setup.part ? `Part ${setup.part} 专项刷题` : '全科随机刷题';
        startPractice(picked, lbl);
      };
    } else {

      bindPaperPicker(el);
    }
  }
  function scrollTopFast() {
    try { window.scrollTo({ top: 0, behavior: 'instant' }); } catch { window.scrollTo(0, 0); }
  }

  // ---------- Render Active Practice Session ----------
  function renderPracticeSession(el) {
    const s = activeSession;
    if (s.finished) {
      let okCount = 0;
      const wrongList = [];
      for (let i = 0; i < s.qids.length; i++) {
        const q = Exam.display(C.Q_MAP[s.qids[i]], s.orders[i]);
        if (!q) continue;
        const correct=s.answers[i]===q.answer;
        if (correct) okCount++;
        if (!correct || s.doubts[i]) wrongList.push({ q, chosen:s.answers[i], correct });
      }
      const pct = Math.round((okCount / Math.max(1, s.qids.length)) * 100);
      const secSpent = Math.round((s.spent||[]).reduce((n,t)=>n+(t||0),0));
      const confident=s.qids.length-wrongList.length;
      const part=s.subject??(new Set(s.qids.map(id=>C.Q_MAP[id].part)).size===1?C.Q_MAP[s.qids[0]].part:0);
      el.innerHTML = `
        <div class="quiz fade-in stack">
          <div class="card" style="text-align:center;padding:34px 24px">
            <span class="eyebrow">${esc(s.title)} · 练习完成</span>
            <div class="score-big" style="margin:12px 0;color:${pct >= 75 ? 'var(--ok)' : 'var(--amber)'}">${pct}%</div>
            <p class="muted">答对 <b>${okCount}</b> / ${s.qids.length} 题 · 有把握答对 <b>${confident}</b> 题${secSpent?' · 作答用时 '+C.fmtTime(secSpent):''}${wrongList.length ? ` · ${wrongList.length} 道错题或猜对题已安排复习` : ' · 全部答对！'}</p>
            <div class="row" style="justify-content:center;margin-top:20px">
              <button id="next-seven" class="btn primary">下一组 7 题 ${C.IC.arrowR}</button>
              ${wrongList.length ? `<button class="btn" id="transfer">同考点换题练</button>` : ''}
              ${wrongList.length ? `<button class="btn" id="redo-wrong">重做本组 ${wrongList.length} 道待巩固题</button>` : ''}
              <button class="btn" id="back-setup">返回题库设置</button>
              ${new Set(s.qids.map(id=>C.Q_MAP[id].part)).size===1?`<a class="btn" href="${Objectives.href(C.Q_MAP[s.qids[0]].part)}">检查考纲进度</a>`:''}
              <a class="btn ghost" href="#/home">回学习中心</a>
            </div>
          </div>

          ${wrongList.length ? `
            <div class="card">
              <h3>本组待巩固题</h3>
              <p class="muted">先看选错的原因。今天再答对表示已订正，隔天再试同一考点的新情境，才能检查是否记得。</p>
              <div style="margin-top:12px">
                ${wrongList.map(({ q, chosen, correct }) => `
                  <details class="wq" open>
                    <summary>
                      <span class="tag p${q.part}">${q.topicId}</span>
                      <span class="s"><b data-question-text>${C.inlineMd(C.state.settings.lang==='en'?q.stemEn:q.stemZh)}</b></span>
                      <span class="badge ${correct?'amber':'bad'}">${correct?'猜对':'选 '+C.LETTERS[chosen]} / 答 ${C.LETTERS[q.answer]}</span>
                    </summary>
                    <div class="body">
                      <div class="o right" data-question-text>${C.LETTERS[q.answer]}. ${C.inlineMd(q.options[q.answer].zh)}<span class="en">${C.inlineMd(q.options[q.answer].en)}</span></div>
                      <p style="margin:8px 0 0">${C.inlineMd(q.explanationZh)}</p>
                      ${correct?'':`<p><b>${C.LETTERS[chosen]}.</b> ${C.inlineMd(q.whyWrongZh[chosen])}</p>`}
                      ${Objectives.feedback(C,q)}
                      <a href="#/learn/${q.topicId}" class="btn sm">回看精讲</a>
                    </div>
                  </details>
                `).join('')}
              </div>
            </div>
          ` : ''}
        </div>
      `;
      $('next-seven').onclick=()=>startSeven(part,false,s.qids);
      if (wrongList.length) {
        $('transfer').onclick = () => {
          const pool=Objectives.remedy(C,wrongList.map(w=>w.q),Math.min(10,wrongList.length*3),s.qids);
          if (!pool.length) return C.toast('本组已包含这些考点的全部基础题，请隔日重练');
          startPractice(pool, '同考点换题练习');
        };
        document.getElementById('redo-wrong').onclick = () => startPractice(wrongList.map(w => w.q.id), `${s.title} · 错题重做`);
      }
      document.getElementById('back-setup').onclick = () => { activeSession = null; C.go('#/practice'); };
      return;
    }

    if(!stillHere(s))return;
    const original = C.Q_MAP[s.qids[s.idx]];
    const order = s.orders[s.idx] ||= Exam.shuffled(original, C.shuffle);
    const q = original && Exam.display(original, order);
    if (!q) { activeSession = null; renderSetup(el); return; }
    if (s.fresh[s.idx] === undefined) {
      s.fresh[s.idx] = !C.state.exposed[q.id] && !C.state.qStats[q.id]?.attempts;
      if (!C.state.exposed[q.id]) {
        C.state.exposed[q.id] = Date.now();
        C.saveState();
      }
    }
    const chosen = s.answers[s.idx];
    const answered = chosen !== undefined;
    if(!answered&&!s.since&&!document.hidden)s.since=Date.now();
    StudyRounds.persist(C,s);
    const lang = C.state.settings.lang;
    const isBm = !!C.state.bookmarks[q.id];
    const diffNames = { 1: '基础', 2: '应用', 3: '分析' };
    const pct = Math.round(((s.idx + (answered ? 1 : 0)) / s.qids.length) * 100);

    el.innerHTML = `
      <div class="quiz fade-in">
        <div class="quiz-top">
          <button class="btn sm ghost" id="q-save">${C.IC.arrowL} 稍后继续</button>
          <button class="btn sm ghost" id="q-exit" title="结束本组，保留所有作答记录">结束</button>
          <span class="faint" style="font-size:13px">${esc(s.title)}</span>
          <div class="bar"><i style="width:${pct}%"></i></div>
          <span class="mono" style="font-size:13px">${s.idx + 1} / ${s.qids.length}</span>
        </div>

        <div class="card qcard">
          <div class="qmeta">
            <span class="tag p${q.part}">Part ${q.part} · ${q.topicId}</span>
            <span class="badge diff-${q.difficulty}">${diffNames[q.difficulty] || '应用'}</span>
            <span class="mono">${q.id}</span>
            <span style="margin-left:auto" class="row">
              <a class="btn sm ghost" href="#/learn/${q.topicId}" title="查看对应知识点">查看精讲</a>
              <button class="icon-btn ${isBm ? 'on' : ''}" id="q-bm" title="收藏题目 (S)" aria-label="收藏题目 (S)" aria-pressed="${!!isBm}">${C.IC.star}</button>
            </span>
          </div>

          ${lang !== 'en' ? `<div class="qstem" data-question-text>${C.inlineMd(q.stemZh)}</div>` : ''}
          ${lang !== 'zh' ? `<div class="${lang === 'en' ? 'qstem' : 'qstem-alt'}">${C.inlineMd(q.stemEn)}</div>` : ''}

          ${PracticeCalculator.markup()}
          ${!answered ? `<button class="chip ${s.doubts[s.idx] ? 'on' : ''}" id="q-doubt" aria-pressed="${!!s.doubts[s.idx]}">${s.doubts[s.idx] ? '已标为没把握' : '没把握？先标记再作答'}</button>` : ''}
          <div class="opts">
            ${q.options.map((opt, idx) => {
              let cls = 'opt';
              if (answered) {
                cls += ' locked';
                if (idx === q.answer) cls += ' right';
                else if (idx === chosen) cls += ' wrong';
                else cls += ' dim';
              }
              return `
                <button class="${cls}" data-opt="${idx}" ${answered ? 'disabled' : ''}>
                  <span class="L">${C.LETTERS[idx]}</span>
                  <span class="ot">
                    ${lang !== 'en' ? `<span data-question-text>${C.inlineMd(opt.zh)}</span>` : ''}
                    ${lang !== 'zh' ? `<span class="${lang === 'en' ? '' : 'en'}">${C.inlineMd(opt.en)}</span>` : ''}
                  </span>
                </button>
              `;
            }).join('')}
          </div>

          ${answered ? Objectives.explain(C,q,chosen,{doubt:s.doubts[s.idx]}) : ''}
          ${answered ? Objectives.feedback(C,q) : ''}
          ${answered ? `<div class="row practice-remedy">
            <a class="btn sm" href="#/learn/${q.topicId}">回看 ${q.topicId} 精讲</a>
            ${reasonPicker(q, chosen !== q.answer || s.doubts[s.idx])}
          </div>` : ''}
          <div class="quiz-foot">
            <button class="btn sm" id="q-prev" ${s.idx === 0 ? 'disabled' : ''}>${C.IC.arrowL} 上一题</button>
            <span class="faint" style="font-size:12.5px">键盘 <span class="kbd">A–D</span> 答题 · <span class="kbd">Enter</span> 下一题</span>
            <button class="btn primary" id="q-next" ${answered ? '' : 'disabled'}>
              ${s.idx === s.qids.length - 1 ? '查看练习总结' : '下一题'} ${C.IC.arrowR}
            </button>
          </div>
        </div>
      </div>
    `;

    PracticeCalculator.bind(el,s);
    bindReasons(el);
    $('q-save').onclick=()=>{
      if(!stillHere(s))return;
      s.paused=true;
      shelvePractice();
      if(!s.stored){s.paused=false;return;}
      activeSession=null;
      C.go('#/home');
    };
    $('q-exit').onclick = () => {
      if(!stillHere(s))return;
      StudyRounds.remove(s);activeSession=null;C.go('#/practice');
    };
    document.getElementById('q-bm').onclick = () => {
      toggleBookmark(q.id);
      renderPracticeSession(el);
    };
    if ($('q-doubt')) $('q-doubt').onclick = () => { s.doubts[s.idx] = !s.doubts[s.idx]; renderPracticeSession(el); };
    el.querySelectorAll('[data-opt]').forEach(b => b.onclick = () => {
      if (s.answers[s.idx] !== undefined||!stillHere(s)) return;
      trackQuestion(s);
      const idx = Number(b.dataset.opt);
      s.answers[s.idx] = idx;
      C.recordAnswer(q.id, order[idx], {uncertain: !!s.doubts[s.idx], fresh:s.fresh[s.idx], session:s.id, spent:s.spent[s.idx]});
      window.CIA.updateNavBadges();
      renderPracticeSession(el);
      const feedback=el.querySelector('.explain');
      if(feedback&&feedback.getBoundingClientRect().bottom>innerHeight-90){
        window.scrollBy({top:Math.max(0,feedback.getBoundingClientRect().top-Math.min(180,innerHeight*.24)),behavior:'instant'});
      }
    });
    document.getElementById('q-prev').onclick = () => { if (s.idx > 0&&stillHere(s)) { trackQuestion(s);s.idx--; renderPracticeSession(el); scrollTopFast(); } };
    document.getElementById('q-next').onclick = () => {
      if(!stillHere(s)||s.answers[s.idx]===undefined)return;
      if (s.idx < s.qids.length - 1) { s.idx++; renderPracticeSession(el); scrollTopFast(); }
      else if(s.qids.some((_,i)=>s.answers[i]===undefined)){
        s.idx=s.qids.findIndex((_,i)=>s.answers[i]===undefined);renderPracticeSession(el);scrollTopFast();
      }
      else { StudyRounds.remove(s);s.finished = true; s.finishedAt = Date.now(); renderPracticeSession(el); scrollTopFast(); }
    };
  }


  function toggleBookmark(id) {
    if (C.state.bookmarks[id]) {
      delete C.state.bookmarks[id];
      C.markRemoved('bookmarks',id);
      C.toast('已取消收藏');
    } else {
      C.state.bookmarks[id]=Date.now();
      C.toast('已收藏本题');
    }
    C.saveState();
    return !!C.state.bookmarks[id];
  }
  const reasons = StudyCoach.reasons.map(([label])=>label);
  function reasonPicker(q, visible) {
    if (!visible) return '';
    return `<label class="reason">错因
      <select data-reason="${q.id}"><option value="">选填</option>${reasons.map((v,i) =>
        `<option value="${i}" ${C.state.qStats[q.id]?.reason === i ? 'selected' : ''}>${v}</option>`).join('')}
      </select></label>`;
  }
  function bindReasons(el) {
    el.querySelectorAll('[data-reason]').forEach(select => select.onchange = () => {
      const record = C.state.qStats[select.dataset.reason];
      if (!record) return;
      record.reason = select.value === '' ? null : +select.value;
      record.reasonAt = Date.now();
      C.saveState();
    });
  }
  function preferredMode(part) {
    return ['T',...Exam.forms].find(mode => !C.state.mockHistory.some(m => m.part === part && m.mode === mode && m.detail)) || 'quick';
  }

  function renderPaperPicker() {
    const part = setup.mockPart;
    const p = C.PART_MAP[part];
    const mode = setup.mockVariant;
    const paper = Exam.paper(C, part, mode);
    const info = {
      T:'每个考点抽查一次，找出需要先读的精讲。',
      sprint:'每组 25 题。试用单一语言，检查答题速度和准确性。',
      quick:'按权重从基础题组卷，练习时间分配。',
      A:'独立新题。建议完成基础训练后再考。',
      B:'题目与 A 卷分开，建议复盘补弱后再考。',
      C:'第三套独立卷，留给考前最后一次完整自测。'
    };
    return `<section class="card">
        <div class="row between">
          <div class="seg">${C.PARTS.map(x => `<button class="${part === x.part ? 'on' : ''}" data-mpart="${x.part}">Part ${x.part}</button>`).join('')}</div>
          <b>${esc(p.titleZh)}</b>
        </div>
        <div class="paper-options">${['T','sprint','quick',...Exam.forms].map(k => {
          const x = k === mode ? paper : Exam.paper(C,part,k);
          return `<button type="button" data-mode="${k}" aria-pressed="${mode === k}">
            <span class="row between"><b>${Exam.modeName[k]}</b><span>${x.size} 题 · ${Math.floor(x.totalSec / 60)} 分${x.totalSec%60 ? (x.totalSec%60)+" 秒" : ""}</span></span>
            <small>${info[k]}</small>
            <span class="fresh">${Exam.isPractice(k)?'基础题 · ':''}未见 ${x.fresh.length} / ${x.size} 题</span>
          </button>`;
        }).join('')}</div>
        <div class="allocation">
          ${p.sections.map(sec => {
            const n = mode === 'T' ? sec.topicIds.length : Exam.quotas(p,paper.size).find(x=>x.id===sec.id).n;
            return `<span><b>${sec.id} · ${n} 题</b> ${esc(sec.titleZh)} <small>考纲 ${sec.weight}%</small></span>`;
          }).join('')}
        </div>
        <p class="muted">平均每题 72 秒，可回看、改答、标记和使用练习计算器。计时不中断，刷新后本机续答，到时自动交卷。答错不倒扣，建议答完所有题。未答计错，猜对也会安排复习。</p>
        ${mode==='sprint'?StudyCoach.trialPanel(C,part):''}
        ${mode==='sprint' && paper.fresh.length<25?'<p class="warning">按考纲比例已凑不齐 25 道新题。这次仍可练习，但不计入语言比较。</p>':''}
        ${paper.full && paper.fresh.length < paper.size ? '<p class="warning">这套卷已有看过的题，本次不计入首次全卷目标。</p>' : ''}
        <div class="row between">
          <button class="btn" id="choose-lang">题面 · ${({zh:'中文',bilingual:'中英对照',en:'English'})[C.state.settings.lang]}</button>
          <button class="btn primary lg" id="start-mock">${C.IC.clock} 开始 Part ${part} ${Exam.modeName[mode]}</button>
        </div>
        ${StudyCoach.method()}
      </section>
      <section class="card"><h3>最近自测</h3>${StudyCoach.history(C,6,part)}</section>`;
  }
  function bindPaperPicker(el) {
    el.querySelectorAll('[data-mpart]').forEach(b => b.onclick = () => {
      setup.mockPart = Number(b.dataset.mpart);
      setup.mockVariant = preferredMode(setup.mockPart);
      renderSetup(el);
    });
    el.querySelectorAll('[data-mode]').forEach(b => b.onclick = () => {
      setup.mockVariant = b.dataset.mode;
      renderSetup(el);
    });
    $('choose-lang').onclick = C.cycleLang;
    $('start-mock').onclick = () => startMock(setup.mockPart,setup.mockVariant);
  }

  // The running paper is local only. Never copy a countdown to another device.
  function ownsDraft(s) {
    if (s.warned) return true;
    try {
      const current=JSON.parse(localStorage.getItem(draftKey));
      return current?.id===s.id && current.owner===tab;
    } catch { return true; }
  }
  // Only the window that most recently resumed this exam can submit it.
  function releaseIfMoved() {
    if (!hasActiveExam() || ownsDraft(activeSession)) return false;
    clearExamTimer();
    activeSession=null;
    C.closeModal();
    C.replaceHash('#/practice');
    C.rerender();
    C.toast('本场已在其他页面处理，请在最新页面继续');
    return true;
  }
  window.addEventListener('storage',e=>{if(e.key===draftKey) releaseIfMoved();});
  function saveDraft(s) {
    if (s.finished) return;
    try { localStorage.setItem(draftKey, JSON.stringify(s)); }
    catch {
      if (!s.warned) C.toast('本机无法暂存，请保持页面打开');
      s.warned = true;
    }
  }
  function removeDraft() {
    try { localStorage.removeItem(draftKey); } catch {}
  }
  function validDetail(d,part,mode) {
    const p=C.PART_MAP[part];
    if (!p || !Object.hasOwn(Exam.modeName,mode) || !Array.isArray(d?.qids) ||
        !Array.isArray(d.fresh) || !Array.isArray(d.orders) ||
        ![d.answers,d.flags,d.doubts,d.spent].every(x=>x && typeof x==='object')) return false;
    const size=mode==='archive' && [p.questions,p.questions/5].includes(d.qids.length)?d.qids.length:Exam.paperSize(p,mode);
    const ids=new Set(d.qids);
    if (d.qids.length!==size || ids.size!==size || !d.fresh.every(id=>ids.has(id)) ||
        new Set(d.fresh).size!==d.fresh.length) return false;
    return d.qids.every((id,i) => typeof id === 'string' && C.Q_MAP[id]?.part===part &&
      ((Exam.isPractice(mode)||mode==='archive') ? !C.Q_MAP[id].form : C.Q_MAP[id].form===mode) &&
      Exam.isOrder(d.orders[i]) && (d.spent[i] == null || (Number.isFinite(d.spent[i]) && d.spent[i]>=0)) &&
      (d.answers[i] == null || [0,1,2,3].includes(d.answers[i])));
  }
  function restoreExam() {
    try {
      const s = JSON.parse(localStorage.getItem(draftKey));
      if (!s) return false;
      if (s.kind !== 'mock' || s.finished || !Object.hasOwn(Exam.modeName, s.mode) ||
          !validDetail(s,s.part,s.mode) || !Number.isInteger(s.idx) || !s.qids[s.idx] ||
          !Number.isFinite(s.checkpoint) || typeof s.id!=='string' ||
          !Number.isFinite(s.startedAt) || !Number.isFinite(s.leftSec) || s.totalSec !== s.qids.length * 72 ||
          !Array.isArray(s.fresh) || s.startedAt <= C.state.meta.resetAt || C.state.mockHistory.some(r => r.id === s.id)) {
        removeDraft(); return false;
      }
      if (!Array.isArray(s.picks)) delete s.picks;
      s.owner=tab;
      delete s.warned;
      activeSession = s;
      saveDraft(s);
      setup.tab = 'mock'; setup.mockPart = s.part; setup.mockVariant = s.mode==='archive'?preferredMode(s.part):s.mode;
      runTimer();
      return true;
    } catch { removeDraft(); return false; }
  }
  function track(s,now = Date.now()) {
    const end = Math.min(s.startedAt + s.totalSec * 1000, now);
    const add = Math.max(0,end - s.checkpoint);
    s.spent[s.idx] = (s.spent[s.idx] || 0) + add / 1000;
    s.checkpoint = Math.max(s.checkpoint, end);
  }
  function checkClock() {
    if (!hasActiveExam() || releaseIfMoved()) return false;
    const s = activeSession;
    s.leftSec = Exam.remaining(s,Date.now());
    if (s.leftSec <= 0) {
      C.closeModal(); finishMock();
      C.toast('时间到，已自动交卷');
      return false;
    }
    if ($('exam-timer')) {
      $('exam-timer').textContent = C.fmtTime(s.leftSec);
      $('exam-timer').classList.toggle('low', s.leftSec <= 300);
      const left = s.qids.length - Object.keys(s.answers).length;
      $('pace').textContent = left ? `余 ${left} 题 · 每题可用 ${Math.floor(s.leftSec / left)} 秒` : '已全部作答 · 可复核';
    }
    return true;
  }
  function runTimer() {
    clearExamTimer();
    examInterval = setInterval(checkClock, 1000);
  }
  document.addEventListener('visibilitychange',checkClock);
  window.addEventListener('pageshow',checkClock);
  window.addEventListener('pagehide',() => {
    if (hasActiveExam() && ownsDraft(activeSession)) { track(activeSession); saveDraft(activeSession); }
  });

  function startMock(part,mode) {
    if (hasActiveExam()) return;
    if (restoreExam()) { C.rerender(); return; }
    const {qids, fresh, totalSec} = Exam.paper(C,part,mode);
    const now = Date.now();
    activeSession = {
      id: 'M'+now, kind:'mock', owner:tab, part, mode, qids, fresh, totalSec, leftSec:totalSec,
      idx:0, answers:{}, flags:{}, doubts:{}, spent:{}, orders:qids.map(id => Exam.shuffled(C.Q_MAP[id], C.shuffle)),
      startedAt:now, checkpoint:now, finished:false, language:C.state.settings.lang, picks:[],
    };
    saveDraft(activeSession);
    runTimer();
    C.rerender();
  }

  function finishMock() {
    if (!hasActiveExam() || releaseIfMoved()) return;
    const s = activeSession;
    clearExamTimer();
    track(s);
    s.leftSec = Exam.remaining(s, Date.now());
    s.finished = true;
    const {qids,answers,flags,doubts,orders,spent,fresh} = s;
    const r = {
      id:s.id, date:C.todayStr(), ...Exam.summarize(s,C.Q_MAP), language:s.language,
      detail:{qids, answers, flags, doubts, orders, spent:qids.map((_,i) => Math.round(spent[i] || 0)), fresh, picks:s.picks},
    };
    s.result = r;
    s.reviewFilter = 'needs';
    if (!C.state.mockHistory.some(m => m.id === s.id)) {
      const answeredAt=Date.now(), unseen=new Set(fresh);
      qids.forEach((id,i) => {
        C.state.exposed[id] ||= answeredAt;
        C.recordAnswer(id, answers[i] ?? -1, {skipSave:true, uncertain:!!doubts[i], fresh:unseen.has(id), answeredAt, session:s.id,timed:true,spent:spent[i]});
      });
      C.state.mockHistory=Exam.history([r,...C.state.mockHistory]);
      C.saveState();
    }
    removeDraft();
    C.replaceHash('#/practice');
    C.rerender();
  }

  function renderMockSession(el) {
    const s = activeSession;
    if (s.finished) return renderMockReport(el,s);
    if (!checkClock()) return;
    const i=s.idx, id=s.qids[i], order=s.orders[i], q=Exam.display(C.Q_MAP[id],order);
    if (!C.state.exposed[id]) {
      C.state.exposed[id] = Date.now();
      C.saveState();
    }
    const lang = C.state.settings.lang;
    if (s.language && s.language!==lang) s.language='mixed';
    saveDraft(s);
    const count = Object.keys(s.answers).length;
    el.innerHTML = `<div class="quiz">
      <div class="exam-bar">
        <div><span class="timer" id="exam-timer">${C.fmtTime(s.leftSec)}</span><small id="pace"></small></div>
        <div class="row">
          <button class="btn sm" id="m-grid">${C.IC.grid} 答题卡 ${count}/${s.qids.length}</button>
          <button class="btn sm primary" id="m-submit">交卷</button>
        </div>
      </div>
      <div class="bar thin"><i style="width:${100*count/s.qids.length}%"></i></div>
      <div class="card qcard" style="margin-top:14px">
        <div class="row between exam-tools">
          <b class="mono">${i+1} / ${s.qids.length}</b>
          <div class="row">
            <button class="chip ${s.doubts[i]?'on':''}" aria-pressed="${!!s.doubts[i]}" id="m-doubt">没把握</button>
            <button class="chip ${s.flags[i]?'on':''}" aria-pressed="${!!s.flags[i]}" id="m-flag">${s.flags[i]?'已标记':'标记复核'}</button>
          </div>
        </div>
        ${lang !== 'en' ? `<div class="qstem" data-question-text>${C.inlineMd(q.stemZh)}</div>` : ''}
        ${lang !== 'zh' ? `<div class="${lang === 'en' ? 'qstem' : 'qstem-alt'}">${C.inlineMd(q.stemEn)}</div>` : ''}
        ${PracticeCalculator.markup()}
        <div class="opts">${q.options.map((opt,idx) => `
          <button class="opt ${s.answers[i] === order[idx] ? 'sel' : ''}" data-mopt="${idx}" aria-pressed="${s.answers[i] === order[idx]}">
            <span class="L">${C.LETTERS[idx]}</span>
            <span class="ot">${lang !== 'en' ? `<span data-question-text>${C.inlineMd(opt.zh)}</span>` : ''}
            ${lang !== 'zh' ? `<span class="${lang === 'en' ? '' : 'en'}">${C.inlineMd(opt.en)}</span>` : ''}</span>
          </button>`).join('')}
        </div>
        <div class="quiz-foot">
          <button class="btn" id="m-prev" ${!i?'disabled':''}>上一题</button>
          <button class="btn ghost sm" id="m-lang">中 / EN</button>
          <button class="btn primary" id="m-next">${i === s.qids.length-1 ? '检查答题卡' : '下一题'} ${C.IC.arrowR}</button>
        </div>
      </div>
      <div class="row between exam-caption"><span>Part ${s.part} · ${Exam.modeName[s.mode]} · ${s.warned?'未能暂存':'已在本机暂存'}</span>
        <button class="btn ghost sm" id="m-quit">放弃本场</button></div>
    </div>`;
    if (!checkClock()) return;
    PracticeCalculator.bind(el,s);
    el.querySelectorAll('[data-mopt]').forEach(b => b.onclick = () => {
      if (!checkClock()) return;
      if (s.answers[i]===undefined && Array.isArray(s.picks)) s.picks.push([i,s.totalSec-s.leftSec]);
      s.answers[i] = order[Number(b.dataset.mopt)];
      renderMockSession(el);
    });
    for (const [name,map] of [['flag',s.flags],['doubt',s.doubts]]) {
      $('m-'+name).onclick = () => {
        if (!checkClock()) return;
        if (map[i]) delete map[i]; else map[i]=true;
        renderMockSession(el);
      };
    }
    $('m-prev').onclick = () => goTo(el,s,i-1);
    $('m-next').onclick = () => i+1 < s.qids.length ? goTo(el,s,i+1) : openNavigator(el,s);
    $('m-grid').onclick = () => openNavigator(el,s);
    $('m-submit').onclick = () => confirmSubmitMock(s);
    $('m-lang').onclick = C.cycleLang;
    $('m-quit').onclick = () => {
      C.openModal(`<h3>放弃本次计时？</h3><p>不保存本场成绩。看过的题会标记为已见，下次不再计作新题。</p>
        <div class="row"><button class="btn" id="mq-no">继续答题</button><button class="btn danger" id="mq-yes">确认放弃</button></div>`);
      $('mq-no').onclick = C.closeModal;
      $('mq-yes').onclick = () => {
        C.closeModal();
        if (!checkClock()) return;
        clearExamTimer(); removeDraft(); activeSession=null; C.saveState(); C.go('#/practice');
      };
    };
  }
  function goTo(el,s,idx) {
    C.closeModal();
    if (!checkClock() || !s.qids[idx]) return;
    track(s); s.idx=idx;
    renderMockSession(el); jumpTop();
  }
  function openNavigator(el, s) {
    const unanswered = s.qids.length - Object.keys(s.answers).length;
    const flagged = Object.keys(s.flags).length;
    C.openModal(`
      <div class="row between">
        <div>
          <h3>答题卡导航</h3>
          <div class="faint" style="font-size:13px">已答 ${Object.keys(s.answers).length} · 未答 ${unanswered} · 橙点为标记复核 (${flagged})</div>
        </div>
        <button class="btn sm" id="nav-close">关闭</button>
      </div>
      <div class="modal-scroll">
        <div class="navgrid">
          ${s.qids.map((_, i) => `
            <button data-jump="${i}" class="${s.answers[i] !== undefined ? 'ans' : ''} ${i === s.idx ? 'cur' : ''} ${s.flags[i] ? 'flag' : ''}">${i + 1}</button>
          `).join('')}
        </div>
      </div>
      <div class="row" style="margin-top:16px">
        ${unanswered ? '<button class="btn sm" id="next-empty">下一道未答</button>' : ''}
        ${flagged ? '<button class="btn sm" id="next-flag">下一道标记</button>' : ''}
        <button class="btn primary" id="nav-sub">交卷</button>
      </div>
    `, { wide: true });
    const next = fn => { for(let n=1;n<=s.qids.length;n++){ const i=(s.idx+n)%s.qids.length; if(fn(i)) return goTo(el,s,i); } };
    if ($("next-empty")) $("next-empty").onclick=()=>next(i=>s.answers[i]===undefined);
    if ($("next-flag")) $("next-flag").onclick=()=>next(i=>s.flags[i]);
    document.getElementById('nav-close').onclick = C.closeModal;
    document.getElementById('nav-sub').onclick = () => { C.closeModal(); confirmSubmitMock(s); };
    document.querySelectorAll('[data-jump]').forEach(b => b.onclick = () => {
      goTo(el, s, Number(b.dataset.jump));
    });
  }

  function confirmSubmitMock(s) {
    const un = s.qids.length - Object.keys(s.answers).length;
    C.openModal(`
      <h3>确认提交模拟考？</h3>
      <p class="muted">${un > 0 ? `你还有 <b>${un}</b> 道题未作答（未作答将计为错误）。` : '所有题目均已作答！'}交卷后可以查看模块表现和逐题解析。</p>
      <div class="row">
        <button class="btn" id="sub-no">再检查一下</button>
        <button class="btn primary" id="sub-yes">确认交卷</button>
      </div>
    `);
    document.getElementById('sub-no').onclick = C.closeModal;
    document.getElementById('sub-yes').onclick = () => { C.closeModal(); finishMock(); };
  }


  function pacing(r) {
    const rows=Exam.paceRows(r);
    if(!rows.length) return '';
    const last=rows.at(-1);
    const behind=rows.find(row=>row.delta>=72);
    const advice=behind ? `到首次答完 ${behind.n} 题时，比平均节奏慢了 ${C.fmtTime(behind.delta)}。卡住时先标记，做完有把握的题再回看。`:
      r.unanswered ? '交卷时仍有空题。可从答题卡跳到下一道未答题，答错不会倒扣。' :
      '各检查点均在平均进度附近或之前。可以把余下时间留给标记题和没把握的题。';
    return `<section class="card pace-card">
        <div class="row between"><h2>答题节奏</h2><span class="badge pri">${Exam.languageLabel(r.language)}</span></div>
        <p class="muted">${advice}</p>
        <table class="pace-table"><thead><tr><th>已答</th><th>本段用时</th><th>累计用时</th><th>与平均进度比较</th></tr></thead>
          <tbody>${rows.map(({n,split,elapsed,delta})=>`<tr>
              <th scope="row">${n} 题</th><td>${C.fmtTime(split)}</td><td>${C.fmtTime(elapsed)}</td>
              <td class="${delta>0?'pace-late':''}">${delta===0?'持平':(delta>0?'慢 ':'快 ')+C.fmtTime(Math.abs(delta))}</td>
            </tr>`).join('')}</tbody>
        </table>
        <p class="faint">按首次选答案的顺序，每题预算 72 秒，改答不会重复计数。${r.unanswered ? '最后一次新作答后' : '全部题目首次作答后'}至交卷用时 ${C.fmtTime(r.secSpent-last.elapsed)}，包括离开页面的时间。</p>
        <div class="row"><a class="btn sm" href="#/practice?mode=mock&part=${r.part}&paper=sprint">练习 25 题 · 30 分钟</a>
        <button id="pace-slow" class="btn sm" type="button">看超时题</button></div>
      </section>`;
  }

  function goalSummary(r,g) {
    if(!g)return '';
    const missing=Object.entries(g.bySection).filter(([,v])=>v.gap)
      .map(([id,v])=>id+' 至少补 '+v.gap+' 题');
    return `<div class="goal-summary">
      <b>有把握答对 ${g.confident} 题 · 全卷目标 ${g.overall} 题</b>
      <div>${g.gap?`兼顾全卷 80% 和各模块 70%，至少还要多答对 <b>${g.gap} 题</b>。`:'全卷及各模块的正确率都达到练习目标。'}
        ${missing.length?missing.join('，')+'。':''}${r.unanswered?`另需答完全部题目，本次漏答 ${r.unanswered} 题。`:''}</div>
      ${r.freshTotal!==r.total?'<small>含已见题，本场只供复习，不计入首次达标套数。</small>':''}
    </div>`;
  }
  function renderMockReport(el,s) {
    const r = s.result;
    const p = C.PART_MAP[r.part];
    const full = Exam.forms.includes(r.mode);
    const items = s.qids.map((id,i) => {
      const q = Exam.display(C.Q_MAP[id],s.orders[i]);
      const chosen = s.orders[i].indexOf(s.answers[i]);
      const correct = chosen === q.answer;
      return {q,i,chosen,correct,doubt:!!s.doubts[i],flag:!!s.flags[i],sec:Math.round(s.spent[i] || 0)};
    });
    const filters = {
      needs:['待巩固', x => !x.correct || x.doubt], wrong:['错题',x => !x.correct && x.chosen>=0],
      skipped:['未答',x => x.chosen < 0], unsure:['猜对', x => x.doubt && x.correct],
      flagged:['标记',x => x.flag], slow:['超过 72 秒',x => x.sec>72], all:['全部',() => true],
    };
    const weak = items.filter(filters.needs[1]);
    const targets = [...new Set(weak.map(x => x.q.topicId))];
    const goal=Exam.targets(p,r);
    const ready=goal?.met;
    if (!weak.length && s.reviewFilter === 'needs') s.reviewFilter='all';
    const region=items.filter(x=>!s.reviewSection || x.q.sectionId===s.reviewSection);
    const visible = region.filter(filters[s.reviewFilter][1]);
    const lost = sec => weak.filter(it => it.q.sectionId === sec.id).length;
    const gap = sec => goal?.bySection[sec.id].gap || 0;
    const order = p.sections.slice().sort((a,b) => gap(b)-gap(a) || lost(b)-lost(a));
    const fresh = Number(r.freshTotal);
    const next = Exam.forms.find(k=>!C.state.mockHistory.some(m=>m.part===p.part && m.mode===k && m.detail)) || 'quick';
    const heading = !full ? '本场只作诊断和练习' : fresh !== r.total ? '含已见题 · 仅作重练参考' :
      ready ? '达到本卷自测目标' : '尚未达到本卷自测目标';
    el.innerHTML = `<div class="stack report">
      <section class="card">
        <div class="row between"><div class="eyebrow">PART ${p.part} · ${Exam.modeName[r.mode]}${r.mode==='archive'&&r.archiveForm?' '+esc(r.archiveForm):''} · ${esc(r.date)}</div>
          <button class="btn sm" id="mr-back">返回题库</button>
        </div>
        <div class="result-main">
          <div class="score-big">${pct(r.correct,r.total)}</div>
          <div><b>${heading}</b><p>答对 ${r.correct} / ${r.total} · 未答 ${+r.unanswered} · 用时 ${C.fmtTime(r.secSpent)}</p></div>
        </div>
        <div class="signals">
          <div>新题答对<b>${+r.freshRight} / ${fresh}</b></div>
          <div>猜对<b>${+r.doubts} 题</b></div>
          <div>扣除猜对后<b>${pct(r.correct-r.doubts,r.total)}</b></div>
          <div>超过 72 秒<b>${items.filter(filters.slow[1]).length} 题</b></div>
        </div>
        ${goalSummary(r,goal)}
        <p class="muted">${weak.length ? `${targets.length} 个考点需要巩固。建议先看解析、记录错因，再用不同的题目验证。` : '本场没有错题或猜对题。可换一套卷，检查能否迁移到新情境。'} 正确率不换算成官方分数。</p>
        <div class="row">
          ${weak.length ? `<button class="btn primary" id="mr-drill">同考点换题练</button><button class="btn" id="mr-redo">重做待巩固题</button>` : ''}
          <a class="btn" href="#/practice?mode=mock&part=${p.part}&paper=${next}">选择下一场</a>
        </div>
        ${StudyCoach.method()}
      </section>
      <section class="card">
        <h2>模块表现</h2>
        ${order.map(sec => {
          const a = r.bySection[sec.id];
          const topics = [...new Set(weak.filter(x=>x.q.sectionId === sec.id).map(x => x.q.topicId))];
          return `<div class="breakdown">
            <div class="row between"><b>${sec.id} ${esc(sec.titleZh)} · ${sec.weight}%</b><b>${+a.correct} / ${+a.total} · ${pct(a.correct,a.total)}</b></div>
            <div class="bar thin"><i style="width:${pct(a.correct,a.total)}"></i></div>
            <div class="row"><small>扣除猜对后 ${pct(a.correct-a.uncertain,a.total)} · 猜对 ${+a.uncertain} · 用时 ${C.fmtTime(a.sec)}</small>
              ${gap(sec)?`<span class="badge amber">距 70% 还差 ${gap(sec)} 题</span>`:''}
            </div>
            <div class="row section-actions">
              <button data-rsection="${sec.id}" class="btn sm">${topics.length?`复盘 ${lost(sec)} 题`:'复盘本模块'}</button>
              ${topics.length?`<button data-rdrill="${sec.id}" class="btn sm">本模块换题练</button>`:''}
              ${topics.map(t=>`<a href="#/learn/${t}" class="btn sm" title="${esc(C.TOPIC_MAP[t].titleZh)}">${t} 精讲</a>`).join('')}
            </div></div>`;
        }).join('')}
      </section>
      ${pacing(r)}
      ${r.mode==='sprint'?`<section class="card">${StudyCoach.trialPanel(C,p.part)}</section>`:''}
      <section class="card">
        <div class="row between" id="report-filters">
          <h2>逐题复盘${s.reviewSection?' · '+s.reviewSection:''}</h2>
          ${s.reviewSection?'<button class="btn sm" data-rsection="">查看全部模块</button>':''}
        </div>
        <div class="row filters">${Object.entries(filters).map(([id,[name,test]]) =>
          `<button class="chip ${s.reviewFilter === id ? 'on':''}" aria-pressed="${s.reviewFilter===id}" data-rf="${id}">${name} ${region.filter(test).length}</button>`).join('')}</div>
        ${visible.map(({q,chosen,i,correct,sec,doubt,flag},pos) => `
          <details class="wq" data-report-q="${q.id}" ${(s.returnTo ? s.returnTo===q.id : !pos)?'open':''}>
            <summary><span class="s"><small>#${i+1} · ${q.topicId} · ${sec} 秒 ${flag?' · 标记':''}</small>
              <b data-question-text>${C.inlineMd(C.state.settings.lang === 'en'?q.stemEn:q.stemZh)}</b></span>
              <span class="badge ${!correct?'bad':doubt?'amber':'ok'}">${chosen<0?'未答':correct?(doubt?'猜对':'答对'):`选 ${C.LETTERS[chosen]}`} · 答案 ${C.LETTERS[q.answer]}</span>
            </summary>
            <div class="body">
              <p class="muted" data-question-text>${C.inlineMd(C.state.settings.lang === 'en'?q.stemZh:q.stemEn)}</p>
              ${q.options.map((o,j)=>`<div class="o ${j===q.answer?'right':j===chosen?'picked':''}">
                <b data-question-text>${C.LETTERS[j]}. ${C.inlineMd(o.zh)} ${j===chosen?'（你的选择）':''}</b>
                <span class="en">${C.inlineMd(o.en)}</span>
                <div class="why">${C.inlineMd(q.whyWrongZh[j])}</div>
              </div>`).join('')}
              ${Objectives.feedback(C,q)}
              <div class="row"><a class="btn sm" href="#/learn/${q.topicId}">${q.topicId} · 回看精讲</a>
                <button class="btn sm" data-similar="${q.id}">换题练</button>
                <button class="btn sm" data-save-q="${q.id}" aria-pressed="${!!C.state.bookmarks[q.id]}">${C.state.bookmarks[q.id]?'取消收藏':'收藏本题'}</button>
                ${reasonPicker(q,!correct || doubt)}
              </div>
            </div>
          </details>`).join('') || '<p class="muted">没有符合条件的题目。</p>'}
      </section>
    </div>`;
    if (s.returnTo) {
      const card=el.querySelector(`[data-report-q="${s.returnTo}"]`);
      card?.scrollIntoView({block:'start'});
      s.returnTo=null;
    }
    el.querySelectorAll('[data-report-q] a[href^="#/learn/"]').forEach(link=>link.onclick=()=>{
      s.returnTo=link.closest('[data-report-q]').dataset.reportQ;
    });
    el.querySelectorAll('[data-save-q]').forEach(b=>b.onclick=()=>{
      const marked=toggleBookmark(b.dataset.saveQ);
      b.setAttribute('aria-pressed',String(marked));
      b.textContent=marked?'取消收藏':'收藏本题';
    });
    el.querySelectorAll('[data-similar]').forEach(b=>b.onclick=()=>{
      const q=C.Q_MAP[b.dataset.similar],tid=q.topicId;
      const pool=Objectives.remedy(C,[q],3,s.qids);
      if (!pool.length) return C.toast('本场已覆盖此考点的全部基础题，请先复习精讲');
      startPractice(pool,tid+' · 同考点换题练习');
    });
    $('mr-back').onclick = () => {activeSession=null; setup.tab='mock'; C.go('#/practice');};
    function drillSection(section){
      const targets=weak.filter(x=>!section || x.q.sectionId===section).map(x=>x.q);
      const ids=Objectives.remedy(C,targets,Math.min(12,targets.length*3),s.qids);
      if(!ids.length)return C.toast('这些考点的基础题已全部用过');
      startPractice(ids,(section?section+' · ':'')+'考后换题强化');
    }
    if ($('mr-drill')) $('mr-drill').onclick = () => drillSection('');
    el.querySelectorAll('[data-rdrill]').forEach(b=>b.onclick=()=>drillSection(b.dataset.rdrill));
    el.querySelectorAll('[data-rsection]').forEach(b=>b.onclick=()=>{
      s.reviewSection=b.dataset.rsection;
      s.reviewFilter=weak.some(x=>!s.reviewSection || x.q.sectionId===s.reviewSection)?'needs':'all';
      renderMockReport(el,s);
      $('report-filters').scrollIntoView({block:'start'});
    });
    if ($('mr-redo')) $('mr-redo').onclick = () => startPractice(C.shuffle(weak.map(x=>x.q.id)), '待巩固题重练');
    el.querySelectorAll('[data-rf]').forEach(b=>b.onclick=()=>{
      s.reviewFilter=b.dataset.rf;
      renderMockReport(el,s);
      el.querySelector('.filters').scrollIntoView({block:'start'});
    });
    if ($('pace-slow')) {
      if (!items.some(filters.slow[1])) $('pace-slow').remove();
      else $('pace-slow').onclick=()=>{
        s.reviewSection='';
        el.querySelector('[data-rf="slow"]').click();
      };
    }
    bindReasons(el);
  }

  function renderPractice(el,params) {
    if (!hasActiveExam() && params.toString()) {
      const part = [1,2,3].includes(+params.get('part')) ? +params.get('part') : StudyCoach.focus(C);
      const mode = params.get('mode');
      const tid = params.get('topic'), sid = params.get('section');
      const reportId = params.get('report');
      const scope=params.get('part')==='0'?0:!params.has('part')?C.state.settings.focusPart:part;
      if(live())shelvePractice();
      activeSession = null;
      C.replaceHash('#/practice');
      if(mode==='resume'){
        activeSession=StudyRounds.resume(C,params.get('id'));
        setup.tab='practice';
        if(!activeSession)C.toast('这组已完成或未能读取。');
      }else if(mode==='seven'||mode==='transfer'){
        setup.part=scope;setup.section='';setup.topic='';
        const count=+params.get('n');
        return startSeven(scope,mode==='transfer',[],Number.isInteger(count)&&count>=1&&count<=7?count:7);
      }else if (reportId) {
        const r = C.state.mockHistory.find(m=>m.id===reportId);
        if (r && Object.hasOwn(Exam.modeName,r.mode) && validDetail(r.detail,r.part,r.mode) &&
            C.PART_MAP[r.part].sections.every(sec=>r.bySection?.[sec.id])) {
          activeSession = {...r.detail, part:r.part, mode:r.mode, result:r, kind:'mock', finished:true, reviewFilter:'needs'};
          setup.tab='mock'; setup.mockPart=r.part;
        } else C.toast('此记录没有可复盘的答题明细');
      } else if (mode === 'mock') {
        setup.tab='mock'; setup.mockPart=part;
        setup.mockVariant=params.get('paper')!=='archive'&&Object.hasOwn(Exam.modeName,params.get('paper')) ? params.get('paper') : preferredMode(part);
      } else if (mode==='reference') {
        const key=params.get('key');
        const ids=Objectives.related(C,key);
        if(ids.length)return startPractice(ids,C.REF_INDEX.labels[key]+' · 相关练习');
        C.toast('没有这项参考资料的练习');
      } else if (mode==='coverage') {
        const id=params.get('item');
        const unit=Object.hasOwn(C.OBJECTIVES,id) && C.OBJECTIVES[id].part===part ? C.OBJECTIVES[id] : null;
        const items=Objectives.drill(C,part,unit?[id]:[],unit?(params.get('n')==='7'?7:3):10);
        if(items.length) return startPractice(items,unit?`${id} · 细项练习`:`Part ${part} · 补弱与查漏`);
        C.toast('这个细项暂无练习题');
      } else if (mode==='cause') {
        const key=Number(params.get('reason'));
        const items=StudyCoach.reasonItems(C,part,key);
        if (items.length && reasons[key]) {
          const ids=Objectives.remedy(C,items,Math.min(10,items.length*3));
          return startPractice(ids.length ? ids : C.shuffle(items.map(q=>q.id)).slice(0,10),reasons[key]+' · 针对练习');
        }
      } else if (mode === 'daily') {
        const remaining=C.state.settings.dailyGoalQ-(C.state.activity[C.todayStr()]?.q||0);
        const size=remaining>0 ? Math.min(remaining,15) : 10;
        return startPractice(Exam.drill(C,part,[],size),`Part ${part} · 每日练习`);
      } else if (mode === 'lessonSet') {
        const ids=(params.get('target')||'').split(',').filter(id=>C.TOPIC_MAP[id]?.part===part);
        const items=Exam.lessonSet(C,part,ids,C.state.settings.dailyGoalQ);
        if(items.length) return startPractice(items,`Part ${part} · ${ids.join(' / ')} 配套练习`);
        C.toast('没有匹配的学习计划，请回到计划选择考点');
      } else if (mode === 'drill') {
        const target = params.get('target');
        const tids=(target||'').split(',').filter(t=>C.TOPIC_MAP[t]?.part===part);
        const ids = Exam.drill(C,part,tids);
        return startPractice(ids,`Part ${part} · 针对练习`);
      } else if (Object.hasOwn(C.TOPIC_MAP,tid)) {
        const t=C.TOPIC_MAP[tid];
        setup.tab='practice'; setup.part=t.part; setup.section=t.sectionId; setup.topic=tid;
        return startPractice(C.shuffle(t.questionIds),`${tid} ${t.titleZh}`);
      } else if (Object.hasOwn(C.SECTION_MAP,sid)) {
        const sec=C.SECTION_MAP[sid];
        setup.tab='practice'; setup.part=sec.part; setup.section=sid; setup.topic='';
        return startPractice(C.shuffle(sec.questionIds).slice(0,20),`${sid} ${sec.titleZh} 强化`);
      } else {
        setup.tab='practice'; setup.part=scope; setup.section=''; setup.topic='';
      }
    }
    if (!activeSession) renderSetup(el);
    else if (activeSession.kind === 'practice') renderPracticeSession(el);
    else renderMockSession(el);
  }
  // Global keyboard handler for Practice / Mock
  document.addEventListener('keydown', e => {
    const route=window.CIA.getRouteKey?.();
    if (route!=='practice' && route!=='review') return;
    if (document.getElementById('modal-bg')) return;
    if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) return;
    if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
    if (PracticeCalculator.keyboard(e)) return;
    if (route!=='practice' || !activeSession || activeSession.finished) return;
    const k = e.key.toLowerCase();
    const map = { '1': 0, '2': 1, '3': 2, '4': 3, a: 0, b: 1, c: 2, d: 3 };
    if (activeSession.kind === 'practice') {
      if (k === 's' || (k === 'b' && activeSession.answers[activeSession.idx] !== undefined)) {
        document.getElementById('q-bm')?.click();
        return;
      }
      if (k in map && activeSession.answers[activeSession.idx] === undefined) {
        document.querySelector(`[data-opt="${map[k]}"]`)?.click();
      } else if ((k === 'enter' || k === 'arrowright') && activeSession.answers[activeSession.idx] !== undefined) {
        document.getElementById('q-next')?.click();
      } else if (k === 'arrowleft') {
        document.getElementById('q-prev')?.click();
      }
    } else if (activeSession.kind === 'mock') {
      if (k in map) document.querySelector(`[data-mopt="${map[k]}"]`)?.click();
      else if (k === 'arrowright') document.getElementById('m-next')?.click();
      else if (k === 'arrowleft') document.getElementById('m-prev')?.click();
    }
  });


  Object.assign(C,{
    renderPractice, startPractice, hasActiveExam, clearExamTimer, restoreExam, resumeOnReload, shelvePractice,
    hasActivePracticeOrMock: () => !!activeSession,
    trainingTab:()=>activeSession?.kind==='mock'?'mock':activeSession?'practice':setup.tab,
    practiceReturnLink() {
      const s=activeSession;
      if (!s || hasActiveExam()) return '';
      const label=s.kind==='mock'?'返回试卷复盘':s.finished?'返回练习总结':'继续练习';
      return `<a class="btn sm" href="#/practice" id="return-practice">${C.IC.arrowL} ${label}</a>`;
    },
    clearPracticeSession() { clearExamTimer(); StudyRounds.clear(); if (hasActiveExam() && ownsDraft(activeSession)) removeDraft(); activeSession=null; }
  });
};
