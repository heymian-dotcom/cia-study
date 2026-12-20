// Selected terms in the IIA's Traditional Chinese outlines, with our own
// study notes. Keep the source label in its original script in both locales.
(function(root){
  'use strict';
  const rows=`
1A1a|內部稽核|内部审计|Internal auditing|内审|目的包括创造、保护和维持价值，帮助组织改善治理、风险管理及控制。
1A2a|內部稽核權責|内审授权|Internal audit mandate|内部审计授权|先看内审获授的权限、角色和职责，再看哪些服务在授权范围内。
1A2b|稽核長|首席审计执行官|Chief audit executive (CAE)|首席审计官|负责管理内审职能。可以委派任务，仍须承担规定的整体责任。
1A2c|管理高層|高级管理层|Senior management|高管|参与授权讨论并支持落实，董事会承担监督角色。
1A3a|內部稽核規程|内部审计章程|Internal audit charter|内审章程|正式载明授权、组织地位和汇报关系，由董事会批准。
1A4a|確信服務|确认服务|Assurance services|鉴证服务|客观评价证据，为使用者提供信心。看委托是否要求独立结论。
1A4b|有限確信|有限保证|Limited assurance|有限确认|以较有限的程序取得较低的保证程度，仍需要足够证据。
1A4b|合理確信|合理保证|Reasonable assurance|合理确认|高水平的信心仍有未识别错误的可能，不能承诺绝对无误。
1A4c|諮詢服務|咨询服务|Advisory services|咨询业务|与客户商定目标和范围，提供建议并保留管理层的决定权。
1A5b|契約遵循|合同合规|Contract compliance|合约遵循|先查有效合同、修订和例外。惯例不能自行改写约定。
1A5d|績效與品質稽核|绩效与质量审计|Performance and quality audits|绩效审计|前者关注经济、效率及效果，后者关注质量标准与相关流程。
1A6c|盡職調查|尽职调查|Due diligence|尽调|收购前可评价风险和资料可靠性，交易决定归有权的管理层或治理层。
1A6e|標竿制定|标杆比较|Benchmarking|对标|比较绩效或实践前先核对业务条件及计量口径。
1A6g|流程映射|流程图绘制|Process mapping|流程映射|追踪输入、处理、交接及输出，核对例外路径。
1A7c|獨立性|独立性|Independence|组织独立性|先看汇报关系、资源和接触权是否受干预，再区分个人客观性。
1A8a|三道模型|三线模型|Three Lines Model|三道防线|第一线承担业务风险，第二线支持和质询，内审独立提供确认及建议。
1A8c|保障措施|防范措施|Safeguards|保障措施|识别实际、潜在或外观上的损害，再决定重新分派或安排独立确认。
1B1a|正直品格|诚信|Integrity|正直|遇到压力仍如实传达重要事实，包括不利的信息。
1B2a|自我評估偏誤|自我复核偏差|Self-review bias|自我审查偏见|判断是否需要评价自己过去负责的工作，防止过度维护既有结论。
1B2a|熟悉度偏誤|熟悉度偏差|Familiarity bias|熟悉性偏见|长期关系可能减弱质询意愿。资历本身不能取代客观评价。
1B2b|利益衝突|利益冲突|Conflict of interest|利害冲突|即使尚未造成偏私，经济利益或关系也可能损害客观性的外观。
1B3c|揭露|披露|Disclosure|揭示|判断须告知谁、何时告知，以及是否须复核先前结果。
1B4h|持續專業發展|持续专业发展|Continuing professional development (CPD)|继续教育|依据职能需要及个人能力差距制订学习目标，并评价效果。
1B5c|專業上應有之注意|应有的职业审慎|Due professional care|应有的职业谨慎|工作深度取决于重要性、复杂性、风险与成本效益。
1B5e|專業上應有之懷疑|职业怀疑|Professional skepticism|专业怀疑|查证互相矛盾的资料，既不盲信管理层，也不预设有舞弊。
1B6c|機密性|保密性|Confidentiality|机密性|取得访问权后仍有保密义务，只为授权目的使用资料。
1C1a|治理|治理|Governance|管治|区分治理层的监督、管理层的实施和内审的独立评价。
1C3a|法令遵循|法规合规|Regulatory compliance|合规|先核实适用的法律义务，另查组织承诺及政策是否更严格。
1C4a|策略風險|战略风险|Strategic risk|策略风险|识别业务方向或定位出错，区别于正确战略下的执行失误。
1C4a|營運風險|运营风险|Operational risk|营运风险|人员、流程、系统失效或外部事件均可能令日常业务受阻。
1C4b|剩餘風險|剩余风险|Residual risk|残余风险|以当前实际有效的应对为基础。未上线的措施另列预期影响。
1C5b|風險胃納|风险偏好|Risk appetite|风险胃口|为追求目标，组织总体愿意承受哪些风险、承受多少。
1C5b|風險容忍程度|风险容忍度|Risk tolerance|风险容限|围绕特定目标可接受的绩效偏差，例如失误率上限。
1C7b|預防性|预防性控制|Preventive control|事前控制|在错误发生前阻止错误。例如，系统拦截超出审批限额的付款申请。
1C7b|偵測性|发现性控制|Detective control|检查性控制|如事后对账、异常清单。发现偏差后通常还要另作纠正。
1C7b|矯正性|纠正性控制|Corrective control|矫正性控制|修复错误结果或恢复服务，如从已验证的备份恢复。
1D3b|紅旗警訊|舞弊警号|Fraud red flags|红旗信号|异常需要核实，先提出可能解释，再找独立资料区分。
1D4a|高層基調|高层基调|Tone at the top|高层示范|看管理层如何奖励和问责，尤其怎样处理高绩效人员的违规。
1D4b|權責分立|职责分离|Segregation of duties|不相容职责|避免一人既能实施又能掩盖违规。人手有限时看独立补偿控制。
1D4d|吹哨者專線|举报热线|Whistleblower hotline|举报渠道|筛查及上报要避开涉事者，并保障举报人。举报增加可能源于渠道改善。
2A1a|主題要求|专题要求|Topical Requirements|特定议题要求|就生效且纳入相关确认范围的主题评价适用性，记录未适用部分及理由。
2A1b|內部稽核專案|内部审计业务|Internal audit engagement|审计项目|一个具有具体目标和范围的任务。须区别单项工作与整个职能的年度计划。
2A1c|範圍限制|范围限制|Scope limitation|范围受限|先探讨能否以替代证据满足目标。仍有重大缺口时沟通及披露影响。
2A1d|利害關係人|利益相关者|Stakeholder|利益相关方|厘清对方关心什么、能作什么决定，再选择沟通内容和时机。
2A2a|評估標準|评价标准|Evaluation criteria|评价依据|描述应有的状态。评价合同合规时先核对有效合约及例外条款。
2A2b|受查活動|受审活动|Activity under review|被审活动|可指流程、系统或组织单元。判断标准须与其实际目标相符。
2A3c|網路安全|网络安全|Cybersecurity|网安|计划时检查治理、风险管理及控制，不能只依赖技术测试结果。
2A3c|一般環境控制|信息技术一般控制|IT general controls (ITGCs)|IT一般控制|访问、变更、运行等共同基础，会影响对多个应用控制的信赖。
2A3d|營運持續|业务连续性|Business continuity|业务持续性|在中断时维持关键活动，既要考虑信息系统也要考虑场地、人员及供应商。
2A3d|災害復原|灾难恢复|Disaster recovery (DR)|灾难复原|恢复系统与数据，分别验证恢复所需时间与可容忍的数据回退时段。
2A3d|營運衝擊分析|业务影响分析|Business impact analysis (BIA)|营运影响分析|从关键服务中断的后果和时间敏感性确定优先级，核对依赖关系。
2A3f|應付帳款|应付账款|Accounts payable|应付款|查漏记负债可从期后付款和收货资料追向期末账簿。
2A4a|遠端|远程|Remote|异地|视频证据要考虑谁控制镜头和抽样，敏感资料须经批准渠道传送。
2A5f|集權|集权|Centralization|集中化|总部统一决策有助一致性，也可能令单点失效影响各地区。
2A6b|控制作業有效性|控制运行有效性|Operating effectiveness|运作有效性|核对实际执行人、时间及证据。制度写得完整不能证明本期持续执行。
2A6d|專案工作程式|业务工作方案|Engagement work program|业务工作程序|列出达成目标所需的评价标准、任务、方法和人员安排。
2B1a|走穿測試|穿行测试|Walkthrough|穿行检查|跟随一宗交易由起点走到终点，核实流程及关键控制。通常不足以推断全期有效。
2B1b|檢核表|检查清单|Checklist|核对表|有助统一覆盖，但仍要追问未列出的风险及例外。
2B2b|佐證證據|佐证证据|Corroborating evidence|相互印证|由独立来源核实同一事实。三份来自同一表格的报告仍有共同来源风险。
2B3a|嵌入式稽核模組|嵌入式审计模块|Embedded audit module|嵌入式稽核模块|在处理过程中按条件选取资料，区别于把一批数据另行独立模拟。
2B3a|儀表板|仪表板|Dashboard|看板|可交互筛选异常与趋势，但仍要验证输入、计算和更新逻辑。
2B4b|責任分配矩陣|责任分配矩阵|Responsibility assignment matrix (RACI)|职责分配矩阵|执行人负责做，最终负责人承担结果责任，另有被咨询及被知会者。
2B4c|非結構式|非结构化|Unstructured data|非结构化数据|录音、文本即使放入固定表格，其具体内容也未必可按字段直接比较。
2B4d|正規化資料|数据标准化|Normalize data|规范化数据|先统一日期、币种与字段定义，保留转换依据，再合并数据。
2B4e|規範分析|处方性分析|Prescriptive analytics|规范性分析|选择下一步的最优行动，例如在预算及服务限制下决定排班。
2B4e|預測分析|预测性分析|Predictive analytics|预测分析|依据现有资料估计未来结果，例如预测下月需求量。
2B4e|診斷分析|诊断性分析|Diagnostic analytics|诊断分析|解释已经发生的变化，例如追查次品率突然上升的原因。
2B4e|異常偵測|异常检测|Anomaly detection|异常识别|筛选反常模式供核实，不能只凭偏离常态判定有舞弊。
2B5a|變異|差异|Variance|差异分析|先明确实际与基准的口径。判断有利或不利要区分收入与成本。
2B5b|分析性複核|分析性复核|Analytical review|分析程序|用可靠的财务及非财务关系建立预期，调查超过阈值的差异。
2B6a|現況|现状|Condition|实际情况|事实资料显示现在怎样，与评价标准的差异构成可能的发现。
2B6b|根本原因|根本原因|Root cause|根因|解释为何出现差距。应验证原因，再判断拟议行动能否防止重演。
2B7b|工作底稿|工作底稿|Workpapers|审计工作底稿|使其他胜任者能还原所做的工作、证据及形成结论的过程。
2C1c|專案督導主管|业务督导|Engagement supervisor|项目督导|复核程序、证据和结论是否支持目标，并记录重要复核问题如何解决。
2C2a|外勤|现场工作|Fieldwork|现场审计|取得证据和核实事实的阶段，重大风险有需要时应及时沟通。
2C2b|向上呈報|升级报告|Escalation|上报|按问题性质、影响及授权层级及时告知有权处理的人。
3A1d|方法論|方法论|Methodologies|工作方法|把专业要求化为可执行的指引、政策和程序，环境改变时要复核。
3A2d|留才|留住人才|Retention of talent|人员保留|培训、发展机会、薪酬和工作安排要配合长期所需能力。
3A3a|內部稽核策略|内部审计战略|Internal audit strategy|内审战略|连接组织目标、主要风险和内审服务。包含愿景、战略目标与支持举措。
3A3b|任務|使命|Mission|使命陈述|说明内审今天为何存在、为谁提供价值。此处特指战略中的任务声明。
3A3b|願景|愿景|Vision|愿景声明|描绘职能期望达到的未来状态，区别于本周的工作安排。
3A4c|重大曝險|重大风险暴露|Significant exposure|重大风险敞口|看剩余风险会怎样影响目标，以及是否须及时向治理层报告。
3B1a|稽核體系|审计总体|Audit universe|可审计对象总体|这里指可供选择的审计对象集合，包含流程、系统、项目及相关外包活动。
3B1g|稽核周期|审计周期|Audit cycle|覆盖周期|法定周期须遵守，其他对象应按风险、变化和既有确认动态安排。
3B2b|稽核計畫|审计计划|Internal audit plan|内审计划|确定职能要开展哪些业务、时间及资源。单项业务的程序另见工作方案。
3B3a|確信服務提供者|确认服务提供者|Assurance provider|确认提供者|了解其他提供者的任务、范围与期间，才能识别重复或覆盖缺口。
3C1a|品質確信與改進計畫|质量保证与改进程序|Quality assurance and improvement program (QAIP)|质量保证和改进计划|针对整个职能的质量，包含内部评估和外部评估。
3C1g|持續性監控|持续监控|Ongoing monitoring|持续监督|在质量评估语境下，指嵌入日常工作的督导、复核和检查。
3C1g|定期自行評估|定期自我评估|Periodic self-assessment|定期自评|定期系统评价职能的遵循和表现，向董事会与高管沟通结果和行动计划。
3C2a|未遵循|不遵循|Nonconformance|不符合准则|区分单项业务的最终披露与影响整个职能时的治理层沟通。
3C3a|關鍵績效指標|关键绩效指标|Key performance indicator (KPI)|绩效指标|指标要对应成果。只奖报告数量容易令团队偏选容易完成的项目。
3C3c|質化|定性|Qualitative|质性|例如董事访谈可解释报告为什么有用。数值趋势则有助比较规模。
3D1a|精確|准确|Accurate|准确性|核对金额、引用与事实。不要把百分比的相对变动写成百分点。
3D1a|簡明|简洁|Concise|简洁性|删除重复内容，但须保留支持结论所需的资料。
3D3b|行動計畫|行动计划|Action plan|整改计划|明确负责人、期限、行动及可核实的完成条件。
3D4a|結案會議|结束会议|Closing meeting|末次会议|与合适人员核对事实和分歧，商议行动，不把管理层同意当作报告前提。
3D4c|主管機關|监管机构|Regulator|监管机关|对外提供资料先核实法定义务、保密限制及适当授权。
3D5c|評等量表|评级尺度|Rating scale|评级标准|界定等级、阈值和实例，促进重要性评价和排序的一致性。
3D6c|風險承受|风险接受|Risk acceptance|接受风险|在沟通风险接受的语境下，管理层决定承担风险。别与承受能力混淆。
3D7b|後續追蹤|后续跟进|Follow-up|跟踪实施|检查落实证据及剩余风险，依据重要程度安排后续测试。
`.trim().split('\n').map(line=>{
    const [id,official,local,en,alias,tip]=line.split('|');
    return {id,part:Number(id[0]),official,local,en,alias,tip};
  });

  // Normalize complete phrases only. For example, the sense of 風險承受 in
  // Part 3 does not apply to the longer expression 風險承受能力 (capacity).
  let index;
  function dictionary() {
    if(index)return index;
    const fold=StudyLanguage.fold;
    const names=new Map(),words=new Map(),search=[];
    for(const r of rows){
      const label=fold(r.official);
      if(label.length>2 && r.official!=='風險承受')names.set(label,r.local);
      const keys=[r.id.toLowerCase(),label,r.local,r.en.toLowerCase(),r.alias].join(' ');
      search.push({r,hay:keys+' '+r.tip.toLowerCase()});
      for(const id of [r.id,r.id.slice(0,3)])words.set(id,(words.get(id)||'')+' '+keys);
    }
    for(const [a,b] of Object.entries({
      '稽核規程':'审计章程','稽核權責':'审计授权','稽核專案':'审计业务',
      '稽核策略':'审计战略','稽核準則':'审计准则','風險胃口':'风险偏好',
      '預防性控制':'预防性控制','偵測性控制':'发现性控制','矯正性控制':'纠正性控制','確信':'确认',
    }))names.set(fold(a),b);
    return index={names,words,search};
  }
  function common(raw) {
    if(!/[\u3400-\u9fff]/.test(raw))return raw;
    return dictionary().names.get(raw) || raw.replaceAll('稽核','审计').replaceAll('确信','确认');
  }
  const words=id=>dictionary().words.get(id)||'';
  const has=id=>rows.some(r=>r.id.startsWith(id));
  function note(id) {
    const entries=rows.filter(r=>r.id===id);
    if(!entries.length)return '';
    return `<details class="skill-tip term-note"><summary>繁体考纲用词 · ${entries.length}</summary>
      ${entries.map(r=>`<p><b data-script="fixed" lang="zh-Hant">${r.official}</b> · ${r.local} · <span lang="en">${r.en}</span><br>${r.tip}</p>`).join('')}
    </details>`;
  }
  const source=p=>'https://www.theiia.org/globalassets/site/certifications/certifications/cia/cia-part-'+p+'-syllabus-cht.pdf';
  function render(C,panel,part,tid){
    let scope=tid?part:0;
    panel.innerHTML=`<section class="card checklist terms">
      <div class="row filters">
        <input type="search" class="search-input" id="term-search" aria-label="搜索中英文考纲用词" placeholder="例如 风险偏好、risk appetite、1C5" value="${C.esc(tid)}">
        <button class="btn sm" id="term-clear">重设</button>
      </div>
      <div class="row between"><div class="seg">${[0,1,2,3].map(p=>`<button data-terms-part="${p}">${p?'Part '+p:'全部'}</button>`).join('')}</div>
        <span class="muted" id="term-count" role="status"></span>
      </div>
      <div id="term-rows"></div>
      <div class="row lab-links">${[1,2,3].map(p=>`<a class="btn sm" href="${source(p)}" target="_blank" rel="noopener noreferrer">IIA · Part ${p} 繁体考纲 PDF ↗</a>`).join('')}</div>
    </section>`;
    const input=panel.querySelector('#term-search'),buttons=panel.querySelectorAll('[data-terms-part]');
    function update(){
      const tokens=StudyLanguage.fold(input.value).split(/\s+/);
      const matches=dictionary().search.filter(({hay})=>tokens.every(t=>hay.includes(t)||hay.includes(common(t))));
      const visible=matches.filter(({r})=>!scope || r.part===scope);
      for(const b of buttons){
        const active=+b.dataset.termsPart===scope;
        b.classList.toggle('on',active);
        b.setAttribute('aria-pressed',String(active));
      }
      panel.querySelector('#term-count').textContent=`匹配 ${visible.length} 条`+
        (matches.length>visible.length?` · 其他科 ${matches.length-visible.length} 条`:'');
      panel.querySelector('#term-rows').innerHTML=visible.map(({r})=>`<article class="skill-row" data-term="${r.id}">
        <div class="row"><span class="tag p${r.part}">${r.id}</span><b data-script="fixed" lang="zh-Hant">${r.official}</b><span class="muted">${r.local}</span></div>
        <span class="en" lang="en">${r.en}</span>
        <details class="skill-tip"><summary>判断要点</summary><p>${r.tip}</p><div class="muted">相关用词 · ${r.alias}</div></details>
        <div class="row"><a class="btn sm" href="#/learn/${r.id.slice(0,3)}">精讲</a>
          <a class="btn sm" href="${Objectives.href(r.part,r.id)}">细项进度</a>
          <a class="btn sm" data-term-practice href="${Objectives.practice(r.part,r.id)}">练此项</a></div>
      </article>`).join('')||'<p class="muted">没有匹配的用词。可切换到全部科目，或简化关键词。</p>';
    }
    input.oninput=update;
    buttons.forEach(b=>b.onclick=()=>{scope=Number(b.dataset.termsPart);update();});
    panel.querySelector('#term-clear').onclick=()=>{scope=0;input.value='';update();input.focus();};
    update();
  }
  const api={rows,has,words,note,common,render};
  if(typeof module!=='undefined')module.exports=api;
  else root.StudyTerms=api;
})(globalThis);
