const official={
  gias:G.meta.officialLinks[0].url,
  topical:'https://www.theiia.org/en/standards/2024-standards/topical-requirements/',
  cia:'https://www.theiia.org/en/certifications/cia/',
  syllabus:'https://www.theiia.org/en/certifications/cia/exam-prep-resources/exam-syllabus/',
  sample:'https://www.theiia.org/en/certifications/cia/exam-prep-resources/exam-review-courses/exam-preparation-and-practice-resources/sample-exam-questions/',
  guide:'https://www.theiia.org/globalassets/site/certifications/certification-candidate-handbook.pdf',
  demo:'https://www.theiia.org/en/certifications/currently-enrolled/certification-online-testing/cbt-exam-tutorial/',
  practice:'https://doi.org/10.1111/j.1467-9280.2006.01693.x',
  spacing:'https://doi.org/10.1037/0033-2909.132.3.354',
  learning:'https://doi.org/10.1177/1529100612453266'
};
function methodText(){
  return `<div class="prose">
    <h3>怎样抽这 7 题？</h3>
    <p>初次三科联练按 3、2、2 分配。之后参考考试日期、考纲权重、已练题数、待复习量和错题调整。到期重练、新情境和未练范围交错出现。第一次学习会优先覆盖不同课题，然后扩展到同一课题内的不同判断。训练题用完会由较早做过的题重新抽取。</p>
    <h3>怎样算记得？</h3>
    <p>答错可当天纠正，答对但没把握明天再试，初次有把握答对 3 天后重练。往后答对会逐步延长至 7、14、30、60 天。答错或估中会重新排期。</p>
    <p>只计算到期且隔日的重答。同一天反复做对不会增加巩固次数。连续两次到期时有把握答对，才列为已巩固。漏答会进入复习队列。同一细项答对多道题，只保留一个复习提醒，优先保留已持续练习的题目。未巩固的错题、估中及漏答仍会逐题安排。</p>
    <p>例如答错「价格、用量与成本差异」，可以改用另一宗交易试算。同日重做只作练习。隔天或之后在另一组首次作答同一细项的新题，才计入「换情境再答」。每次只计第一道符合条件的新题，估中不算掌握。</p>
    <h3>如何看学习报告？</h3>
    <p>「初答」只统计第一次见到题目时作出的选择。交卷前打开过的训练题、分享预览及重做题不能重复计为初见。练习正确率不含漏答，限时卷以整卷为分母。</p>
    <p>初见全卷需整份未见过，训练全卷满足条件也可计入。考前检查参考近 45 天最近两次初见全卷，以及近 28 天到期重答。间隔、天数、80% 和各章 70% 是本程序的自订学习目标，未经 IIA 认证或通过率校准。</p>
  </div>`;
}
function methodDialog(){pop('学习规则',methodText()+link('sources','研究与考纲来源','btn'));}
function sourcePage(){
  const count=Object.keys(Q).length;
  return `<div class="reading">${title('学习依据','CIA 2025 大纲 · GIAS 2024',link('home','返回今日','btn small'))}
    <section class="panel prose">${panelHead('范围与限制')}
    <p>三科共 ${count} 题，其中 ${P[0].bank.length} 道训练题，${count-P[0].bank.length} 道独立模考题。题目按公开大纲和准则编写。大纲权重决定分章题量，真实考题、难度校准和计分算法没有在本程序内重现。</p>
    <p>本程序独立制作，与 The Institute of Internal Auditors（IIA）没有隶属或认可关系。练习成绩不能保证合格。正式语言、考试版本、时间与规则请核对你的预约确认及官方通知。</p>
    <h3>官方资料</h3>
    <ul class="simple-list">${[['cia','CIA 考试结构'],['syllabus','三科考试大纲'],['sample','公开样题与答案'],['guide','考生手册'],['demo','电脑考试操作示范'],['gias','全球内部审计准则原文'],['topical','专题要求及适用范围']].map(([k,s])=>'<li>'+outside(official[k],s)+'</li>').join('')}</ul>
    <div class="actions">${parts.map(x=>outside(syllabusPage(x.part),'Part '+x.part+' 繁体大纲','btn small')).join('')}</div>
    <p class="muted">教材和解析为中文研习摘要。繁体版由简体内容转换，模考可选「大纲繁中」，按繁体大纲调整部分专业词汇。${link('library?type=guide','中英词汇对照')}</p></section>
    <section class="panel block">${panelHead('温习方法')}${methodText()}
      <div class="prose"><h3>学习研究</h3><p>研究支持在学习过程中主动提取知识和分散练习，具体排期是本程序的实践选择。</p>
      <ul class="simple-list">
      <li>${outside(official.practice,'Roediger & Karpicke (2006) · 测验与长期记忆')}</li>
      <li>${outside(official.spacing,'Cepeda 等 (2006) · 分散练习的综合分析')}</li>
      <li>${outside(official.learning,'Dunlosky 等 (2013) · 学习方法综述')}</li>
      </ul></div>
    </section></div>`;
}
function settingsPage(){
  const s=state.settings;
  return `<div class="reading">${title('设置','个人学习偏好',link('home','返回今日','btn small'))}
    <section class="panel settings-list">
    ${panelHead('练习与显示')}
    <div class="setting"><b>主要科目</b>${menuParts()}</div>
    <div class="setting"><b>练习语言</b>${group('set-lang',langNames,s.lang,'seg','练习语言')}</div>
    <div class="setting"><b>模考语言</b>${group('exam-lang',examLanguages,s.examLang,'seg','模考语言')}</div>
    <div class="setting"><b>介面与中文题目</b>${group('script',{hk:'繁體',cn:'简体'},script,'seg','字形')}</div>
    <div class="setting"><b>文字大小</b>${group('scale',{normal:'标准',large:'大',xl:'特大'},s.scale||'normal','seg','文字大小')}</div>
    <div class="setting"><b>外观</b>${group('theme',{auto:'跟随系统',light:'浅色',dark:'深色'},s.theme,'seg','外观')}</div>
    <div class="setting"><b>学习日与考期</b>${btn('edit-plan','调整计划','','btn small')}</div>
    </section>
    <section class="panel block">
    ${panelHead('进度与备份')}
    <p>答题、错因和笔记默认保存在当前浏览器。更换网址、浏览器、装置或清除网站资料前，请先导出 JSON。旧版数据须从原网址导出后再导入。</p>
    <div class="actions">${btn('export','导出备份','','btn primary')}${btn('import','导入合并')}${btn('sync',connection?'已连接 Gist':'跨装置同步')}</div>
    <input type="file" hidden id="import-file" accept=".json,application/json">
    ${blocked?btn('raw','下载原档','','text-btn'):''}
    ${state.baseline?`<p class="muted">保留旧版 ${Object.keys(state.baseline.qStats).length} 道题记录，${state.baseline.mockHistory.length} 场历史测验。旧卷没有初见资料，不计入考前检查。</p>`:''}
    <p class="muted">GitHub Secret Gist 为自选功能。打开本地文件时，浏览器可能分开储存不同文件的进度，切换语言前请备份。</p>
    </section>
    <section class="panel block"><h2>随时练习</h2>
    <p>可在手机浏览器加入主画面，或储存每日练习链接。可复制 7 题传给自己，再贴上 7 个答案批改。</p>
    <div class="actions">${link('practice?mode=daily','直接做 7 题','btn')}${link('whatsapp','WhatsApp 7 题','btn')}${btn('share','WhatsApp 一题')}</div>
    <p class="muted">${location.protocol==='file:'?'本地独立版可离线使用。':'离线使用视乎浏览器及网站缓存权限。私人网址可能需要登入。'}</p>
    ${link('sources','学习依据与考纲版本')}</section></div>`;
}
