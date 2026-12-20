# CIA 備考通 · 開發交接

- **交接分支** [codex/cia-exam-prep](https://github.com/heymian-dotcom/cia-study/tree/codex/cia-exam-prep)
- **共同基線** [73bc747](https://github.com/heymian-dotcom/cia-study/commit/73bc7476992f54998fb3d7b1918bfdabadf352b8)（v6）
- **已測應用版本** `fad3e95c50235b73915513bf1f1e2c718be046c9`，離線版本 `5a0bdb435a88ffed`，27 個檔案。之後的交接提交只涉及說明、比對及校對工具和測試。

這份交接尚未合併接收端的工作，亦未發佈到 `main`。下一步先保存接收端現況，找出雙方重疊修改，再由一處繼續開發。當前首要目標是使考生能在陌生情境下作出合適判斷並應付三科時間限制。保留中英對照、繁簡切換及舊版進度。

## 1　安全接收

在現有儲存庫先執行 `git status -sb`，保留接收端未提交和未追蹤的工作。可在獨立分支逐檔提交專案修改，憑證、個人備份和試做紀錄留在本機。以下命令另建目錄，不會切換現有工作目錄。若名稱已存在，請換一個新名稱。

```sh
git fetch origin refs/heads/codex/cia-exam-prep:refs/remotes/origin/codex/cia-exam-prep
git worktree add -b integrate/cia-study ../cia-combined origin/codex/cia-exam-prep
git merge-base HEAD origin/codex/cia-exam-prep
git diff --stat 73bc747 HEAD
git diff --stat 73bc747 origin/codex/cia-exam-prep
node ../cia-combined/scripts/compare-content.cjs . > ../cia-content-review.json
```

- 上面的 `.` 指接收端原有專案，可包括尚未提交的磁碟內容。程式以 v6、交接分支和接收端三份資料比對。若接收端有不同共同祖先，先查清其歷史。可用第二個參數傳入真正的舊版基線 HTML。
- `incomingOnly` 是接收端獨有的改動，`bothDiffer` 要逐項人工合併。`sameChange` 可跳過。`handoffOnly` 已在交接分支。工具只讀，標出刪除、新增及答案序號或題目主題變動。舊版的壓縮題庫可直接讀取，沒有執行接收端網頁程式。
- 範圍包括舊版考綱、精講、原有題目、閃卡、準則和框架。與原基線比對共 1,270 筆，交接版改動了其中 748 筆。接收端如另有 `bank/`、UI、腳本、新資料格式或未追蹤檔案，需另外比較。比對無法解析時保留原檔，按實際資料結構抽取再對照。
- 建議在 `../cia-combined` 逐項移入獨有內容，對兩邊都改過的題目檢查題意、答案及四個解釋。不要以整份舊版 `index.html` 覆蓋拆檔版。已有獨立、不衝突的提交可選擇性套用。確定合併後再重建 `index.html` 的資源雜湊及 `sw.js`。
- 若只需獨立檢視，可用 `git clone --branch codex/cia-exam-prep https://github.com/heymian-dotcom/cia-study.git cia-incoming`。若使用離線備份，解壓後可用 `git clone -b codex/cia-exam-prep cia-study.bundle cia-incoming`。兩者都有遷移測試要讀取的 Git 歷史。

## 2　實作分佈

| 檔案 | 功能及銜接重點 |
| --- | --- |
| `index.html` | 主頁、路由、精講、閃卡、SM-2 複習、進度儲存及合併、Gist、JSON 匯入匯出 |
| `content/lessons.js`、`content/skills.js`、`objectives.js` | 62 考點、227 細項、判斷提示、題目歸類及補弱。每細項有至少三道基礎題及至少一道完整模考題，按三套合計 |
| `content/foundation.js` | v6 的 666 題，以固定 ID、主題及原本正確選項索引承接舊進度。與基線逐筆比對有 633 筆內容變動，包括小修 |
| `bank/reinforcement.js`、`bank/diagnosis.js` | 194 道補充基礎題、62 道獨立診斷題。基礎題合計 860 道 |
| `bank/part1.js` 至 `bank/part3.js` | 每科 A、B、C 三份獨立試卷，共 975 題。一般練習及限時短練不預先抽用完整卷 |
| `exam.js`、`training.js`、`calculator.js` | 組卷、作答、重新排列、計時、標記、計算器、草稿恢復、交卷分析、模組換題、25 題語言試做 |
| `coach.js`、`planner.js` | 今日建議、錯因、首次達標、按考期分配精講及練習、補回欠下進度 |
| `guide.js`、`topical.js` | 35 組情境對照、15 類換數計算、4 項專題要求共 12 道兩選一判斷，與四選一題量分開 |
| `language.js`、`terms.js`、`vendor/` | 內置 OpenCC，100 組繁體考綱詞中英對照。保留原詞、ID、輸入值及儲存內容，保留授權文件 |
| `content/standards.js`、`content/flashcards.js` | 52 項 GIAS 準則、460 張雙語閃卡及可查閱所有詞條的術語表 |
| `exam.css`、`manifest.webmanifest`、`sw.js`、`scripts/release.cjs` | 手機佈局、PWA、離線快取及初次載入完整性保護。任何上線檔案變動都要重新產生清單 |

### 資料不可混用的地方

- `content/foundation.js` 的 `answer` 從零起算，`whyWrongZh` 與四個原始選項逐項對應。`bank/*.js` 的一行為 `ID | 中文題幹 | 英文題幹 | 正解 | 干擾項 | 干擾項 | 干擾項`。每個選項是 `中文~英文~中文理由`，文字內避免使用分隔符號。`Exam.parseBank` 轉為穩定索引，前端再按每次作答洗牌並記錄原始索引。解析不要引用固定答案字母。
- 35 道綜合題只歸到考點，其他每題最多歸入一個主要細項。維持 `content/skills.js` 的對應關係。若需大幅改變已發佈題目所測能力，應保留舊項或設計清晰遷移，避免重用舊 ID 造成錯誤紀錄。
- 本機進度鍵 `cia_study_app_v1`，同步設定 `cia_study_sync_v1`，進行中計時草稿 `cia_exam_v2`，繁簡偏好 `cia_script`。保留舊版統計，不推算舊版沒有的首答資料。進度和草稿分開，計時在背景繼續，切換裝置前應先完成考試並同步。
- 真正做過的原始答對率與剔除猜對後的練習目標分開。每科兩套不同全新整卷首次完成、全答、扣除猜對後總分至少 80% 及各模組至少 70%，是本站自測建議。官方 600 分採換算制。不能用本題庫聲稱 90% 真題相似、換算合格率或保證通過。

## 3　下一輪工作

1. **先完成接收端差異比對。** 保留雙方有價值的題目、功能及修正。核對新增題有沒有相同情境、相同 ID 或不同答案。新的完整模考內容要與練習分開。
2. **繼續題質校對。** 上次完成 `fad3e95` 的 22 題基礎題修改。未完成的重點是部分選項單看措辭即可猜出答案。先看 `1D4-C1`、`3B3-B4`、`1C5-B2`、`2B7-C4` 及 `3B1-B1`，同時檢視 `2B2-Sc1`、`2C2-06`、`1B5-Sb2`。換成實務上可行但在指定時點、權限或證據條件下次佳的選項。中英文及四個理由要同步更新。逐題查核只剩一個最佳答案。
3. **重建校對清單。** 下載交接包內有 `review-queue.csv`。也可用 Python、NumPy、SciPy 及 scikit-learn 1.6 或以上執行 `python3 scripts/review-cues.py > ../review-queue.csv`。程式按考點分八組驗證，以中英文選項的字詞、長度及句式排序，沒有使用題幹或答案位置做特徵。較高的差值表示值得先檢視，並不代表題目有錯。專業詞彙本身也有訊息。勿為壓低數值而改錯答案。
4. **核對適用日期。** `topical.js` 目前按 IIA 參考書目 V5.5.2026.10.15 區分生效日與開考月份。第三方、組織行為及組織韌性分別標為 2027 年 3 月、6 月及 10 月起。正式推出前查看最新官方資料。
5. **整合後重新測試及發佈。** 此次交接沒有更新正式版。最終由接手的一方按授權統一發佈。先再次核對遠端 `main`，如有其他提交應先整合，避免強制推送。完成後核對 GitHub Pages 實際載入的離線版本，再用隔離瀏覽器驗證。

## 4　驗證

交接時使用 Node 24、Playwright 1.62.1 及 Chromium 156。測試程式會建立臨時本機伺服器和獨立瀏覽器資料，毋須填真實令牌。沒有 Playwright 時，可在儲存庫外安裝到獨立目錄並設定 `NODE_PATH`。`CHROME` 可指向本機 Chromium 可執行檔，預設為 `/usr/bin/chromium`。`migration.cjs` 及 `handoff.test.cjs` 要求 Git 歷史包括 `73bc747`。

```sh
set -e
node scripts/release.cjs
node scripts/release.cjs --check
node --test tests/engine.test.cjs tests/handoff.test.cjs
node tests/browser.cjs
node tests/full.cjs
node tests/migration.cjs
node tests/offline.cjs
node tests/sync.cjs
git diff --check
```

交接快照通過 25 項核心測試、2 項內容比對測試，以及上述瀏覽器、舊版遷移、離線及模擬同步流程。九套整卷共實際操作 975 道題，測試會故意答錯、漏答和標記沒把握，日誌分數屬測試輸入。螢幕寬度涵蓋 320、390、768、900 及 1366。未用真實 iPhone／iPad Safari 或個人 Gist 進行驗收。

正式發佈完成後，可分別設定 `CIA_URL=https://heymian-dotcom.github.io/cia-study/` 執行 `tests/browser.cjs`、`tests/full.cjs` 和 `tests/offline.cjs`。離線測試偵測到該參數便略過本機故障注入。若快取版本未更新，先確認 Pages 的檔案和版本一致，切勿清除考生進度。

## 5　官方核對來源

[三科題數及時間](https://www.theiia.org/en/certifications/cia/) · [考綱](https://www.theiia.org/en/certifications/cia/exam-prep-resources/exam-syllabus/) · [考生手冊](https://www.theiia.org/globalassets/site/certifications/certification-candidate-handbook.pdf) · [公開樣題](https://www.theiia.org/en/certifications/cia/exam-prep-resources/exam-review-courses/exam-preparation-and-practice-resources/sample-exam-questions/) · [考試參考書目](https://www.theiia.org/globalassets/site/certifications/certified-internal-auditor/cia-exam-references-v5.pdf) · [專題要求](https://www.theiia.org/en/standards/2024-standards/topical-requirements/) · [全球內部審計準則](https://www.theiia.org/en/content/standards/complete-global-internal-audit-standards/)

繁體考綱 PDF 可分科查閱 [Part 1](https://www.theiia.org/globalassets/site/certifications/certifications/cia/cia-part-1-syllabus-cht.pdf)、[Part 2](https://www.theiia.org/globalassets/site/certifications/certifications/cia/cia-part-2-syllabus-cht.pdf) 和 [Part 3](https://www.theiia.org/globalassets/site/certifications/certifications/cia/cia-part-3-syllabus-cht.pdf)。
