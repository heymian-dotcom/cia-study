// Short paired cases for recall. Separate from test papers and their scoring.
(function(root){
  'use strict';
  const pairs = [
    {"t":["1A1","1A4","1A5","1A6"],"name":["确认与咨询","Assurance and advice"],"cases":[[["董事会要求评价新系统上线控制是否有效。","The board wants a conclusion on release controls."],["按标准取得证据，独立评价并作结论。","Obtain evidence against criteria and provide an independent conclusion."]],[["设计团队请求在上线前讨论备选控制。","Designers ask to discuss alternative controls before release."],["提供意见，由管理层决定采用哪个方案。","Offer advice and leave the control decision to management."]]],"rule":"目的和责任比会议名称更重要。咨询不能接管管理层的批准责任。"},
    {"t":["1A2","1A3","1A7"],"name":["授权与章程","Mandate and charter"],"cases":[[["立法扩大内审可检查的范围。","A statute expands internal audit authority."],["先查法定授权如何改变权限、角色和职责。","Identify how the mandate changes authority, roles and duties."]],[["要将新增权限、服务和汇报线正式记录。","The new authority, services and reporting lines need formal documentation."],["CAE 维护章程，与董事会及高管讨论，由董事会批准。","The CAE updates the charter, discusses it with the board and executives and obtains board approval."]]],"rule":"6.1 与 6.2。既有法定授权仍需在章程中纳入相应规定。"},
    {"t":["1A7","3A4"],"name":["任免与薪酬","Appointment and pay"],"cases":[[["高管拟因一份不利报告辞退 CAE。","Executives want to remove the CAE after an adverse report."],["董事会授权任免，保障直接汇报及免受干预。","The board authorizes appointment and removal and protects direct reporting."]],[["公司正评估 CAE 绩效及薪酬。","The organization is reviewing the CAE’s performance and remuneration."],["董事会向高级管理层提供意见。","The board provides input to senior management."]]],"rule":"7.1 给两种事项不同的治理角色。薪酬最终签批权限另查治理文件。"},
    {"t":["1A7","1A8","1B3"],"name":["临时与持续兼任","Temporary and ongoing roles"],"cases":[[["CAE 临时接管合规职能。","The CAE manages compliance on an interim basis."],["安排移交管理层。任内及其后 12 个月由独立第三方提供相关确认。","Plan the handover. Use independent third-party assurance during the role and for the next 12 months."]],[["合规职责长期归 CAE。","Compliance is an ongoing CAE responsibility."],["在章程记录职责、工作性质和保障。涉及内审时安排替代确认。","Document the work, duties and safeguards in the charter and arrange alternative assurance when audited."]]],"rule":"7.1。两种情况均须讨论独立性影响及保障，持续兼任有自己的安排。"},
    {"t":["1B2","1B3","1A4"],"name":["曾经负责与曾经提供意见","Prior responsibility and advice"],"cases":[[["审计师八个月前负责仓库管理，现在要确认仓库控制。","An auditor managed the warehouse eight months ago and is assigned its assurance review."],["推定客观性受损，另派合适人员。","Presume impairment and assign a suitable alternative auditor."]],[["八个月前内审只主持仓库风险研讨会。","Eight months ago audit only facilitated a warehouse risk workshop."],["CAE 确认咨询性质不会损害客观性，并妥善配备人员。","The CAE assesses the advice for impairment and safeguards objectivity through staffing."]]],"rule":"2.2。若是为自己曾负责的活动提供咨询，须在承接前向请求方披露潜在受损。"},
    {"t":["1A8","1C1","1C6"],"name":["协助风险管理与承担风险","Facilitation and risk ownership"],"cases":[[["业务部门不知道怎样辨识关键风险。","A department needs help identifying key risks."],["内审可引导风险研讨和说明评估方法。","Audit may facilitate workshops and explain assessment methods."]],[["业务要求内审选定应对方案、接受剩余风险。","The department wants audit to select the response and accept residual exposure."],["由有权管理者决定，内审维持独立评估角色。","Authorized management decides. Audit retains an independent assessment role."]]],"rule":"看谁作决定及承担后果。第二线可挑战和监控业务风险，内审提供独立确认。"},
    {"t":["1B1","1B5","1B6"],"name":["说出事实与保护资料","Candor and confidentiality"],"cases":[[["经理要求在给有权治理层的报告中删去重大例外。","A manager asks to omit a material exception from an authorized report."],["保留有依据的重要事实，按职责沟通压力。","Retain substantiated material facts and report the pressure appropriately."]],[["无权查阅的同事要求发给他含个人资料的底稿。","An unauthorized colleague asks for workpapers containing personal data."],["保护资料，先核实授权及法定或职业披露责任。","Protect the records and check authority and disclosure obligations."]]],"rule":"1.1、5.2。职业勇气与保密可以同时做到，先确定资料和接收者。"},
    {"t":["1B4","1B5","2B2"],"name":["能力不足与证据冲突","Competence and skepticism"],"cases":[[["合约估值超出全组专业能力。","The team lacks the expertise to value contracts."],["取得所需能力，例如安排合资格专家。","Secure the necessary competence, for example through a qualified expert."]],[["团队有能力，但估值模型与付款记录冲突。","The team is qualified, but the model contradicts payment records."],["质疑假设，调查差异并寻求可印证的资料。","Challenge assumptions, investigate the conflict and seek corroboration."]]],"rule":"3.1、4.3。识别是能力缺口还是证据可靠性问题，才可选择动作。"},
    {"t":["1C2","1C3","1D3"],"name":["制度存在与实际文化","Formal policy and lived culture"],"cases":[[["要判断举报机制是否设计完整。","Assess the design of a speak-up channel."],["查看匿名渠道、转交权限及反报复流程。","Inspect channel design, escalation rights and protection from retaliation."]],[["要判断员工是否敢用举报机制。","Assess whether staff feel safe using it."],["交叉比较匿名调查、离职记录、个案处理和报复线索。","Compare surveys, exit records, case handling and possible retaliation."]]],"rule":"举报数下降既可能是事件减少，也可能是信任下降。先验证解释。"},
    {"t":["1C4","1C5","3D5"],"name":["固有风险与剩余风险","Inherent and residual risk"],"cases":[[["尚未考虑任何应对，估计可能损失。","Estimate loss before taking responses into account."],["衡量固有风险。","Assess inherent risk."]],[["已确认双重审批实际有效，估计仍可能发生的损失。","Dual approval works. Estimate the loss still possible."],["衡量剩余风险，与可接受界限比较。","Assess residual risk and compare with limits."]]],"rule":"只知道控制写进制度不能证明实际降低了风险。还要检查设计和运行。"},
    {"t":["1C7","1C8","1D4"],"name":["控制设计与执行","Design and operation"],"cases":[[["规则允许同一人建立并批准供应商。","The rule allows a single user to create and approve vendors."],["即使完全遵循仍有冲突，属设计缺陷。","The conflict persists under full compliance, a design deficiency."]],[["规则要求另人批准，抽样发现多人借用同一账号绕过。","The rule requires a second approver, yet staff routinely share accounts."],["先确认运行失效，再查权限设计是否也有缺陷。","Establish the operating failure and examine whether access design also failed."]]],"rule":"问“完全照做能否实现目标”测设计，问“实际是否持续执行”测运行。"},
    {"t":["1D1","1D2","1D5"],"name":["异常与调查结论","Red flags and investigation"],"cases":[[["供应商账户与员工收款账户相同。","A vendor and employee share bank details."],["核对来源、保全线索并按程序评估。","Verify the match, preserve evidence and assess under protocol."]],[["职责获授权，需进一步查明资金流向。","An authorized inquiry needs to establish where funds went."],["由胜任人员依授权取证，保留来源及交接记录。","Use qualified investigators and maintain evidence provenance and custody."]]],"rule":"单个红旗无法证明意图。避免未经核实便指控、通知嫌疑人或擅自扩大权限。"},
    {"t":["1D2","1D3","1D4"],"name":["预防与发现舞弊","Fraud prevention and detection"],"cases":[[["要在付款前阻止重复支付。","Stop duplicates before releasing payment."],["在付款处理时拦截重复发票，例外另批。","Block matching invoice keys at processing with separate exception approval."]],[["要识别上季已支付的疑似重复项目。","Find possible duplicate disbursements already made last quarter."],["比对账户、金额、日期和近似发票号，再调查命中项目。","Match accounts, amounts, dates and similar references and investigate hits."]]],"rule":"看控制起作用的时点。自动程序可能用于预防或发现，取决于是否事前阻挡。"},
    {"t":["2A1","2A6","3B2"],"name":["计划、范围与工作方案","Plan, scope and work program"],"cases":[[["因并购要从职能计划取消一项重大审计。","A merger requires dropping a major audit from the function’s plan."],["与高级管理层和董事会讨论，重大变更须董事会批准。","Discuss with senior management and the board. Obtain board approval for significant changes."]],[["业务目标不变，只调整测试程序。","The objective is unchanged, but test procedures change."],["工作方案在实施前由 CAE 复核批准，任何调整须及时复核批准。","The CAE reviews and approves the work program before use and promptly on any change."]]],"rule":"9.4 管职能计划。13.6 管程序。若改的是业务目标或范围，13.3 规定任何变更均须 CAE 批准，并按 13.1 及时沟通。"},
    {"t":["2A1","2A7","2C2"],"name":["范围边界与限制","Scope boundary and limitation"],"cases":[[["经风险评估，低风险地点不在范围内且不影响目标。","A low-risk site is excluded without affecting objectives."],["清楚界定获批范围及边界。","Clearly state the approved scope and boundaries."]],[["管理层拒绝提供完成目标不可少的一批合同。","Management denies access to contracts needed for the objective."],["与管理层讨论解决，未解决由 CAE 提请董事会。","Seek resolution with management. The CAE takes unresolved limitations to the board."]]],"rule":"13.3、15.1。无法按方案完成必要工作是范围限制，最终确认沟通还要说明其影响。"},
    {"t":["2A2","2B6"],"name":["标准不足与实际偏差","Inadequate criteria and deviation"],"cases":[[["为风险目标设定的指标已过时。","Performance criteria no longer reflect the risk objective."],["与董事会和／或高管讨论确定适当标准。","Discuss appropriate criteria with the board and/or senior management."]],[["指标充分，实测结果低于要求。","The criteria are sound but results fall short."],["记录差异为潜在发现，评价原因、影响及重要性。","Record the gap and evaluate causes, consequences and significance."]]],"rule":"13.4、14.2、14.3。先确认用的是恰当的尺，再解释偏差。"},
    {"t":["2A3","2A5","3B1"],"name":["专题要求的触发","When Topical Requirements apply"],"cases":[[["风险评估把网络安全纳入一项确认业务。","Risk assessment brings cybersecurity into an assurance engagement."],["评估生效要求的逐项适用性，保留证据和排除理由。","Assess each effective requirement and retain evidence and exclusion reasons."]],[["相同主题下仅提供咨询，管理层自行决定应对。","The same topic arises solely in advisory work with management deciding the response."],["建议参考专题要求，并遵循咨询服务的适用准则。","The Topical Requirement is recommended. Follow applicable advisory standards."]]],"rule":"IPPF。计划外请求和执行中才识别的主题也可能适用。仍按风险定计划频次。"},
    {"t":["2A3","2A4"],"name":["恢复时间与数据恢复点","Recovery time and recovery point"],"cases":[[["线上下单最多可以停两小时。","Ordering can be offline for up to two hours."],["恢复服务的目标时长为 RTO。","The target time to restore service is the RTO."]],[["恢复后最多允许缺少十五分钟订单数据。","Restoration may lose up to fifteen minutes of orders."],["允许回溯的数据恢复点为 RPO。","The target recovery point is the RPO."]]],"rule":"两者都用时间表示。一个看恢复需多久，一个看要恢复到哪个时点。备份成功记录仍需恢复演练验证。"},
    {"t":["2A4","2A6","2B1"],"name":["完整性与发生性","Completeness and occurrence"],"cases":[[["怀疑部分出库未入销售账。","Some shipments may never reach the sales journal."],["从连续出库记录追查至销售账。","Trace from dispatch records to the sales journal."]],[["怀疑销售账中含虚构发货。","Recorded sales may include fictitious shipments."],["由已入账销售回查真实发运和收货证明。","Vouch recorded sales to shipping and delivery evidence."]]],"rule":"选择起点时，先找包含潜在遗漏或错误的总体。账上没有的交易无法靠只抽账内记录发现。"},
    {"t":["2A6","2B2","2B5"],"name":["控制测试与金额估计","Testing a control or estimating value"],"cases":[[["要估计有多少采购单缺少授权。","Estimate the proportion of orders missing approval."],["对授权属性进行抽样，关注偏差率。","Sample the approval attribute and evaluate the deviation rate."]],[["要估计采购入账金额高估了多少。","Estimate the monetary overstatement of purchases."],["按金额测试目标选择变量抽样等合适方法。","Choose a suitable monetary estimation method such as variables sampling."]]],"rule":"样本偏差率不能直接当作金额错报率。推断总体时还要考虑抽样风险。"},
    {"t":["2B1","2B2","2B7"],"name":["证据可靠性与充分性","Reliability and sufficiency"],"cases":[[["所有记录来自一份可被任意修改的导出表。","Every record is from an editable export with no integrity checks."],["核验源系统、提取方法和独立印证。","Validate the source, extraction and independent corroboration."]],[["一份可验证的独立回函要支持全年所有地区的结论。","A valid independent confirmation is used for an annual group-wide conclusion."],["评估覆盖范围并补充证据。","Assess coverage and obtain enough evidence for that conclusion."]]],"rule":"14.1。证据来源可信也可能覆盖不够。重做路径、参数和结果要留在底稿。"},
    {"t":["2B3","2B4"],"name":["预测与处方分析","Predictive and prescriptive analysis"],"cases":[[["利用历史数据估计下月哪些订单会延迟。","Estimate which orders will be late next month."],["预测分析，验证模型在新数据上的表现。","Predictive analysis. Check results on new data."]],[["在运力、库存和成本限制下求解最佳发货安排。","Find the best dispatch plan under capacity, stock and cost constraints."],["处方分析，检查目标函数和约束。","Prescriptive analysis. Check objectives and constraints."]]],"rule":"描述分析回答发生了什么。诊断分析探究为何发生。预测估计将来，处方提出可选行动。"},
    {"t":["2B4","2B5"],"name":["指标变化与业务解释","Metric changes and business drivers"],"cases":[[["总人工成本增幅大于预算。","Total labor cost is above budget."],["先按实际产量调整预算，分开数量和费率影响。","Flex the budget to actual output and separate volume and rate effects."]],[["按相同产量与组合比较后，单位人工成本仍偏高。","Unit cost remains high after matching volume and mix."],["核查加班、工资率、返工和产能利用证据。","Investigate overtime, rates, rework and utilization evidence."]]],"rule":"比率识别需要解释的差异。先验证可比性和数据质量，再追查原因。"},
    {"t":["2B6","2B8","3D5"],"name":["个别发现与综合结论","Individual findings and overall conclusion"],"cases":[[["一家分店偶有同一人申请及审批折扣。","One branch has isolated self-approved discounts."],["评价异常的原因、可能性与影响。","Assess causes, likelihood and impact."]],[["多个地点都有同样问题，并使用同一权限模板。","Several sites share the defect and the same access template."],["汇总证据，评价共同根因和整体控制成效。","Aggregate evidence and assess common causes and overall effectiveness."]]],"rule":"14.3 与 14.5。不能只计算发现数量或把评级简单平均。"},
    {"t":["2C1","2C2","2B7"],"name":["督导与分歧","Supervision and disagreement"],"cases":[[["底稿暂时无法支持发现。","The workpapers do not support a finding."],["督导要求补证、修订或移除无依据判断。","The supervisor requires support or correction of unsupported claims."]],[["底稿充分，但业务经理不接受有依据的结论。","Evidence is sound, but the business manager disagrees."],["讨论事实，按程序记录双方立场及理由。","Discuss facts and document both positions and rationale under the methodology."]]],"rule":"12.3、13.1。有效异议可能提供新证据，单纯不赞同不能决定结论。"},
    {"t":["3A1","3A3","3B2"],"name":["战略与计划","Strategy and plan"],"cases":[[["CAE 要说明未来三年如何支持数字转型。","The CAE wants to explain how audit will support a three-year transformation."],["在战略中明确愿景、战略目标和支持举措。","Define the vision, strategic objectives and supporting initiatives in the strategy."]],[["要确定哪些地区本年接受系统迁移审计。","Choose the regions for system migration audits this year."],["以记录在案的风险评估形成具体计划和资源需求。","Use the documented risk assessment to plan specific coverage and resources."]]],"rule":"9.2 定期审视战略。9.4 至少每年评估风险，计划随变化更新。"},
    {"t":["3A2","2A7"],"name":["人数与能力组合","Capacity and skill mix"],"cases":[[["可用总工时比必要工时少 80 小时。","Available time is 80 hours below the work required."],["资源数量不足，考虑补充人手或调整安排。","Address the capacity shortfall with staffing or scheduling changes."]],[["团队工时有余，但无人能复核精算模型。","The team has spare time but lacks actuarial modeling skills."],["解决资源适切性问题，例如取得专家支持。","Address suitability by securing specialist competence."]]],"rule":"10.2。能力和工时都合适，仍要安排到正确任务与时间。"},
    {"t":["3A4","3C1","3C3"],"name":["内部与外部质量评估","Internal and external quality assessments"],"cases":[[["持续监督及定期自评已有结果。","Ongoing monitoring and periodic self-assessment have produced results."],["至少每年向董事会及高级管理层沟通。","Communicate to the board and senior management at least annually."]],[["独立外部评估刚刚结束。","The independent external assessment has just ended."],["完成时报告，董事会直接从评估者收取完整结果。","Report on completion. The board receives complete results directly from the assessor."]]],"rule":"8.3 与 8.4。至少每五年一次是外部评估周期。评估者中至少一人须持有效 CIA。"},
    {"t":["3B1","3B3"],"name":["协调与依赖","Coordination and reliance"],"cases":[[["合规部和内审计划同月到访同一工厂。","Compliance and audit plan visits to the same plant in one month."],["先比较目标、范围、时间和覆盖缺口。","Compare objectives, scope, timing and gaps in coverage."]],[["内审拟直接采用合规部测试并减少本组程序。","Audit intends to use compliance tests to reduce its own work."],["评估提供者和证据，记录依赖依据。","Evaluate the provider and evidence and document the basis for reliance."]]],"rule":"9.5。协调可减少重复，依赖还要证明工作适合。内审结论仍由 CAE 负责。"},
    {"t":["3C1","3C2","3D2"],"name":["单项与整体不遵循","Engagement and function nonconformance"],"cases":[[["某项业务未遵循一项准则。","One engagement did not conform with a Standard."],["最终沟通列明准则、原因及对发现和结论的影响。","Disclose the Standard, reason and effect on findings and conclusions in the final communication."]],[["该问题还影响内审职能整体范围或运作。","The problem also affects overall scope or operation of internal audit."],["CAE 向董事会和高级管理层披露不遵循及其影响。","The CAE discloses nonconformance and effects to the board and senior management."]]],"rule":"15.1 与 12.1。两种影响可能同时存在，需要同时处理相应披露。"},
    {"t":["3C3","3A1"],"name":["工作量与成效","Output and outcome"],"cases":[[["季度内发出二十份报告。","Twenty reports were issued this quarter."],["说明产出数量，需结合资源和计划看效率。","This measures output. Use resources and plans to assess efficiency."]],[["同类高风险差错率从 6% 降至 2%。","Comparable high-risk errors fell from 6% to 2%."],["体现潜在成效，需核实口径及其他影响因素。","This indicates a possible outcome. Validate the basis and other drivers."]]],"rule":"12.2。使用平衡指标，可降低为追求报告数而回避复杂审计的动机。"},
    {"t":["3D1","3D2","3D4"],"name":["发布前与发布后","Before and after issue"],"cases":[[["报告发布前，管理层已经完成部分修正。","Management finishes some corrections before the report is issued."],["说明已知行动及核查状态，保留相关发现。","Acknowledge the actions and verification status and retain relevant findings."]],[["发布后发现重大遗漏会影响原收件人判断。","After issue, a significant omission affects recipients’ decisions."],["CAE 及时向所有原收件人发出更正资料。","The CAE promptly corrects the information for all original recipients."]]],"rule":"15.1 处理已知的管理层行动。11.4 处理已发最终沟通中的重大错误或遗漏。"},
    {"t":["3D3","3D7"],"name":["不同意建议与措施无效","Alternative action and failed action"],"cases":[[["管理层采用成本较低的不同措施，证据显示风险受控。","Management uses a less costly alternative that demonstrably controls exposure."],["核实效果、记录替代方案，按方法更新状态。","Verify the outcome, record the alternative and update status under the methodology."]],[["完成培训，但未授权付款仍可发生，风险未下降。","Training was delivered but unauthorized payments remain possible and risk persists."],["说明验证结果并继续跟进实质未解决的风险。","Report the verification result and follow up the unresolved exposure."]]],"rule":"14.4 与 15.2。目标是解决差异、控制风险和改进流程，措施的名称并不决定效果。"},
    {"t":["3D5","3D6","3D8"],"name":["逾期与接受超限风险","Delay and acceptance above tolerance"],"cases":[[["首次逾期，尚未了解原因或现有控制。","A deadline passes. The reason and current controls are unknown."],["取得并记录管理层解释，与 CAE 讨论。","Obtain and document management’s explanation and discuss with the CAE."]],[["CAE 已判定接受超限风险并与高管讨论，但仍未解决。","The CAE identified excessive acceptance and senior management discussions did not resolve it."],["由 CAE 提请董事会处理。","The CAE escalates to the board."]]],"rule":"15.2 先核实实际暴露。11.5 下认定超限后先与高管讨论，仍未解决再升级。"},
    {"t":["3D1","3D4","3B3"],"name":["沟通对象与外部提供","Distribution and external release"],"cases":[[["要决定哪些内部人员接收最终报告。","Choose internal recipients for the final report."],["分发给能确保结果获适当考虑的各方，遵守保密要求。","Distribute to those able to ensure due consideration, respecting confidentiality."]],[["外部合作方请求整份报告。","An external partner requests the entire report."],["核查法规和授权，按需向法律顾问或高管征询意见。","Check legal restrictions and authority and seek advice from counsel or executives as required."]]],"rule":"11.3、5.2。已参与审计或提供资料，未必有权获得完整报告。"},
  ];

  // Keep the problem, exact result, substitution and interpretation together.
  // Answers use the units shown next to the field, rounded only at the end.
  const exercises = [
    ['2B5','毛利率','Gross margin',pick=>{
      const sales=pick(6,18)*10000, cost=pick(21,52)*1000;
      return [`净销售额 ${sales}，销售成本 ${cost}。毛利率是多少？`,
        `Net sales are ${sales} and cost of sales is ${cost}. What is the gross margin?`,
        (sales-cost)/sales*100,'%',`(${sales} − ${cost}) ÷ ${sales} × 100`,'毛利以净销售额为分母。以销售成本为分母算的是成本加成率。'];
    }],
    ['2B5','百分比与百分点','Percentage points',pick=>{
      const margin=pick(23,47),diff=pick(2,9),sales=pick(8,20)*1000,cost=sales*(100-margin+diff)/100;
      return [`上季毛利率 ${margin}%。本季净销售额 ${sales}，销售成本 ${cost}。毛利率下降了几个百分点？`,
        `Last quarter’s gross margin was ${margin}%. Net sales this quarter are ${sales} and cost of sales is ${cost}. By how many percentage points did the margin decline?`,
        diff,'百分点 / pp',`${margin} − (${sales} − ${cost}) ÷ ${sales} × 100`,'两个比率直接相减得到百分点。相对降幅还要除以上期毛利率。'];
    }],
    ['2B5','存货周转天数','Inventory days',pick=>{
      const start=pick(30,65)*1000,end=pick(55,90)*1000,cost=pick(29,60)*10000;
      return [`期初存货 ${start}，期末 ${end}，全年销售成本 ${cost}。按平均存货及 365 天计算周转天数。`,
        `Opening inventory is ${start}, closing inventory ${end} and annual cost of sales ${cost}. Use average inventory and a 365-day year. Find inventory days.`,
        (start+end)/2/cost*365,'天 / days',`(${start} + ${end}) ÷ 2 ÷ ${cost} × 365`,'分母与存货采用相同成本口径。天数上升时，可进一步核查积压、季节性和产品组合。'];
    }],
    ['2B5','应收账款周转天数','Collection period',pick=>{
      const ar=pick(12,30)*1000,credit=pick(18,34)*10000,cash=pick(2,8)*10000;
      return [`年赊销净额 ${credit}，现金销售 ${cash}，平均应收账款 ${ar}。按 360 天算平均收账期。`,
        `Annual net credit sales are ${credit}, cash sales ${cash} and average trade receivables ${ar}. Use a 360-day year. Find the average collection period.`,
        ar/credit*360,'天 / days',`${ar} ÷ ${credit} × 360`,'使用赊销净额。现金销售不会产生这笔应收账款。'];
    }],
    ['2B5','速动比率','Quick ratio',pick=>{
      const cash=pick(4,18)*1000,ar=pick(12,38)*1000,inv=pick(16,44)*1000,prep=pick(1,4)*1000,liab=pick(15,42)*1000;
      return [`流动资产仅有现金 ${cash}、应收账款净额 ${ar}、存货 ${inv}、预付款 ${prep}，流动负债 ${liab}。求速动比率。`,
        `Current assets consist of cash ${cash}, net receivables ${ar}, inventory ${inv} and prepayments ${prep}. Current liabilities are ${liab}. Find the quick ratio.`,
        (cash+ar)/liab,'倍 / ×',`(${cash} + ${ar}) ÷ ${liab}`,'速动资产剔除存货与预付款。流动比率则计入全部流动资产。'];
    }],
    ['2B5','加权偏差率','Combined exception rate',pick=>{
      const x=pick(10,18)*10,y=pick(40,90)*10,a=pick(4,13),b=pick(4,9);
      return [`同一控制在甲组共 ${x} 笔中有 ${a} 笔例外，乙组 ${y} 笔中有 ${b} 笔例外。两组均全查且互不重叠，合计偏差率是多少？`,
        `All ${x} items in group A and ${y} in group B were tested against the same control. There were ${a} and ${b} exceptions respectively, with no overlap. What is the overall rate?`,
        (a+b)/(x+y)*100,'%',`(${a} + ${b}) ÷ (${x} + ${y}) × 100`,'分组规模不同，不能简单平均百分比。若只是分层抽样，则还要考虑总体权重。'];
    }],
    ['2B5','弹性预算差异','Flexible budget variance',pick=>{
      const plan=pick(8,16)*100,actual=plan+pick(1,6)*100,rate=pick(8,24),fixed=pick(5,20)*1000,over=pick(5,27)*100,total=fixed+actual*rate+over;
      return [`预算产量 ${plan} 件，每件预算变动成本 ${rate}，固定成本 ${fixed}。实际产量 ${actual} 件，总成本 ${total}。实际成本高于弹性预算多少？`,
        `Planned volume is ${plan} units with variable cost of ${rate} per unit and total fixed costs of ${fixed}. Actual volume is ${actual} and cost ${total}. By how much was actual cost above the flexible budget?`,
        over,'金额 / amount',`${total} − (${fixed} + ${actual} × ${rate})`,'弹性预算按实际产量调整变动成本。在相关范围内，固定成本保持不变。'];
    }],
    ['2A3','盈亏平衡点','Break-even volume',pick=>{
      const rate=pick(15,64),v=pick(14,80),p=v+rate,f=pick(7,55)*1000+pick(1,9);
      return [`单价 ${p}，单位变动成本 ${v}，固定成本 ${f}。至少要售出多少整件才不亏损？`,
        `Unit price is ${p}, variable cost per unit ${v}, and fixed costs ${f}. How many whole units must be sold to avoid a loss?`,
        Math.ceil(f/rate),'件 / units',`${f} ÷ (${p} − ${v}) ↑`,'每件贡献毛益等于售价减变动成本。题目要求最少整件数，有余数就向上取整。'];
    }],
    ['2A3','直线折旧','Straight-line depreciation',pick=>{
      const cost=pick(10,38)*12000,res=pick(1,8)*1200,months=pick(2,11),life=pick(3,10);
      return [`设备成本 ${cost}，预计残值 ${res}，使用年限 ${life} 年。本期可供使用 ${months} 整月，按月直线法应计折旧多少？`,
        `Equipment costs ${cost}, residual value is ${res} and useful life is ${life} years. It was available for ${months} full months this period. Find monthly prorated straight-line depreciation for this period.`,
        (cost-res)/life*months/12,'金额 / amount',`(${cost} − ${res}) ÷ ${life} × ${months} ÷ 12`,'先扣除残值，再处理年限与本期可用月数。不要把全年折旧直接当本期费用。'];
    }],
    ['2A4','关键路径','Critical path',pick=>{
      const a=pick(2,5),b=pick(3,10),c=pick(2,7),d=pick(2,6),e=pick(1,4);
      return [`A 用 ${a} 天。A 后 B（${b} 天）与 C（${c} 天）同时开始，C 完成后做 D（${d} 天）。B 与 D 均完成才可做 E（${e} 天）。最短总工期是多少？`,
        `A takes ${a} days. B (${b}) and C (${c}) then start together. D (${d}) follows C. E (${e}) starts after both B and D. Find the earliest completion in days.`,
        a+Math.max(b,c+d)+e,'天 / days',`${a} + max(${b}, ${c} + ${d}) + ${e}`,'并行分支取较长的一条，再加上共同的前置和收尾活动。'];
    }],
    ['2A6','系统抽样','Systematic sampling',pick=>{
      const step=pick(14,50),n=pick(4,18)*10,start=pick(2,step-1),j=pick(4,21),size=step*n;
      return [`为 ${size} 笔交易做等距系统抽样，选取 ${n} 笔，第一笔是第 ${start} 号。第 ${j} 个样本的交易编号是多少？编号从 1 开始。`,
        `Take a systematic sample of ${n} from ${size} transactions numbered from 1. The first selection is ${start}. Which transaction is selection number ${j}?`,
        start+(j-1)*step,'编号 / ID',`${start} + (${j} − 1) × (${size} ÷ ${n})`,'首笔已经选取，第 n 笔只跨 n−1 个间距。抽样前还需评估总体是否存在相同周期。'];
    }],
    ['2A7','可用工时','Available engagement hours',pick=>{
      const staff=pick(3,7),days=pick(6,14),training=pick(2,8),other=pick(3,8)*2;
      return [`${staff} 人各工作 ${days} 天，每天 8 小时。每人另有 ${training} 小时培训，全组另需 ${other} 小时行政工作。两者均占用工时，可用于本业务多少小时？`,
        `${staff} auditors each have ${days} eight-hour days. Each needs ${training} training hours. Administration needs another ${other} hours across the whole team. How many hours remain for this engagement?`,
        staff*(days*8-training)-other,'小时 / hours',`${staff} × (${days} × 8 − ${training}) − ${other}`,'区分每个人的时间和整个小组共用的总时间。可用时间足够仍须核查技能是否匹配。'];
    }],
    ['3C3','覆盖率与达成率','Risk coverage',pick=>{
      const total=pick(40,75),plan=pick(25,39),actual=pick(14,24);
      return [`高风险单位共 ${total} 个，本年计划审计其中 ${plan} 个，已完成 ${actual} 个，均不重复。本年至今实际覆盖全体高风险单位的百分比是多少？`,
        `Of ${total} high-risk units, ${plan} are on this year’s plan and ${actual} distinct units have been audited. What percentage of all high-risk units has actually been covered this year?`,
        actual/total*100,'%',`${actual} ÷ ${total} × 100`,'分母是全部高风险单位。换成计划内单位，会变成计划的完成率。'];
    }],
    ['3D5','预期剩余损失','Expected residual loss',pick=>{
      const prob=pick(2,8)*5,impact=pick(3,17)*10000,cut=pick(2,8)*10;
      return [`某风险一年内最多发生一次，原概率 ${prob}%，损失 ${impact}。经验证控制将发生概率相对降低 ${cut}%，损失程度不变。求年预期剩余损失。`,
        `A risk can occur at most once a year. Initial probability is ${prob}% and impact is ${impact}. A tested control reduces probability by ${cut}% relative to its original value without changing impact. What is the expected annual residual loss?`,
        impact*prob*(100-cut)/10000,'金额 / amount',`${impact} × ${prob}% × (1 − ${cut}%)`,'把相对降幅乘到原概率。此处使用题设的预期损失模型，实务还须考虑极端损失与风险偏好。'];
    }],
    ['3A2','预算使用预测','Budget forecast',pick=>{
      const months=pick(3,9),rate=pick(8,15)*1000,once=pick(3,8)*1000,spent=months*rate+once;
      return [`前 ${months} 个月支出 ${spent}，含已付一次性评估费 ${once}，其他支出每月相同。若其后经常性支出不变，全年支出预计多少？`,
        `Spending over ${months} months is ${spent}, including a one-time assessment fee of ${once}. If other monthly spending stays constant, forecast total annual cost.`,
        rate*12+once,'金额 / amount',`(${spent} − ${once}) ÷ ${months} × 12 + ${once}`,'先剔除单次费用，推算每月经常成本。全年只计一次评估费。'];
    }]
  ];

  function make(index,random=Math.random){
    const [topic,zh,en,build]=exercises[index];
    const pick=(min,max)=>min+Math.floor(random()*(max+1-min));
    const [askZh,askEn,value,units,formula,tip]=build(pick);
    const answer=Math.round((value+1e-9)*100)/100;
    return {index,topic,title:[zh,en],stem:[askZh,askEn],answer,units,formula,tip};
  }
  function number(text,unit){
    const clean=text.normalize('NFKC').trim().replace(unit==='%'?/%$/u:/^$/u,'').trim();
    if(!/^(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d+)?$/u.test(clean))return null;
    const n=Number(clean.replaceAll(',',''));
    return Number.isFinite(n) ? n : null;
  }
  function matches(text,row){
    const n=number(text,row.units);
    if(n==null)return null;
    return Math.abs(n-row.answer)<1e-8 || Math.round((n+1e-9)*100)/100===row.answer;
  }
  const path=(part,tab='case',tid='')=>'#/learn/guide?part='+part+'&tab='+tab+(tid?'&topic='+tid:'');
  function links(t){
    const en=window.CIA?.state.settings.lang==='en';
    return `<div class="row lab-links">
      <a class="btn sm" href="${path(t.part,'case',t.id)}">${en?'Compare concepts':'易混考点对照'}</a>
      ${StudyTerms.has(t.id)?`<a class="btn sm" href="${path(t.part,'terms',t.id)}">${en?'Syllabus terms':'本节考纲用词'}</a>`:''}
      ${StudyTopical.topics.some(r=>r.anchors.some(id=>id.slice(0,3)===t.id))?
        `<a class="btn sm" href="${StudyTopical.path(t.part)}">${en?'Topical practice':'专题判断练习'}</a>`:''}
      ${exercises.some(x=>x[0]===t.id)?`<a class="btn sm" href="${path(t.part,'calc',t.id)}">${en?'Calculation practice':'换数练习'}</a>`:''}
    </div>`;
  }
  const memory={item:null, response:'', submitted:false, correct:0, total:0, active:-1, target:null};
  function render(C,el,params){
    const part=[1,2,3].includes(+params.get('part')) ? +params.get('part') : StudyCoach.focus(C);
    const calc=params.get('tab')==='calc';
    const topical=params.get('tab')==='topical';
    const terms=params.get('tab')==='terms';
    const tid=C.TOPICS.find(t=>t.id===params.get('topic')&&t.part===part)?.id||'';
    const esc=C.esc;
    const bi=([zh,en])=>(C.state.settings.lang!=='en'?esc(zh):'')+
      (C.state.settings.lang!=='zh'?`<span class="lab-en" lang="en">${esc(en)}</span>`:'');
    const items=pairs.filter(row=>row.t.some(id=>+id[0]===part)&&(!tid||row.t.includes(tid)));
    el.innerHTML=`<div class="lesson lab fade-in">
      ${C.studyReturnLink?.() || ''}
      <div class="crumb"><a href="#/learn?part=${part}">大纲精讲</a> / 专项训练</div>
      <div class="page-head"><div><h1>${terms?'繁体考纲用词':topical?'专题要求':calc?'计算练习':'易混考点对照'}</h1>
        <p>${terms?'粗体保留 IIA 繁体考纲原词，旁边列出常用译法和对应英文。可按考纲编号、繁简中文或英文搜索，再练相关细项。':topical?'每个专题有三个两选一判断，看看哪些证据最能回答问题。模拟考试另用四选一题。':calc?'先列式再输入答案。每次换数字重做，保留两位小数即可。':'两种相似情境，先想清楚下一步，再展开对照。练习不占用模考题。'}</p>
      </div><div class="row">
        <a class="btn sm ${calc||topical||terms?'':'primary'}" href="${path(part)}">情境对照</a>
        <a class="btn sm ${calc?'primary':''}" href="${path(part,'calc')}">计算练习</a>
        <a class="btn sm ${topical?'primary':''}" href="${StudyTopical.path(part)}">专题要求</a>
        <a class="btn sm ${terms?'primary':''}" href="${path(part,'terms')}">考纲用词</a>
      </div></div>
      <section id="lab-content"></section>
    </div>`;
    const panel=el.querySelector('#lab-content');
    if(terms)return StudyTerms.render(C,panel,part,tid);
    if(topical)return StudyTopical.render(C,panel,part,params,bi);
    if(!calc){
      panel.innerHTML=`<div class="row between" style="margin-bottom:16px">
        <div class="seg">${[1,2,3].map(p=>`<a class="btn sm ${p===part?'primary':''}" href="${path(p)}">Part ${p}</a>`).join('')}</div>
        <input class="search-input" id="case-filter" type="search" aria-label="搜索对照情境" placeholder="考点、准则号或英文术语">
        ${tid?`<a class="btn sm" href="${path(part)}">${tid} × 查看全科</a>`:''}
      </div><div id="pair-list"></div>`;
      const place=panel.querySelector('#pair-list');
      const update=raw=>{
        const tokens=StudyLanguage.query(raw).split(/\s+/);
        const rows=items.filter(x=>tokens.every(tok=>JSON.stringify(x).toLowerCase().includes(tok)));
        place.innerHTML=rows.map((r,i)=>`<section class="card pair">
          <h3><span class="eyebrow">${String(i+1).padStart(2,'0')}</span> ${bi(r.name)}</h3>
          <div class="pair-grid">${r.cases.map(([ask],j)=>`<div><b>${j?'B':'A'}</b><div>${bi(ask)}</div></div>`).join('')}</div>
          <details class="method"><summary>对照处理方法</summary>
            <div class="pair-grid answers">${r.cases.map(([,act],j)=>`<div><b>${j?'B':'A'}</b><div>${bi(act)}</div></div>`).join('')}</div>
            <p>${esc(r.rule)}</p>
            <div class="row">${r.t.map(id=>`<a class="btn sm" href="#/learn/${id}">${id} 精讲</a>`).join('')}
              <a class="btn sm primary" href="#/practice?mode=drill&part=${part}&target=${r.t.filter(id=>+id[0]===part).join(',')}">练同类题</a></div>
          </details></section>`).join('')||'<p class="muted" role="status">此范围没有匹配的对照。试试其他关键词或切换科目。</p>';
      };
      update('');
      panel.querySelector('#case-filter').oninput=e=>update(e.target.value);
      return;
    }
    const m=memory;
    function begin(keep=false){
      const index=m.active<0?keep&&m.item?m.item.index:Math.floor(Math.random()*exercises.length):m.active;
      const old=m.item?.stem[0];
      for(let i=0;i<8;i++){
        m.item=make(index);
        if (m.item.stem[0]!==old) break;
      }
      m.response=''; m.submitted=false;
    }
    if(!m.item||m.target!==tid){
      m.target=tid;
      m.active=exercises.findIndex(x=>x[0]===tid);
      begin();
    }
    panel.innerHTML=`<section class="card">
      <div class="row between">
        <label for="lab-type">计算类型</label>
        <select id="lab-type">
          <option value="-1">全部 ${exercises.length} 类 · 随机</option>
          ${exercises.map(([id,zh,en],i)=>`<option value="${i}" ${m.active===i?'selected':''}>${id} · ${esc(C.state.settings.lang==='en'?en:zh)}</option>`).join('')}
        </select>
      </div>
      <div id="lab-task"></div>
    </section>
    <p class="faint">本页只统计本次打开软件后已提交的计算练习，重开即重置，不计入题库或模考成绩。</p>`;
    function problem(){
      const q=m.item,ok=matches(m.response,q);
      const task=panel.querySelector('#lab-task');
      task.innerHTML=`<div class="row between lab-summary"><b>${q.topic} · ${bi(q.title)}</b><span class="badge">本次答对 ${m.correct} / ${m.total}</span></div>
        <p class="lab-stem">${bi(q.stem)}</p>
        <form id="lab-form" class="row">
          <input id="lab-value" type="text" inputmode="decimal" autocomplete="off" placeholder="输入数值" aria-label="答案" value="${esc(m.response)}" required ${m.submitted?'readonly':''} maxlength="30">
          <span>${esc(q.units)}</span>
          ${m.submitted?'':'<button class="btn primary" type="submit">检查答案</button>'}
        </form>
        <div id="lab-error" role="status"></div>
        ${m.submitted?`<div class="lab-result" role="status">
          <strong class="badge ${ok?'ok':'bad'}">${ok?'正确':'再核对一下'}</strong>
          <p><b>${esc(q.formula)} ≈ ${q.answer} ${esc(q.units)}</b></p>
          <p>${esc(q.tip)}</p>
          <div class="row"><button class="btn primary" id="lab-retry">换数字重做</button>
          ${m.active<0?'<button class="btn" id="lab-next">随机下一题</button>':''}
          <a href="#/learn/${q.topic}" class="btn">回看精讲</a></div>
        </div>`:'<p class="faint">百分比直接填百分数的数值，例如 12.5% 输入 12.5。</p>'}`;
      const field=task.querySelector('#lab-value');
      field.oninput=()=>{if(!m.submitted)m.response=field.value;};
      task.querySelector('#lab-form').onsubmit=e=>{
        e.preventDefault();
        if (m.submitted)return;
        m.response=field.value;
        const valid=matches(m.response,q);
        if(valid==null){task.querySelector('#lab-error').textContent='请输入有效的非负数字，检查小数点与千位分隔符。';field.focus();return;}
        m.submitted=true;
        m.total++;
        if(valid)m.correct++;
        problem();
        task.querySelector('#lab-retry').focus({preventScroll:true});
      };
      for(const id of ['lab-retry','lab-next']){
        const b=task.querySelector('#'+id);
        if(b)b.onclick=()=>{begin(id==='lab-retry');problem();task.querySelector('#lab-value').focus();};
      }
    }
    panel.querySelector('#lab-type').onchange=e=>{m.active=+e.target.value;begin();problem();};
    problem();
  }
  const api={pairs,exercises,make,matches,path,links,render};
  if(typeof module!=='undefined')module.exports=api;
  else root.StudyGuide=api;
})(globalThis);
