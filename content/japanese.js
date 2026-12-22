// Japanese for a reader who works in Japan. Sources are never mixed:
//   terms, extra  words of the IIA's Japanese outlines (2025) and of the Japanese Global
//                 Internal Audit Standards. "at" is where the word stands: empty = the
//                 outline item itself, another item, or gNN = page NN of the Standards PDF.
//                 * = put together from the outline's wording, so no source is named.
//   standards...  official Japanese titles with their page.
//   work, talk    words and sentences of Japanese companies and of the exam office in Japan.
//                 They are not in the CIA syllabus. Checked on 2026-12-22.
// terms:  item | English | Japanese | reading | at | note | Chinese, if not that of terms.js
// extra:  item | English | Chinese | Japanese | reading | at | note
// work:   group | English | Chinese | Japanese | reading | note | what to watch | source
// talk:   Japanese | reading | Chinese | situation
// Notes are Simplified Chinese. Inside them 「」 always holds Japanese, and all Japanese
// stands inside 「」, because Japanese must never pass through the Chinese script converter.
(function(root){
root.CIA_JA={
terms:`
1A1a|Internal auditing|内部監査|ないぶかんさ
1A1a|Internal audit function|内部監査部門|ないぶかんさぶもん
1A1b|Global Internal Audit Standards|グローバル内部監査基準|グローバルないぶかんさきじゅん|1A1
1A2a|Internal audit mandate|内部監査への負託事項|ないぶかんさへのふたくじこう|1A2|「負託」指受人托付。内容包括权限、角色和职责。
1A2b|Chief audit executive (CAE)|内部監査部門長|ないぶかんさぶもんちょう||首席审计执行官的官方译名。实际职称各公司不同，例如「内部監査室長」。
1A2c|Senior management|最高経営者|さいこうけいえいしゃ||对应准则的 senior management，指含 CEO 的最高管理层，不止一人。一般管理层叫「経営管理者」。
1A3a|Internal audit charter|内部監査基本規程|ないぶかんさきほんきてい|1A3|准则日文版用它译 charter。「規程」指公司内部的规则文件。
1A4a|Assurance services|アシュアランス業務|アシュアランスぎょうむ||直接用片假名。会计师的鉴证业务写作「保証業務」。
1A4b|Limited assurance|限定的なアシュアランス|げんていてきなアシュアランス||会计师业务中写作「限定的保証」，用于「レビュー」等业务。审计提供的是「合理的保証」。
1A4b|Reasonable assurance|合理的なアシュアランス|ごうりてきなアシュアランス||会计师审计中写作「合理的保証」。
1A4c|Advisory services|アドバイザリー業務|アドバイザリーぎょうむ||准则词汇表注明，也叫「コンサルティング業務」。
1A5b|Contract compliance audit|契約遵守監査|けいやくじゅんしゅかんさ
1A5c|Information security|情報セキュリティ|じょうほうセキュリティ|2A3c
1A5d|Performance and quality audits|パフォーマンスの監査と品質の監査|パフォーマンスのかんさとひんしつのかんさ
1A5d|Quality audit|品質の監査|ひんしつのかんさ
1A5e|Regulatory compliance audit|規制遵守監査|きせいじゅんしゅかんさ
1A6a|Internal auditor|内部監査人|ないぶかんさにん
1A6c|Due diligence|デュー・ディリジェンス|||口头常简称 DD 或「デューデリ」。
1A6d|Data privacy|データ・プライバシー
1A6e|Benchmarking|ベンチマーキング
1A6g|Process mapping|プロセス・マッピング
1A7c|Independence|独立性|どくりつせい
1A7e|Scope limitation|監査範囲の制約|かんさはんいのせいやく
1A8a|Three Lines Model|3ラインモデル|スリーラインモデル
1A8c|Safeguards|防御措置|ぼうぎょそち||这里指保护独立性和客观性的安排。
1B1a|Integrity|誠実性|せいじつせい|1B1
1B1a|Professional courage|専門職としての勇気|せんもんしょくとしてのゆうき
1B2a|Self-review bias|自己評価のバイアス|じこひょうかのバイアス
1B2a|Familiarity bias|親近性バイアス|しんきんせいバイアス
1B2a|Audit engagement|個々の内部監査業務|ここのないぶかんさぎょうむ||engagement 的官方译名，指单项审计任务。日常多直接说「監査」。
1B2b|Conflict of interest|利益相反|りえきそうはん
1B2b|Impairment to objectivity|客観性に対する侵害|きゃっかんせいにたいするしんがい|g24
1B3b|Outsourcing|アウトソーシング||g13
1B3c|Disclosure|開示|かいじ
1B4b|Critical thinking|批判的思考|ひはんてきしこう
1B4h|Continuing professional development (CPD)|継続的な専門的能力開発|けいぞくてきなせんもんてきのうりょくかいはつ
1B5c|Due professional care|専門職としての正当な注意|せんもんしょくとしてのせいとうなちゅうい||会计师审计中简称「正当な注意」。
1B5e|Professional skepticism|専門職としての懐疑心|せんもんしょくとしてのかいぎしん||会计师审计中写作「職業的懐疑心」。
1B6c|Confidentiality|秘密の保持|ひみつのほじ|g33|合同里常见的说法是「秘密保持」和「守秘義務」。
1B6c|Information ownership|情報の所有権|じょうほうのしょゆうけん
1C1a|Governance|ガバナンス||1C1
1C1b|Governance framework|ガバナンスのフレームワーク
1C2a|Organizational culture|組織体の文化|そしきたいのぶんか||公司里也说「企業文化」「組織風土」。
1C3a|Regulatory compliance|コンプライアンス|||范围比法规更广，也包括遵守合同和公司内部规定。专指守法时说「法令遵守」。
1C3a|Compliance risk|コンプライアンス・リスク||*
1C4a|Strategic risk|戦略リスク|せんりゃくリスク|*
1C4a|Operational risk|業務リスク|ぎょうむリスク|*
1C4b|Residual risk|残余リスク|ざんよリスク||「残余」读「ざんよ」，指采取措施后仍留下的风险。
1C5b|Risk appetite|リスク選好|リスクせんこう||「選好」读「せんこう」。也有公司写作「リスクアペタイト」。
1C5b|Risk tolerance|リスク許容度|リスクきょようど
1C6b|Risk management framework|リスク・マネジメントのフレームワーク
1C7b|Preventive control|予防的統制|よぼうてきとうせい|*|考纲原文是「予防的…内部統制」。日本内控文件多用「統制」，准则日文版多用「コントロール」，意思相同。
1C7b|Detective control|発見的統制|はっけんてきとうせい|*|考纲原文是「発見的…内部統制」。
1C7b|Corrective control|是正的統制|ぜせいてきとうせい|*|「是正」读「ぜせい」，意思是纠正。
1C8b|Internal control framework|内部統制のフレームワーク|ないぶとうせいのフレームワーク
1D1a|Fraud triangle|不正のトライアングル|ふせいのトライアングル||「不正」在审计中就是舞弊。三要素是「動機」「機会」「正当化」。
1D2b|Fraud risk|不正リスク|ふせいリスク||「不正」在审计中专指舞弊，不是泛指不正当。
1D3b|Fraud red flags|レッドフラッグ|||同一节考纲也用「危険信号」。
1D4a|Tone at the top|トップの姿勢|トップのしせい
1D4b|Segregation of duties|職務分掌|しょくむぶんしょう||把不相容的职责分给不同的人。公司的「職務分掌規程」则是规定各岗位职责和权限的文件。
1D4d|Whistleblower hotline|内部通報ホットライン|ないぶつうほうホットライン||公司规则里多叫「内部通報制度」或「内部通報窓口」。
1D4d|Reconciliation|照合|しょうごう||单据之间逐项核对，也常说「突合」。
1D5a|Fraud investigation|不正調査|ふせいちょうさ
2A1a|Topical Requirements|トピック別要求事項|トピックべつようきゅうじこう
2A1b|Internal audit engagement|個々の内部監査業務|ここのないぶかんさぎょうむ
2A1b|Engagement objectives and scope|個々の内部監査業務の目標及び範囲|ここのないぶかんさぎょうむのもくひょうおよびはんい|2A1
2A1c|Scope limitation|範囲の制約|はんいのせいやく
2A1d|Stakeholder|ステークホルダー
2A2a|Evaluation criteria|評価規準|ひょうかきじゅん||「規準」和「基準」都读「きじゅん」。准则日文版用「規準」译 criteria，用「基準」译 Standards。
2A2b|Activity under review|レビューの対象となる活動|レビューのたいしょうとなるかつどう||指部门时，公司里常说「被監査部門」。
2A3c|Cybersecurity|サイバーセキュリティ
2A3c|IT general controls (ITGCs)|IT全般統制|アイティーぜんぱんとうせい||常简称 ITGC，与应用系统里的「IT業務処理統制」相对。
2A3d|Business continuity|事業継続|じぎょうけいぞく||业务连续性计划叫「事業継続計画」，简称 BCP。
2A3d|Disaster recovery (DR)|災害復旧|さいがいふっきゅう
2A3d|Business impact analysis (BIA)|ビジネス・インパクト分析|ビジネス・インパクトぶんせき
2A3f|Accounts payable|買掛金|かいかけきん
2A3f|Enterprise resource planning|エンタープライズ・リソース・プランニング
2A4a|Remote auditing|リモート監査|リモートかんさ
2A4a|Integrated auditing|統合監査|とうごうかんさ
2A4a|Agile auditing|アジャイル監査|アジャイルかんさ
2A5f|Centralization|集中型|しゅうちゅうがた
2A6b|Operating effectiveness|運用の有効性|うんようのゆうこうせい|g95|日本内控评价把执行方面叫「運用状況」，设计方面叫「整備状況」。
2A6d|Engagement work program|個々の内部監査業務の監査プログラム|ここのないぶかんさぎょうむのかんさプログラム
2A7d|Resource limitations|監査資源の制約|かんさしげんのせいやく
2B1a|Walkthrough|ウォークスルー
2B1b|Checklist|チェックリスト
2B2a|Relevance|関連性|かんれんせい|2B2
2B2b|Corroborating evidence|裏付けが取れている証拠|うらづけがとれているしょうこ||考纲原文，指已由其他来源印证的证据。动词常说「裏付けを取る」。
2B2b|Reliability|信頼性|しんらいせい
2B2c|Sufficiency|十分性|じゅうぶんせい|2B2
2B3a|Embedded audit module|埋込型監査モジュール|うめこみがたかんさモジュール
2B3a|Dashboard|ダッシュボード
2B3a|Artificial intelligence|人工知能|じんこうちのう
2B4b|Responsibility assignment matrix (RACI)|職務分担表|しょくむぶんたんひょう||考纲用它对应责任分配矩阵。项目管理里多叫「責任分担マトリックス」或「RACIチャート」。
2B4c|Unstructured data|非構造化データ|ひこうぞうかデータ|||非结构化数据
2B4d|Normalize data|データの正規化|データのせいきか
2B4e|Prescriptive analytics|処方的分析|しょほうてきぶんせき
2B4e|Predictive analytics|予測的分析|よそくてきぶんせき
2B4e|Diagnostic analytics|診断的分析|しんだんてきぶんせき
2B4e|Anomaly detection|異常検知|いじょうけんち
2B4e|Text analysis|テキスト分析|テキストぶんせき
2B5a|Variance|差異|さい||「差」读「さ」，「異」读「い」，没有长音。预算与实绩之差常叫「予実差異」。
2B5b|Analytical review|分析的レビュー|ぶんせきてきレビュー|2B5
2B6a|Condition|状況|じょうきょう
2B6b|Root cause|根本原因|こんぽんげんいん
2B7b|Workpapers|監査調書|かんさちょうしょ||「調書」读「ちょうしょ」，在审计中指工作底稿。
2B8a|Professional judgment|専門職としての判断|せんもんしょくとしてのはんだん
2B8b|Engagement conclusion|個々の内部監査業務の結論|ここのないぶかんさぎょうむのけつろん
2C1a|Engagement supervision|監督|かんとく|2C1|审计中指对业务的督导和复核。
2C1c|Engagement supervisor|個々の内部監査業務の監督者|ここのないぶかんさぎょうむのかんとくしゃ|g11
2C2a|Fieldwork|実地調査|じっちちょうさ||公司里也说「実地監査」。前往被审计的部门或据点进行现场审计，叫「往査」。
2C2b|Escalation|上申|じょうしん||向上级正式报告。日常也说「エスカレーション」。
3A1d|Internal audit methodologies|内部監査の手法|ないぶかんさのしゅほう
3A2d|Retention of talent|人材の保持|じんざいのほじ|*|考纲原文是「研修、育成及び保持」。公司里也说「人材の定着」。
3A2e|Performance management|パフォーマンス管理|パフォーマンスかんり
3A2g|Constructive feedback|建設的なフィードバック|けんせつてきなフィードバック
3A3a|Internal audit strategy|内部監査の戦略|ないぶかんさのせんりゃく
3A3b|Mission|使命|しめい
3A3b|Vision|ビジョン
3A4c|Significant exposure|重大なリスク・エクスポージャー|じゅうだいなリスク・エクスポージャー
3B1a|Audit universe|監査対象領域|かんさたいしょうりょういき
3B1g|Audit cycle|監査周期|かんさしゅうき
3B2a|Risk-based audit plan|リスク・ベースの監査計画|リスク・ベースのかんさけいかく|3B2
3B2b|Internal audit plan|内部監査の計画|ないぶかんさのけいかく|g12
3B3a|Assurance provider|アシュアランス・プロバイダ
3C1a|Quality assurance and improvement program (QAIP)|品質のアシュアランスと改善のプログラム|ひんしつのアシュアランスとかいぜんのプログラム|3C1
3C1e|External assessment|外部評価|がいぶひょうか
3C1g|Ongoing monitoring|継続的モニタリング|けいぞくてきモニタリング
3C1g|Periodic self-assessment|定期的自己評価|ていきてきじこひょうか
3C2a|Nonconformance|不適合|ふてきごう
3C3a|Key performance indicator (KPI)|重要業績評価指標|じゅうようぎょうせきひょうかしひょう||日常直接说 KPI。
3C3c|Qualitative|定性的|ていせいてき
3C3d|Balanced scorecard|バランス・スコアカード||*
3D1a|Accurate|正確|せいかく
3D1a|Concise|簡潔|かんけつ
3D2a|Final communication|最終的なコミュニケーション|さいしゅうてきなコミュニケーション|3D2b|书面形式通常就是「監査報告書」。
3D3b|Action plan|改善措置の計画|かいぜんそちのけいかく||公司里也叫「改善計画」或「改善計画書」。
3D3b|Cost-benefit analysis|費用便益分析|ひようべんえきぶんせき||日常也说「費用対効果」。
3D4a|Closing meeting|イグジット・コンファレンス|||考纲写作「終了時のコミュニケーション（イグジット・コンファレンス）」。公司里也叫「監査講評会」等。
3D4c|Regulator|規制当局|きせいとうきょく
3D4e|Significant errors and omissions|重大な誤謬および脱漏|じゅうだいなごびゅうおよびだつろう||「誤謬」读「ごびゅう」，指非故意的错误。
3D5c|Rating scale|評定尺度|ひょうていしゃくど
3D6c|Risk acceptance|リスクの受容|リスクのじゅよう
3D7b|Follow-up|フォローアップ||3D7a|再次审计确认整改情况，叫「フォローアップ監査」。
3D8b|Escalation process|上申のプロセス|じょうしんのプロセス`,
extra:`
1A2b|Board|董事会|取締役会|とりしまりやくかい|g10|准则里的 board 泛指最高治理机构，也可以是「監査委員会」等。
3D3a|Management|管理层|経営管理者|けいえいかんりしゃ||负责日常经营和改善措施，与「最高経営者」分开使用。
1B3a|Objectivity|客观性|客観性|きゃっかんせい|g13|
1B4a|Competency|专业能力|専門的能力|せんもんてきのうりょく|g10|
1C2a|Control environment|控制环境|統制環境|とうせいかんきょう||
1C4b|Inherent risk|固有风险|固有リスク|こゆうリスク||
1C7a|Internal control|内部控制|内部統制|ないぶとうせい||日本公司最常用的说法。单项控制在准则日文版里叫「コントロール」。
1D1a|Fraud|舞弊|不正|ふせい|g12|
1D1a|Motive|动机|動機|どうき||
1D1a|Opportunity|机会|機会|きかい||
1D1a|Rationalization|合理化|正当化|せいとうか||
1D3c|Warning sign|危险信号|危険信号|きけんしんごう||
2A5b|Risk assessment|风险评估|リスク評価|リスクひょうか|2A5|
2A5d|Likelihood|发生可能性|発生可能性|はっせいかのうせい|g12|
2A5d|Impact|影响|影響|えいきょう|g12|
2A6a|Design of controls|控制设计状况|コントロールの整備状況|コントロールのせいびじょうきょう||「整備状況」指控制是否设计得当并已建立。是否照设计执行，叫「運用状況」。
2A6a|Risk and control matrix (RCM)|风险与控制矩阵|リスク・コントロール・マトリクス||g13|公司里多直接说 RCM。
2A3f|Procurement|采购|調達|ちょうたつ||
2A3f|Inventory management|存货管理|在庫管理|ざいこかんり||「在庫」就是库存。
2B1a|Interview|访谈|インタビュー|||公司里更常说「ヒアリング」。
2B1a|Observation|观察|観察|かんさつ||
2B2a|Evidence|证据|証拠|しょうこ|2B2|
2B6c|Finding|审计发现|発見事項|はっけんじこう||公司里多说「指摘事項」。
2B6c|Significance|重要程度|重大性|じゅうだいせい||
2C2b|Stakeholder communication|与利益相关者沟通|ステークホルダーとのコミュニケーション||g57|
3A2a|Budget process|预算流程|予算プロセス|よさんプロセス||
3D2a|Audit report|审计报告|監査報告書|かんさほうこくしょ||
3D2a|Recommendations|改善建议|改善のための提言|かいぜんのためのていげん||公司里也说「改善提案」。但「改善提案制度」通常指员工提合理化建议的制度。
3D4c|External auditor|外部审计师|外部監査人|がいぶかんさにん||在日本的上市公司，通常指「会計監査人」。
3D5a|Design adequacy|设计充分性|整備状況の妥当性|せいびじょうきょうのだとうせい||指控制的设计是否足以应对风险。准则日文版多用「適切性」，如「整備状況の適切性と有効性」。`,
domains:{
'I':['内部監査の目的',15],
'II':['倫理と専門職としての気質',16],
'III':['内部監査部門に対するガバナンス',36],
'IV':['内部監査部門の管理',57],
'V':['内部監査業務の実施',89]
},
principles:{
'1':['誠実性の発揮',16],
'2':['客観性の維持',20],
'3':['専門的能力の発揮',25],
'4':['専門職としての正当な注意の発揮',28],
'5':['秘密の保持',33],
'6':['取締役会による承認',38],
'7':['独立した位置付け',44],
'8':['取締役会による監督',49],
'9':['戦略的な計画策定',57],
'10':['監査資源の管理',68],
'11':['効果的なコミュニケーション',73],
'12':['品質の向上',81],
'13':['個々の内部監査業務の計画の効果的な策定',90],
'14':['個々の内部監査業務の実施',102],
'15':['個々の内部監査業務の結果のコミュニケーション及び改善措置の計画のモニタリング',110]
},
standards:{
'1.1':['正直さと専門職としての勇気',17],
'1.2':['倫理に関して組織体が期待する事項',18],
'1.3':['適法かつ倫理的な行動',19],
'2.1':['個人の客観性',20],
'2.2':['客観性の防御',21],
'2.3':['客観性に対する侵害の開示',24],
'3.1':['専門的能力',25],
'3.2':['継続的な専門的能力の開発',27],
'4.1':['「グローバル内部監査基準」への適合',29],
'4.2':['専門職としての正当な注意',30],
'4.3':['専門職としての懐疑心',32],
'5.1':['情報の利用',33],
'5.2':['情報の保護',34],
'6.1':['内部監査への負託事項',38],
'6.2':['内部監査基本規程',40],
'6.3':['取締役会及び最高経営者の支援',42],
'7.1':['組織上の独立性',44],
'7.2':['内部監査部門長の適格性',48],
'8.1':['取締役会による対話',49],
'8.2':['監査資源',51],
'8.3':['品質',53],
'8.4':['品質の外部評価',54],
'9.1':['ガバナンス、リスク・マネジメント及びコントロールの各プロセスの理解',58],
'9.2':['内部監査の戦略',60],
'9.3':['手法',62],
'9.4':['内部監査の計画',63],
'9.5':['連携と依拠',66],
'10.1':['財務的資源の管理',68],
'10.2':['人的資源の管理',69],
'10.3':['テクノロジーに係る資源',72],
'11.1':['ステークホルダーとの関係構築とコミュニケーション',73],
'11.2':['効果的なコミュニケーション',75],
'11.3':['結果のコミュニケーション',76],
'11.4':['誤謬と脱漏',79],
'11.5':['リスクの受容についてのコミュニケーション',80],
'12.1':['品質の内部評価',82],
'12.2':['パフォーマンスの測定',84],
'12.3':['個々の内部監査業務のパフォーマンスの監督及び改善',86],
'13.1':['個々の内部監査業務におけるコミュニケーション',90],
'13.2':['個々の内部監査業務におけるリスク評価',92],
'13.3':['個々の内部監査業務の目標及び範囲',95],
'13.4':['評価規準',97],
'13.5':['個々の内部監査業務の資源',99],
'13.6':['監査プログラム',100],
'14.1':['分析及び評価のための情報収集',102],
'14.2':['分析及び個々の内部監査業務の潜在的な発見事項',103],
'14.3':['発見事項の評価',105],
'14.4':['改善のための提言及び改善措置の計画',107],
'14.5':['個々の内部監査業務の結論',108],
'14.6':['個々の内部監査業務の文書化',109],
'15.1':['個々の内部監査業務の最終的なコミュニケーション',111],
'15.2':['改善のための提言又は改善措置の計画の実施の確認',113]
},
work:`
gov|General shareholder meeting|股东大会|株主総会|かぶぬしそうかい|选任董事、「監査役」和「会計監査人」。||https://laws.e-gov.go.jp/law/417AC0000000086
gov|Representative director|代表董事|代表取締役|だいひょうとりしまりやく|由董事会从董事中选出，对外代表公司。|常相当于 CEO，但本人同时也是董事会成员。|https://laws.e-gov.go.jp/law/417AC0000000086
gov|Outside director|外部董事|社外取締役|しゃがいとりしまりやく|有法定条件，例如就任前十年内没有在本公司或子公司担任业务执行者或员工。|「社外」不等于独立。东京证券交易所另有独立性标准。|https://laws.e-gov.go.jp/law/417AC0000000086
gov|Corporate officer (non-statutory)|执行役员（公司自设的高管）|執行役員|しっこうやくいん|公司自己设置的高管职位，不是《公司法》规定的机关，也不一定是董事。|和「執行役」只差一个字。「執行役」是「指名委員会等設置会社」的法定职位。|https://www.jpx.co.jp/english/equities/listing/cg/tvdivq0000008jb0-att/vk0khi0000002vfp.pdf
gov|Audit & Supervisory Board Member (kansayaku)|监查役（近似监事）|監査役|かんさやく|由股东大会选任，监督董事的工作，不能兼任董事或员工。|不是内部审计师。考试里没有完全对应的职位。|https://www.kansa.or.jp/system/about/
gov|Audit & Supervisory Board|监查役会|監査役会|かんさやくかい|三人以上，半数以上是外部人员。|作用接近审计委员会，但成员不是董事。|https://laws.e-gov.go.jp/law/417AC0000000086
gov|Audit and supervisory committee|监查等委员会|監査等委員会|かんさとういいんかい|由三名以上董事组成，过半数是外部董事。|和「監査委員会」只差一个「等」，公司形态不同。两者都接近考试里的审计委员会。|https://laws.e-gov.go.jp/law/417AC0000000086
gov|Company with nominating committee, etc.|设提名等三个委员会的公司|指名委員会等設置会社|しめいいいんかいとうせっちがいしゃ|设提名、审计、薪酬三个委员会，由「執行役」执行业务。|最接近考试里的董事会委员会结构，但在日本上市公司中占少数。|https://laws.e-gov.go.jp/law/417AC0000000086
gov|Audit committee|审计委员会|監査委員会|かんさいいんかい|「指名委員会等設置会社」的三个委员会之一，成员都是董事，过半数来自外部。|考试里的审计委员会用这个词。日本多数上市公司设的是「監査役会」或「監査等委員会」。|https://laws.e-gov.go.jp/law/417AC0000000086
gov|Statutory external auditor|会计监查人（法定外部审计师）|会計監査人|かいけいかんさにん|由股东大会选任，审计公司的财务报表，必须是注册会计师或会计师事务所。|对应考试里的外部审计师，不是公司里的会计或内审人员。|https://laws.e-gov.go.jp/law/417AC0000000086
gov|Three types of audit|三种审计的总称|三様監査|さんようかんさ|指「監査役」等、「会計監査人」和内部审计部门各自的审计，强调互相配合。|不是 IIA 的三线模型。三线模型还包括业务部门和风险管理部门。|https://www.fsa.go.jp/singi/follow-up/siryou/20210309/03.pdf
gov|Ringi (written proposal circulated for approval)|禀议（书面传阅审批）|稟議|りんぎ|提案人写好「稟議書」，依次送有关人员审批，最后由有权限的人决定。|在考试里属于授权批准控制。|https://www.kansa.or.jp/wp-content/uploads/2022/08/orange-all.pdf
gov|Final approval by the authorized person|最终审批|決裁|けっさい|有权限的人对提案作出最终决定。|同音的「決済」是付款结算，不要混淆。|
gov|Rules on duties and authority|职务权限规定|職務権限規程|しょくむけんげんきてい|写明各级职位的权限，以及每类事项由谁最终审批。|测试审批时，常用它作评价标准。|https://www.kansa.or.jp/wp-content/uploads/support/el005_130901.pdf
gov|Internal whistleblowing system|内部举报制度|内部通報制度|ないぶつうほうせいど|常用劳动者超过三百人的企业有法定义务设立。|「通報」是举报，不是中文的通报。日文考纲写作「内部通報ホットライン」。|https://www.caa.go.jp/policies/policy/consumer_partnerships/whisleblower_protection_system/overview/
jsox|Internal control reporting system (J-SOX)|内部控制报告制度|内部統制報告制度|ないぶとうせいほうこくせいど|上市公司每年自行评价财务报告内控并提交报告，通称 J-SOX。|依据是日本的《金融商品交易法》，不是美国的 SOX 法。|https://www.fsa.go.jp/singi/singi_kigyou/siryou/naibu/20221013/1.pdf
jsox|Internal control over financial reporting (ICFR)|财务报告内部控制|財務報告に係る内部統制|ざいむほうこくにかかるないぶとうせい|J-SOX 只评价这一部分。|考试讲的内部控制范围更广，还包括运营和合规目标。|https://www.japaneselawtranslation.go.jp/ja/laws/view/4139
jsox|Basic elements of internal control|内部控制的基本要素|内部統制の基本的要素|ないぶとうせいのきほんてきようそ|日本准则有六个：控制环境、风险的评估与应对、控制活动、信息与沟通、监督、信息技术应对。|考试用 COSO 的三类目标和五个要素。日本准则是四个目的和六个要素，不要混用。|https://www.fsa.go.jp/singi/singi_kigyou/kijun/20230407_naibutousei_kansa.pdf
jsox|Safeguarding of assets|资产保护|資産の保全|しさんのほぜん|日本准则把它单独列为内部控制的一个目的。|COSO 把保护资产放在运营目标里。|https://www.fsa.go.jp/singi/singi_kigyou/kijun/20230407_naibutousei_kansa.pdf
jsox|Company-level controls|公司层面控制|全社的な内部統制|ぜんしゃてきなないぶとうせい|管理层「経営者」先评价它，再评价业务流程。|「全社的」原则上指整个企业集团，不只是一家公司。|https://www.fsa.go.jp/singi/singi_kigyou/kijun/20230407_naibutousei_kansa.pdf
jsox|Process-level controls|业务流程层面控制|業務プロセスに係る内部統制|ぎょうむプロセスにかかるないぶとうせい|嵌在业务流程里、随业务一起执行的控制。||https://jicpa.or.jp/specialized_field/2-24-nkh1-2-20240926.pdf
jsox|Financial closing and reporting process|结账与财务报告流程|決算・財務報告プロセス|けっさん・ざいむほうこくプロセス|从试算表到合并报表的编制过程，主要由会计部门「経理部門」负责。|「決算」也指每月、每季的结账，不只是年度结账。|https://jicpa.or.jp/specialized_field/2-24-nkh1-2-20240926.pdf
jsox|IT application controls (ITAC)|信息技术应用控制|IT業務処理統制|アイティーぎょうむしょりとうせい|嵌在业务系统里的控制，保证已批准的业务全部正确处理和记录。|与「IT全般統制」相对。|https://www.meti.go.jp/policy/netsecurity/docs/secgov/2024_ZaimuHoukokuNiKakaruITTouseiGuidance.pdf
jsox|Assessment of design effectiveness|设计有效性评价|整備状況の評価|せいびじょうきょうのひょうか|判断控制照规定执行时，能否充分降低重要的错报风险。|「整備」在这里指控制的设计和落实。|https://www.fsa.go.jp/singi/singi_kigyou/kijun/20230407_naibutousei_kansa.pdf
jsox|Assessment of operating effectiveness|运行有效性评价|運用状況の評価|うんようじょうきょうのひょうか|用抽样、询问、观察、查阅记录等方法，确认控制是否持续执行。|「運用」在这里指控制的运行。|https://www.fsa.go.jp/singi/singi_kigyou/kijun/20230407_naibutousei_kansa.pdf
jsox|Control deficiency|内控缺陷|不備|ふび|分两类：设计上的「整備上の不備」和执行上的「運用の不備」。|意思是不完善，不是中文的不具备。|https://www.fsa.go.jp/singi/singi_kigyou/kijun/20230407_naibutousei_kansa.pdf
jsox|Material weakness|应披露的重大缺陷|開示すべき重要な不備|かいじすべきじゅうようなふび|很可能对财务报告产生重大影响的缺陷。截至期末日已改正的，仍可评为有效。|旧称「重要な欠陥」，2011 年改称。|https://www.fsa.go.jp/singi/singi_kigyou/kijun/20230407_naibutousei_kansa.pdf
jsox|Process narrative|业务流程说明书|業務記述書|ぎょうむきじゅつしょ|用文字写明一项业务从头到尾的步骤和控制。||
jsox|Process flowchart|业务流程图|業務フロー図|ぎょうむフローず|按部门画出业务和系统的流向。||https://www.fsa.go.jp/news/r5/sonota/20230831-2/03.pdf
jsox|Three J-SOX process documents|内控三件套|3点セット|さんてんセット|流程说明书、流程图和风险控制矩阵的合称。||https://www.fsa.go.jp/news/r5/sonota/20230831-2/03.pdf
jsox|Key control|关键控制|統制上の要点|とうせいじょうのようてん|对财务报告可靠性有重要影响的控制，也叫「キーコントロール」。|字面像控制的要点，实际就是指关键控制本身。|
jsox|Scope of assessment|评价范围|評価範囲|ひょうかはんい|由管理层「経営者」按对财务报告影响的重要性决定。||https://www.fsa.go.jp/news/r4/sonota/20230407/1.pdf
jsox|Significant business unit|重要业务单位|重要な事業拠点|じゅうようなじぎょうきょてん|按销售额等指标选入评价范围的单位。|「拠点」也可以是总公司、子公司、分店或事业部。|https://www.fsa.go.jp/singi/singi_kigyou/siryou/naibu/20221208/3-2.pdf
jsox|Internal control report|内部控制报告书|内部統制報告書|ないぶとうせいほうこくしょ|由管理层「経営者」写明评价的范围、基准日、程序和结果，随「有価証券報告書」一起提交。||https://www.fsa.go.jp/singi/singi_kigyou/siryou/naibu/20221013/1.pdf
jsox|Audit of internal control over financial reporting|财务报告内控审计|内部統制監査|ないぶとうせいかんさ|由外部审计师对「内部統制報告書」发表意见。|不是公司内审部门做的「内部監査」。|https://www.fsa.go.jp/singi/singi_kigyou/kijun/20230407_naibutousei_kansa.pdf
flow|Annual audit plan|年度审计计划|年度監査計画|ねんどかんさけいかく|写明本年度审哪些部门、何时审。年度指会计年度，不一定从一月开始。|准则日文版写作「内部監査の計画」。|
flow|Audited department|被审计部门|被監査部門|ひかんさぶもん|接受审计的部门。|准则日文版用「レビューの対象となる活動」，范围更广。|
flow|Audit notification letter|审计通知书|監査実施通知書|かんさじっしつうちしょ|审计前发给被审计部门，写明目的、范围和日程。||
flow|Preliminary survey|预备调查|予備調査|よびちょうさ|正式审计前先了解业务和风险，整理出要核实的要点。||
flow|Document request|索取资料|資料依頼|しりょういらい|请被审计部门提前准备资料。|「依頼」是请求、委托，不是中文的依赖。|
flow|Audit visit to the site|到现场审计|往査|おうさ|到分公司、工厂等现场去审计。动词说「往査する」。|日文考纲把 fieldwork 译作「実地調査」。|https://jicpa.or.jp/cpainfo/introduction/year/
flow|On-site audit|实地审计|実地監査|じっちかんさ|到现场查看实物、记录和实际操作。||
flow|Desk audit|书面审计|書面監査|しょめんかんさ|不到现场，根据提交的书面资料审计。||
flow|Interview to understand the work|访谈（了解情况）|ヒアリング||向负责人了解业务情况，当面或在线都可以。|日文考纲用「インタビュー」。这里没有听证会的意思。|
flow|Inquiry|询问|質問|しつもん|向公司内外的人了解情况。单靠询问，证据不够。|日文里只是询问，没有中文质问的语气。|https://jicpa.or.jp/specialized_field/2-24-500-3-20230112.pdf
flow|Inspection of records|检查文件和记录|閲覧|えつらん|查看纸质或电子的文件、记录，例如合同和审批记录。|准则日文版把 inspection 译作「検査」。|https://jicpa.or.jp/specialized_field/2-24-500-3-20230112.pdf
flow|Confirmation from a third party|函证（日常也指核对）|確認|かくにん|作审计程序时，指直接从第三方取得书面答复。|不要只理解成中文的确认。|https://jicpa.or.jp/specialized_field/2-24-500-3-20230112.pdf
flow|Vouching|凭证核对|証憑突合|しょうひょうとつごう|把账簿记录与账单、合同等凭证核对。「突合」单用时泛指对照两份资料。|从记录查回凭证。从凭证查到记录是 tracing，方向相反。|
flow|Reperformance|重新执行|再実施|さいじっし|审计人员亲自把控制重做一遍，看它是否有效。|不是重新开展一次审计。|https://jicpa.or.jp/specialized_field/2-24-500-3-20230112.pdf
flow|Recalculation|重新计算|再計算|さいけいさん|审计人员自己重算一遍，核实计算是否正确。||https://jicpa.or.jp/specialized_field/2-24-500-3-20230112.pdf
flow|Analytical procedures|分析程序|分析的手続|ぶんせきてきてつづき|比较数据之间的关系和趋势，找出与预期不符的地方。|日文考纲写作「分析的レビュー」，准则日文版写作「分析的手続」。|https://jicpa.or.jp/specialized_field/2-24-520-2-20221013.pdf
flow|Selective testing|抽查（含抽样）|試査|しさ|只抽取一部分项目检查。公司里也说「サンプリング」。|范围比抽样广，还包括挑选特定项目来检查。|https://jicpa.or.jp/cpainfo/introduction/keyword/post-20.html
flow|100% examination|全部检查|精査|せいさ|对全部项目逐一检查，与「試査」相对。|日常说「精査します」只是仔细核查，不等于全部检查。|https://jicpa.or.jp/cpainfo/introduction/keyword/post-20.html
flow|Supporting document|原始凭证|証憑|しょうひょう|证明交易的书面资料，例如「請求書」（账单）和「領収書」（收据）。|考试里的 evidence 译作「証拠」，范围更广。|
flow|Audit finding (everyday word)|审计指出的问题|指摘事項|してきじこう|审计中指出、需要改善的问题，报告和会议上常用。|准则日文版写作「発見事項」。|https://www.iiajapan.com/leg/pdf/guide/20140601_2.pdf
flow|Recommendation for improvement|改进建议|改善提案|かいぜんていあん|也有公司写「改善勧告」，语气更正式、更强。|准则日文版写作「改善のための提言」。|
flow|Closing meeting (everyday word)|审计结束会议（讲评会）|監査講評会|かんさこうひょうかい|现场审计结束时，向被审计部门说明结果并核对事实。|日文考纲写作「イグジット・コンファレンス」。|https://www.iiajapan.com/leg/pdf/kenkyu/h01_2107.pdf
flow|Written improvement plan|整改计划书|改善計画書|かいぜんけいかくしょ|由被审计部门提交，写明怎么改、谁负责、何时完成。|准则日文版写作「改善措置の計画」。|
flow|Written response to the audit|书面答复|回答書|かいとうしょ|被审计部门对「指摘事項」的书面答复。||
flow|Follow-up audit|后续审计|フォローアップ監査|フォローアップかんさ|检查以前指出的问题是否真正改好。||
flow|Corrective action|纠正措施|是正措置|ぜせいそち|为纠正问题采取的措施。动词说「是正する」。|准则日文版写作「改善措置」。|https://www.iiajapan.com/leg/pdf/guide/20140601_2.pdf
cia|Exam application|考试申请|受験申込|じゅけんもうしこみ|住在日本的人先向「日本内部監査協会」申请并付款。||https://www.theiia.org/globalassets/site/certifications/certification_candidate_handbook_ja.pdf
cia|Program application fee|认证项目申请费|登録料|とうろくりょう|首次申请时交一次，不是每科的考试费。||https://www.theiia.org/globalassets/site/certifications/certification_candidate_handbook_ja.pdf
cia|Exam fee|考试费|受験料|じゅけんりょう|每科单独交，付款后不退。||https://www.theiia.org/globalassets/site/certifications/certification_candidate_handbook_ja.pdf
cia|Bank transfer|银行转账|振込|ふりこみ|信用卡以外的付款方式。||https://www.theiia.org/globalassets/site/certifications/certification_candidate_handbook_ja.pdf
cia|Proof of identity|身份证件|身分証明書|みぶんしょうめいしょ|须由政府签发并在有效期内。员工证、学生证、健康保险证都不能用。||https://www.theiia.org/globalassets/site/certifications/certification_candidate_handbook_ja.pdf
cia|Retake|重考|再試験|さいしけん|与上次考试隔三十天以上，并重新付费。||https://www.theiia.org/globalassets/site/certifications/certification_candidate_handbook_ja.pdf
cia|Work experience|工作经验|実務経験|じつむけいけん|三科都通过后，仍须经验获得批准才算取得认证。||https://www.theiia.org/globalassets/site/certifications/certification_candidate_handbook_ja.pdf
cia|Annual renewal of the certification|资格年度更新|資格の更新|しかくのこうしん|在日本取得资格的人，每年通过协会办理。||https://www.theiia.org/globalassets/site/certifications/cpe-policy/annual-certification-renewal-policy-ja.pdf
cia|Grace period (inactive status)|宽限期（资格停用）|猶予期間|ゆうよきかん|没有按期更新就进入这个状态，满两年会被取消资格。|不是可以照常使用的宽限期，这期间不能使用 CIA 称号。|https://www.theiia.org/globalassets/site/certifications/certification_candidate_handbook_ja.pdf`,
talk:`
来月、貴部門の内部監査を実施いたします。詳細は添付の監査実施通知書をご確認ください。|らいげつ、きぶもんの ないぶかんさを じっし いたします。しょうさいは てんぷの かんさじっしつうちしょを ごかくにん ください。|下个月将对贵部门实施内部审计，详情请看附件的审计通知书。|审计通知 · 邮件
お忙しいところ恐れ入りますが、添付リストの資料を来週金曜日までにご提出くださいますようお願いいたします。|おいそがしい ところ おそれいりますが、てんぷ リストの しりょうを らいしゅう きんようびまでに ごていしゅつ くださいますよう おねがい いたします。|百忙之中打扰了，请在下周五（含当天）前提交附件清单中的资料。|索取资料 · 邮件
ヒアリングのため、30分ほどお時間をいただけないでしょうか。|ヒアリングの ため、さんじゅっぷんほど おじかんを いただけないでしょうか。|想做一次访谈，能否占用您三十分钟左右？|约访谈时间 · 邮件
本日はお時間をいただき、ありがとうございます。まず、業務の流れを教えていただけますか。|ほんじつは おじかんを いただき、ありがとうございます。まず、ぎょうむの ながれを おしえて いただけますか。|感谢您今天抽出时间。能先介绍一下业务流程吗？|访谈开场 · 会议
この取引の承認記録を見せていただけますか。|この とりひきの しょうにんきろくを みせて いただけますか。|能让我看一下这笔交易的审批记录吗？|现场查看凭证 · 会议
恐れ入りますが、私の理解が正しいか確認させてください。|おそれいりますが、わたしの りかいが ただしいか かくにん させて ください。|不好意思，请让我确认一下我的理解是否正确。|核对理解 · 会议
ご提出いただいた資料について、2点確認したいことがございます。|ごていしゅつ いただいた しりょうに ついて、にてん かくにん したい ことが ございます。|关于您提交的资料，有两点想确认。|追加询问 · 邮件
指摘事項の内容に事実と異なる点がないか、ご確認をお願いいたします。|してきじこうの ないように じじつと ことなる てんが ないか、ごかくにんを おねがい いたします。|请确认审计发现的内容有没有与事实不符的地方。|核对事实 · 会议或邮件
改善計画書には、対応内容、担当者、完了予定日をご記入ください。|かいぜんけいかくしょには、たいおうないよう、たんとうしゃ、かんりょうよていびを ごきにゅう ください。|请在整改计划书中填写应对内容、负责人和预计完成日。|请对方提交整改计划 · 邮件
前回の指摘事項について、改善状況が分かる資料のご提出をお願いいたします。|ぜんかいの してきじこうに ついて、かいぜんじょうきょうが わかる しりょうの ごていしゅつを おねがい いたします。|关于上次的审计发现，请提交能说明整改情况的资料。|后续跟进 · 邮件`
};
})(typeof window==='undefined'?globalThis:window);
