const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.join(__dirname,'..');
global.window=global.window||{};
Object.defineProperty(global,'localStorage',{configurable:true,value:{getItem:()=>null,setItem(){}}});
window.OpenCC=global.OpenCC=require('../vendor/opencc.js');
require('../language.js');
const {text,fold}=window.StudyLanguage;
const hk=s=>text(s,'hk');

test('Words that the phrase converter splits wrongly are right in Traditional Chinese',()=>{
  for(const [cn,want] of Object.entries({
    '逐笔签批并签认':'逐筆簽批並簽認','会签、传签、补签保密协议':'會簽、傳簽、補簽保密協議','抽签和标签':'抽籤和標籤','书签':'書籤',
    '清单只指出一只基金':'清單只指出一隻基金','原因之一只反映价格':'原因之一只反映價格',
    '虚假发票和超额发货':'虛假發票和超額發貨','治理发表总体意见':'治理發表總體意見','理发店的头发':'理髮店的頭髮',
    '重大冲突和冲击':'重大衝突和衝擊','对冲后再冲销原估计':'對沖後再沖銷原估計',
    '专家具备经验':'專家具備經驗','出售家具':'出售傢俱','一家私人企业':'一家私人企業',
    '核心系统访问':'核心系統訪問','停用相关系统':'停用相關系統','关系统一':'關係統一',
    '向应付账款':'向應付賬款','事后账面价值':'事後賬面價值','面包店':'麪包店',
    '多人参与工作':'多人參與工作','十年历史':'十年歷史','日历时间':'日曆時間',
    '自行复核':'自行複核','恢复审批':'恢復審批','恢复制度':'恢復制度','反复核对':'反覆核對','回复审计师':'回覆審計師','重新复算':'重新複算',
    '自行复制文件':'自行複製文件','自我复核威胁':'自我複核威脅','复杂性':'複雜性','复工':'復工',
    '未获准的访问':'未獲准的訪問','不准确':'不準確','获准确认':'獲准確認','批准确认业务':'批准確認業務','按标准入账':'按標準入賬','准入流程':'准入流程','审核准则':'審核準則',
    '控制并发出结论':'控制並發出結論','并发能力':'併發能力','一并处理':'一併處理','合并报表':'合併報表','与云端核对并合并学习进度':'與雲端核對並合併學習進度',
    '系统合并同名客户':'系統合併同名客户','符合并遵守':'符合並遵守','企业并购买家':'企業併購買家',
    '对外发布前':'對外發佈前','条文采用':'條文採用','意图回避责任':'意圖迴避責任','重大干预和干扰':'重大干預和干擾','题干没有':'題幹沒有',
    '四周内完成':'四週內完成','同一周期':'同一週期','周边和周全':'周邊和周全','30 天后':'30 天後','90天后付款':'90天後付款',
    '舊表格':'舊表格','手表与仪表板':'手錶與儀表板','例外汇总':'例外彙總','外汇报价':'外匯報價','固定制造费用':'固定製造費用','控制造成影响':'控制造成影響','提供制度保障':'提供制度保障',
    '人员编制是否合理':'人員編制是否合理','编制工作底稿':'編製工作底稿','会计人员编制报表':'會計人員編製報表','期后冲回':'期後沖回','冲减收入':'沖減收入',
    '批复审计计划':'批覆審計計劃','往复测量':'往復測量','恢复点目标':'恢復點目標','三只基金和这只股票':'三隻基金和這隻股票','船只到港':'船隻到港','假发销售':'假髮銷售',
    '中签率':'中籤率','流程中签批':'流程中簽批','审核准据':'審核準據','四周环境':'四周環境','联系统计部':'聯繫統計部','巧合并非证据':'巧合並非證據','逐周提交':'逐週提交',
    '计佣订单':'計佣訂單','舍入误差':'捨入誤差','四舍五入':'四捨五入','宿舍入口':'宿舍入口','合作伙伴':'合作夥伴',
    '忽略了解决投诉':'忽略了解決投訴','须先尝试':'須先嘗試','尽快完成':'儘快完成','几乎全部':'幾乎全部','每车里程':'每車里程','须发给全员':'須發給全員',
  }))assert.equal(hk(cn),want);
});

test('No text of the app shows a character that this correction is meant to remove',()=>{
  const files=['index.html',...fs.readdirSync(root).filter(f=>f.endsWith('.js')&&f!=='language.js'),
    ...['content','bank'].flatMap(d=>fs.readdirSync(path.join(root,d)).map(f=>d+'/'+f))];
  const seen=new Set();
  for(const f of files)for(const m of fs.readFileSync(path.join(root,f),'utf8').replace(/「[^」]*」/g,'「」').matchAll(/[\u3400-\u9fff，。、；：“”（）0-9A-Za-z %·—《》]+/g))
    if(/[\u4e00-\u9fff]/.test(m[0]))seen.add(m[0]);
  assert.ok(seen.size>30000);
  const bad=/[^標抽書]籤|[^一]隻|人員編製[、是]|[^員]編制|衝[銷回抵減賬]|計傭|舍入|伙伴|[^頭理]髮|[^手]錶|[蔘鬚嚮箇釦嚐瞭麪](?!包)|沖[突擊]|題乾|幹[預擾]|盡快|傢[^俱]|專傢|繫統|[相就]係統|曆史|[^符組結融整綜聯集配適混場吻契複聚切]合並|統合並|發布|復[核雜審測印算]|[^恢]復制|[^答回反]覆核|未獲準|核準[^確則備]|采[購用]|回避|周期|四周|制造費|製[定度裁]|[^外]匯[總報]|天后|元后|裏程|[广几云发]/;
  // 恢復核心 and 修復審批 are right: the word ends before the second character.
  const right=/[恢修]復[核審測]|控制造|呈報複核|手錶|（天后|天后 /g;
  const found=[];
  for(const s of seen)for(const mode of ['hk','outline']){
    const t=text(s,mode).replace(right,'').replace(/稽核周期|周期(?=性)|^ ?天后 ?$/g,''),m=t.match(bad);
    if(m)found.push(mode+' '+m[0]+' · '+t.slice(Math.max(0,m.index-12),m.index+14));
  }
  assert.deepEqual(found.slice(0,20),[]);
});

test('Full-width letters, digits and signs search like the ordinary ones',()=>{
  assert.equal(fold('７．１'),'7.1');
  assert.equal(fold('ｆｏｌｌｏｗ－ｕｐ'),'follow-up');
  assert.equal(fold('ＣＡＥ　１Ｃ５'),'cae 1c5');
  assert.equal(fold('３０％'),'30%');
  assert.equal(fold('風險，控制'),'风险，控制');
  assert.equal(fold('覆核'),'复核');
  assert.equal(fold('回覆及覆蓋'),'回复及覆盖');
});
