"""Verified bilingual vocabulary and an opt-in practice presentation.
Only complete phrases change in questions. In particular, the verbs 确认 and 接受
and the general nouns 业务 and 目标 have different meanings in other contexts.
"""
import re
from opencc import OpenCC

# Longer phrases take precedence. The output remains our own wording, not IIA test copy.
WORDING={
    '全球内部审计准则':'全球內部稽核準則',
    '内部审计师':'內部稽核人員','内部审计人员':'內部稽核人員','内部审计职能':'內部稽核職能',
    '内部审计章程':'內部稽核規程','内审章程':'內部稽核規程','审计章程':'稽核規程',
    '内部审计授权':'內部稽核權責','内审授权':'內部稽核權責','审计授权':'稽核權責',
    '首席审计执行官':'稽核長','高级管理层':'管理高層','高级管理人员':'高階管理人員',
    '内部审计业务':'內部稽核專案','审计业务':'稽核專案','审计项目':'稽核專案',
    '内部审计':'內部稽核','外部审计':'外部審計','审计师':'稽核人員','审计员':'稽核人員',
    '内部审计战略':'內部稽核策略','内审战略':'內部稽核策略','审计战略':'稽核策略',
    '内部审计计划':'內部稽核計畫','审计计划':'稽核計畫','内审计划':'內部稽核計畫',
    '内审职能':'內部稽核職能','内审部门':'內部稽核部門','内审人员':'內部稽核人員',
    '内审团队':'內部稽核團隊','内审':'內部稽核','审计总体':'稽核體系','审计周期':'稽核周期',
    '审计工作底稿':'稽核工作底稿','审计报告':'稽核報告','审计小组':'稽核小組','审计团队':'稽核團隊',
    '审计范围限制':'查核範圍限制','审计程序':'稽核程序','审计委员会':'審計委員會',
    '审计组':'稽核小組','审计目标':'稽核目標','审计证据':'稽核證據','审计经理':'稽核經理',
    '审计发现':'稽核發現','审计结论':'稽核結論','审计督导':'稽核督導',
    '确认服务提供者':'確信服務提供者','确认提供者':'確信服務提供者','确认提供方':'確信服務提供者',
    '确认服务':'確信服務','确认业务':'確信專案','确认审计':'確信專案','确认结论':'確信結論',
    '提供确认':'提供確信','合理保证':'合理確信','有限保证':'有限確信','确认和咨询':'確信和諮詢',
    '确认与咨询':'確信與諮詢','确认及咨询':'確信及諮詢','咨询服务':'諮詢服務','咨询业务':'諮詢專案',
    '三道线模型':'三道模型','利益相关者':'利害關係人','利益相关方':'利害關係人',
    '应有的职业审慎':'專業上應有之注意','职业审慎':'專業上應有之注意',
    '职业怀疑态度':'專業上應有之懷疑','职业怀疑':'專業上應有之懷疑','职业勇气':'專業勇氣',
    '持续职业发展':'持續專業發展','熟悉度偏见':'熟悉度偏誤','自我复核偏差':'自我評估偏誤',
    '批判性思维':'批判性思考','披露':'揭露','信息安全':'資訊安全','信息技术':'資訊科技',
    '信息所有权':'資訊擁有權','数据隐私':'資料隱私','保密性':'機密性','外包':'委外',
    '风险偏好':'風險胃納','风险容忍度':'風險容忍程度','风险管理框架':'風險管理架構',
    '合规风险':'遵循風險','战略风险':'策略風險','运营风险':'營運風險',
    '内部控制框架':'內部控制架構','职责分离':'權責分立',
    '检查性控制':'偵測性控制','侦察性控制':'偵測性控制','侦查性控制':'偵測性控制',
    '发现性控制':'偵測性控制','纠正性控制':'矯正性控制','举报热线':'吹哨者專線',
    '舞弊警号':'紅旗警訊','舞弊红旗':'舞弊紅旗警訊','专题要求':'主題要求',
    '业务目标和范围':'專案目標和範圍','业务目标与范围':'專案目標與範圍','业务工作方案':'專案工作程式',
    '审计工作方案':'稽核工作程式','业务督导人员':'專案督導主管','业务督导':'專案督導',
    '业务结论':'專案結論','业务发现':'專案發現','评价标准':'評估標準','评价准据':'評估標準',
    '被审查活动':'受查活動','被审计活动':'受查活動','被审计单位':'受查單位','网络安全':'網路安全',
    '业务连续性':'營運持續','业务影响分析':'營運衝擊分析','灾难恢复':'災害復原',
    '远程审计':'遠端稽核','敏捷审计':'敏捷式稽核','整合审计':'整合式稽核',
    '运行有效性':'作業有效性','穿行测试':'走穿測試','检查清单':'檢核表',
    '人工智能':'人工智慧','仪表盘':'儀表板','异常检测':'異常偵測','文本分析':'文字分析',
    '嵌入式审计模块':'嵌入式稽核模組','分析性复核':'分析性複核',
    '质量保证与改进程序':'品質確信與改進計畫','质量保证和改进程序':'品質確信與改進計畫',
    '外部质量评估':'外部品質評估','内部质量评估':'內部品質評估',
    '外部质量评价':'外部品質評估','内部质量评价':'內部品質評估','质量评估':'品質評估',
    '最终业务沟通':'專案結果的最終溝通','结束会议':'結案會議','行动计划':'行動計畫',
    '评级量表':'評等量表','风险接受':'風險承受','升级报告':'向上呈報','后续跟进':'後續追蹤'
}
matcher=re.compile('|'.join(map(re.escape,sorted(WORDING,key=len,reverse=True))))
def guide_text(text,hk):
    # Convert the gaps only, preserving Taiwan orthography of the syllabus expressions.
    out=[]
    cursor=0
    for m in matcher.finditer(text):
        out.append(hk(text[cursor:m.start()]))
        out.append(WORDING[m.group(0)])
        cursor=m.end()
    out.append(hk(text[cursor:]))
    return ''.join(out)

def glossary(entries,topics,hk):
    simple=OpenCC('t2s')
    result=[]
    linked=set()
    for where,fields in entries:
        ids,source,local,official,en,extra=fields
        part,page=map(int,source.split('.'))
        assert part in {1,2,3} and page in range(1,[0,11,9,10][part]),where
        ids=ids.split()
        assert set(ids)<=set(topics) and ids,where
        linked.update(ids)
        keywords=set()
        for word in [local,official,en,*extra.split(',')]:
            assert word.strip(),where
            keywords.update((word,hk(word),simple.convert(word)))
        result.append(dict(ids=ids,part=part,page=page,local=local,trad=hk(local),official=official,
                           en=en,keys=sorted(keywords)))
    assert linked==set(topics), 'Unlinked study topic'
    return result

def extend(page,source,guide,hk):
    # Don't run this data through s2hk: search keys include both scripts by design.
    page['glossary']=guide
    visited=set()
    for q,original in zip(page['questions'],source['questions']):
        assert q['id']==original['id']
        phrases=[original['stemZh'],*[v['zh'] for v in original['options']]]
        forms=[guide_text(s,hk) for s in phrases]
        displayed=[q['stemZh'],*[v['zh'] for v in q['options']]]
        assert forms[0] not in visited and len(set(forms[1:]))==4,(q['id'],forms)
        visited.add(forms[0])
        if forms!=displayed:q['guide']=[v if v!=displayed[i] else '' for i,v in enumerate(forms)]
    return page
