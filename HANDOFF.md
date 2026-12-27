# CIA 備考通 · 開發交接

- **應用倉庫** [heymian-dotcom/cia-study](https://github.com/heymian-dotcom/cia-study)，正式站 <https://heymian-dotcom.github.io/cia-study/>。
- **整合分支** `integrate/cia-study`。已包括 v6 基線 `73bc747`、交接分支 `684db48`、接收端原有版本 `34426ac` 及兩邊合併 `07952ef`。上一交接點 `1d59408`，本輪第二輪校對提交為 `623b272` 至 `f8989f9`，情境題校對提交為 `2b01df3` 至 `6b6b9fb`，第一科基礎、補充及應用題校對提交為 `d3b22d6` 至 `0f01793`，第二科為 `e74e430` 至 `a3a618b`，第三科為 `146f55c` 至 `57d8907`，其後 `d81a605` 統一日常練習用語，`a9ce1b8` 修訂第一科整卷稱謂。
- **不要重做合併，不要用 GitHub 舊版覆蓋**。三方比對 1,270 項的紀錄在交接包 `integration/comparison.json`。

## 1　現況

| 內容 | 數量 |
| --- | ---: |
| 原創四選一題 | 3,307 |
| 日常練習（基礎 666、補充 194、情境 1,251、應用計算 159） | 2,270 |
| 獨立診斷 T 卷（三科 27、17、18） | 62 |
| 九份隔離整卷（第一科每卷 125 題 150 分鐘，第二、三科各 100 題 120 分鐘） | 975 |
| 考點、細項、相關判斷組 | 62、227、383 |

- 每題題幹、選項及四個選項的解析均有中文及英文。中文解析存於題庫檔，英文解析存於 `content/explanations.js`，兩者都按原始選項次序對應。
- 整卷及診斷共 1,037 題已完成第二輪校對。上一輪完成 459 題（第一科 402 題全部、第二科 57 題），本輪完成 `remaining.csv` 所列其餘 578 題（第二科 260、第三科 318）。每題依據的準則或框架記錄於交接包 `integration/reviewed.refs`，並由 `content/standards.js` 的 `additionalReadings` 連到題目。
- 本輪 578 題中 137 題有修改，其餘 441 題核實後無須改動。主要修改如下。
  - `2A3-C10` 原與 `2A3-B1` 重複借款分類情境，改為宣派現金股利對營運資金的影響，計算測試相應更新。
  - `3A3-A1` 原與同卷 `3A3-A6` 以互為鏡像的選項重複考使命與願景，改為考願景的作用。
  - 修正 `2A5-C3` 誤用「採購」、`2A5-A4` 英文理由仍指舊選項、`2B2-B2` 選項中多出空格、`2A3-A5` 不自然的干擾項及 `2A5-B4` 過弱的干擾項。
  - `2B4-B4`、`2C1-B5`、`2C1-A4` 及 `3D1-C5` 改用中性稱謂。
  - 約 120 題的正確選項在中英文都明顯比干擾項長或短，已在不改變意思下調整長度。
- 已用 `scripts/review-cues.py` 重新排序，結果在交接包 `integration/review-12.csv`。本輪 578 題的選項線索差值平均由 0.72 降至 0.64，差值 2 以上由 119 題降至 101 題。這只是編輯篩查，不代表題目對錯或難度。
- 第二、三科整卷及診斷已做跨卷及同卷重複情境掃描，未見其他重複題。
- 日常練習 1,251 道情境題（`content/cases.js`）已逐題校對，第一、二、三科各自完成後分別發佈。每題按相關判斷組把依據的準則或框架記入 `reviewed.refs`。
  - 正確選項在中文或英文是唯一最長或最短的題目由 766 題降至 363 題（中文 468 → 159，英文 554 → 267）。餘下多為數值、單詞概念或角色名稱選項，長短差異來自內容本身。
  - 以「他／她」泛指的 15 題全部改用職稱。外判、行政總裁、合資格、私隱、登入、資訊等港式用語改用通用寫法，並刪去「題中」「題目」等指向題目本身的說法。
  - 擴寫過短的解析（正確理由至少 22 字，干擾理由至少 11 字），以部分正確的做法取代過弱的干擾項。計算題答案及測試核對的措辭保持不變。
- 三科 1,019 道基礎、補充及應用題（`content/foundation.js`、`bank/reinforcement.js`、`content/applied.js`）已用同一方法逐題校對並登記依據，三科各自完成後分別發佈。
  - 正確選項在中文或英文是唯一最長或最短的題目由 668 題降至 13 題（第一科 292 → 3，第二科 163 → 6，第三科 213 → 4；中文 426 → 2，英文 478 → 13），餘下是官方名稱、概念標籤或計算結果。
  - 以「他／她」泛指的題目全部改用職稱，刪去選項中的英文括注及「題干」「本題」等說法，改用通用寫法。少數過弱的干擾項改為易混淆的正式概念，例如 COSO ERM 的「績效」要素。
  - 全部日常練習題（包括情境題）的「有否、電郵、索償、押後、頻密」已改為「是否、郵件、索賠、延後、頻繁」。第一科整卷另有 10 題的「他」改用職稱。

### 學習路線（2026-12-22）

- 路線不另存進度，每次由現有記錄推算，所以舊進度直接生效。新增的資料只有三項，都放在原有存儲鍵內。`lessonsDone` 接受 N1 至 N8，`settings.path` 在選擇「按記錄加速」時存 `fast`，改回時存 `all`，`plan.routes[科目].retake` 存放沒有通過的考試日期及要加強的模組。
- 作答記錄以題組編號前綴分辨來源。`S<考點>-` 是本節練習，`G<模組>-` 是模組檢測，`D<科目>` 是綜合或 7 題練習。改動 `StudyProgress.key` 的格式時要同步更新 `path.js` 的 `scan`。
- 本節練習、模組檢測及綜合練習只從日常題抽取，不會用到整卷及診斷題。
- 錯題當天不會排入複習，隔天起才到期。路線每天最多排 7 題複習。
- 「共同目標日」只用來排序及提醒時間是否足夠。只有各科自己的考試日期才會觸發考前安排及考試日。
- 備考週數是按剩餘工作量的估計，曾用不同正確率、時間及已有刷題記錄的模擬學習者核對，實際多落在顯示範圍內。它不是通過預測。
- 舊的 `planner.js`（按日平均分配章節及積壓清單）已移除，由路線取代。首頁的自測記錄移到「學習報告與備份」。
- 考試指南的事實按 IIA 網頁在 2026-12-22 核對，屬官方規定的項目附 IIA 連結。更新內容時同步修改 `content/path.js` 的 `checked`。

### iPhone 版面（2026-12-22）

- 用戶使用 iPhone Pro Max。`phone.css` 最後載入，只在闊度 860 以下生效，以 440 × 956 及 430 × 932 點為準，向下兼容至 320。電腦及平板版面仍在 `study.css`。
- `--dock` 是底部標籤欄頂端到畫面底部的距離，`--side` 是連安全區在內的左右邊距。新增貼底元件時用這兩個值，不要寫固定數字。
- 做題及複習時標籤欄收起，「下一題」固定在底部，進度條固定在頂部。考場版面仍由 `exam-room.css` 控制。
- 頁面底色改動時，要同步改 `study.css`、`index.html` 的 `theme-color` 與 `applyTheme`、`manifest.webmanifest` 及 `make-icons.cjs` 的啟動畫面底色，否則狀態列會出現色差。`tests/phone.cjs` 會核對。
- WebKit 不會更新已加到主畫面的圖示（bugs.webkit.org 216197），主畫面應用的儲存空間也與 Safari 分開（181849）。換圖示前必須先備份或同步，說明已放在「學習設置」。
- 版面以 Chromium 的 Pro Max 模擬及 WebKitGTK 核對過，未在實機測試。

### 日文用語（2026-12-22）

- 用戶在日本公司工作，希望必要的內容附日文。數據在 `content/japanese.js`，介面及自測在 `japanese.js`，格式說明寫在數據文件開頭。
- 日文絕不可經過 OpenCC，否則「内部監査」會變成「內部監查」一類錯字。所有日文節點都要有 `lang="ja" data-script="fixed"`，中文注釋內的日文一律放在「」內，由 `StudyJapanese.mark()` 處理。`tests/japanese.test.cjs` 及 `tests/japanese.cjs` 會核對。
- 考綱用語的 `at` 是日文考綱細項或準則頁碼，每個詞都在官方 PDF 該處找到原文，讀音用 SudachiPy 及兩名審校核對。帶 `*` 的詞由考綱措辭組合而成，介面會註明。
- 日本實務用語由研究及覆核兩輪得出。日本政府及協會網站在當時環境無法直接打開，依據是搜尋摘錄。日圓費用及修法動向因此沒有寫入應用。《公司法》及 J-SOX 基準改動時須重新核對。
- 新增設定 `settings.ja`，值為 `on` 或 `off`，沒有這個值表示未選過，視為顯示。`settings.path` 同樣存 `fast` 或 `all`。舊版程式會丟掉不認識的設定而保留時間戳，所以合併兩部裝置時，缺少的值以另一部為準，考試未通過記錄 `retake` 亦然。答錯的詞存在本機鍵 `cia_ja_v1`，不同步、不進備份，重設學習數據時清除。自測不寫入任何作答記錄。
- `Objectives.syllabusPages` 加入日文版，考綱原文連結由三個版本增至四個，關閉日文時仍為三個。

### 繁體校正與連續點按（2026-12-22）

- OpenCC 只按詞組轉換，不分詞，曾把「清单只」轉成「清單隻」、「虚假发票」轉成「虛假髮票」、「签批」轉成「籤批」。`language.js` 的 `words` 及 `rules` 在轉換後校正。`tests/language.test.cjs` 會轉換全部內容並核對，加入新內容後要執行。規則不可用 lookbehind，iOS 16.4 之前的 Safari 會無法載入整個檔案。
- `workbook.js` 的點擊保護：換題按鈕按下後 450 毫秒內，同一位置的其他控制項不會反應，避免連點誤答下一題、改掉已存答案或離開總結頁。新增換題按鈕時，要把選擇器加進 `step`。`tests/taps.cjs` 會核對。

### 發佈後的舊首頁（2026-12-22）

GitHub Pages 的首頁可在瀏覽器留存十分鐘。發佈後，未安裝離線版的瀏覽器可能以舊首頁載入新檔案，完整性核對不符而停在「未能載入完整版本」。`index.html` 末段會查一次有沒有新首頁，`cia-build` 不同才以 `?fresh=` 重新開啟，只試一次，成功後移除參數。`tests/offline.cjs` 核對不會循環。GitHub 的快取伺服器不理會該參數，所以發佈後仍要等線上 `sw.js` 和各檔案更新完才算完成。

### iPhone 14 與雙導師

- 目前主要裝置為 iPhone 14（390 × 844，3 倍像素）。用 `node tests/phone.cjs` 測安全區、按鈕、啟動畫面；`SUITE=iphone14 node tests/ai.cjs` 測設定遷移、可見高度縮至 410 點、核對次數、交換分工、盲答隔離和自測不計分。均屬 Chromium 模擬。
- `cia_ai_v1.review` 的 `focus` 只會自動核對錯題點評與該錯題對話的第一個回答，`all` 會核對每一個回答。已有主講設定但未設 review 的裝置維持 `all`。對話依題號、選項次序及本人選項區分，資料只在記憶體，重載即清除。
- `StudyAITeam.drill` 和「弱點新題」共用出題、獨立試答和選項畫面。單題自測不加入背景題組或學習記錄，只有按「出一道新題」才開始。切換分頁保留工作，關閉面板中止未完成的出題。題意不清或答案分歧時不會自動再出一題。

## AI 老師（2026-12-22）

- 登入及加密在 `lock.js`。隨機金鑰加密 API 密鑰（`box`），該金鑰再由「密碼（PBKDF2-SHA-256，60 萬次）＋ passkey 的 PRF 值」經 HKDF 得出的金鑰包住（`wrap`），都用 AES-GCM，存於 `cia_ai_lock_v1`。登入後的內容在記憶體。iPhone 及 iPad 另放在該分頁的 `sessionStorage`（`cia_ai_open_v1`），因為 iOS 會在背景重新載入應用，而 WebKit 只把它放在記憶體；電腦的 Chromium 會寫入硬碟，所以不放。逾時或上鎖後清除，手動上鎖會通知其他分頁。沒有伺服器，保護來自加密，不是畫面。passkey 不支援 PRF 時 `mode` 為 `gate`，只由密碼加密，畫面會照實說明；用不到 passkey 或系統視窗被取消後，才會出現「只用密碼」，並寫明只有一重保護。
- 建立 passkey 後要再登入一次，成功才寫入，並移除應用內舊版的明文密鑰（瀏覽器的檔案可能仍有殘留，所以畫面建議換一條新的）。更改登入會換新的隨機金鑰。已有鎖而未登入時，`store()` 不會覆寫。
- 登入碼（`CIA1.`）是整份 `cia_ai_lock_v1` 的 base64url，只在 `mode` 為 `both` 時提供，否則取得登入碼的人可以離線猜密碼。GitHub 令牌放在 `box` 的 `sync`。`join()` 要登入成功才覆寫本機的鎖。依賴 iCloud 鑰匙圈在兩部裝置給出同一個 PRF 值，未有真機測過。
- 已知限制：`heymian-dotcom.github.io` 下的其他網頁屬同一來源，可以讀取這裡的儲存並使用同一個 passkey，所以另一個應用不可載入第三方腳本。時限只看裝置時鐘，把時鐘調回去可以延長。
- Safari 只接受點擊時直接呼叫 passkey，`make`、`finish`、`open` 之前不可有 `await`。passkey 綁定 `heymian-dotcom.github.io`，換網址要重設。未有真 iPhone，只以 Chromium 的虛擬 passkey 測過（`SUITE=lock`、`tests/lock.test.cjs`）。
- AI 的選項在 `cia_ai_v1`（不再含密鑰），老師對學習者的記錄在 `cia_ai_log_v1`，未完成的草稿在 `cia_ai_draft_v1`（逐項儲存並各有日期：答錯待想的題只保留當天，講解及訪談保留 7 天；分頁只寫自己改過的項目），錄音在 IndexedDB `cia-ai-audio`。以上都不得放入 `C.state`，否則會進入備份和 Gist。重設學習數據會清除後三者，保留登入及密鑰。
- `ai.js` 的 `send()` 是唯一出口。`A.guard()` 在模考進行時擋下所有請求及重試，包括其他分頁。新功能不可繞過它自行 `fetch`。
- AI 不寫入任何作答記錄。第二次選擇、講解及訪談都不影響掌握度。送出題目前要經 `StudyTutor.open()`，未交卷的整卷題目不可送出。
- 提示要經 `leaks()` 核對，不合格會再問一次，再不行就用 `spare()` 的通用提示。不可改用細項規則作後備，該規則常常就是答案。`tests/ai.cjs` 的 `hold` 會以全題庫核對。
- `ai-team.js` 是兩家合作的功能：弱點新題（Claude 出題，OpenAI 盲做，答案一致且判定題目成立才保存）及模考總檢討。工作在背景進行，離開頁面不會停。結果在 `cia_ai_team_v1`，不進 `C.state`，AI 出的題不可寫入作答記錄。`StudyTutor` 的 `second()` 做自動核對，`A.askOther()` 用於訪談點評。Claude 按用戶要求用 `claude-opus-5-6`、`effort: max`。
- 按用戶要求，OpenAI 的文字功能全部用 `gpt-6.3-astra`、`effort: max`、`service_tier: fast`（貴一倍）及 128,000 輸出上限，無回應的時限為 10 分鐘。被拒時依次放棄 fast、改 xhigh、改 medium。語音轉文字及朗讀用專用模型。
- 模型名稱集中在 `ai.js` 的 `houses`。接入時讀取 `/v1/models`，只使用清單內存在的模型，找不到就用下一個。OpenAI 的 `/v1/audio/speech` 在 2027-01-06 停用，朗讀因此使用 `gpt-audio-1.5`。
- 2026-12-22 由 GitHub Pages 網址實測，OpenAI 接受瀏覽器的預檢請求，但密鑰錯誤時的 401 沒有 CORS 標頭，瀏覽器只看到連線失敗。`explain()` 會再讀模型清單來分辨。未有密鑰，未測過真實回答、語音質素及 iPhone 上的錄音和鎖屏播放。
- 日文在模型回答中以 `<ja>` 標示，由 `A.show()` 轉成固定字元的節點。模型回答一律當作文字，不可直接放入 `innerHTML`。

### 用戶偏好

三科一起準備，喜歡正常學習、每組 7 題的刷題及錯題複練。不做 WhatsApp 練習，不靠背閃卡。保留中英對照、繁簡切換、所有舊進度及 9 套獨立模考。日常練習不得抽用整卷。在日本公司工作，必要的內容附日文。主要使用 iPhone 14。

## 2　實作分佈

| 檔案 | 功能及銜接重點 |
| --- | --- |
| `index.html`、`study.css`、`exam.css`、`exam-room.css` | 主頁、路由、精講、進度儲存及合併、Gist、JSON 匯入匯出、手機佈局 |
| `content/lessons.js`、`content/skills.js`、`objectives.js`、`content/decisions.js` | 62 考點、227 細項、383 組判斷及題目歸類 |
| `content/foundation.js`、`content/cases.js`、`content/applied.js`、`bank/reinforcement.js` | 日常練習題。`foundation.js` 保留 v6 的 666 個固定 ID 及原始正確索引 |
| `bank/diagnosis.js`、`bank/part1.js` 至 `bank/part3.js` | 62 道診斷題及九份整卷，日常練習不預先抽用整卷 |
| `content/explanations.js` | 全部 3,307 題四個選項的英文解析，由交接包 `integration/editor.py emit` 產生 |
| `exam.js`、`exam-room.js`、`training.js`、`calculator.js` | 組卷、作答、重新排列選項、計時、標記、計算器、草稿恢復及交卷分析 |
| `adaptive.js`、`workbook.js`、`rounds.js`、`review.js`、`coach.js` | 每組 7 題刷題、錯題及不確定題間隔換題、閉卷複習及今日建議 |
| `path.js`、`path-view.js`、`content/path.js` | 學習路線。`path.js` 只放規則（可在 Node 測試），由作答記錄推算階段、下一步及題組。`path-view.js` 是首頁下一步、路線頁、入門短文及考試指南的介面。`content/path.js` 是 8 篇短文、11 個模組導讀及考試指南的雙語內容 |
| `plan-view.js`、`calendar.js` | 三科日程、題量估算、整卷預留時間及重考日期 |
| `guide.js`、`content/methods.js`、`topical.js` | 35 組情境對照、40 個方法精解、42 組換數練習、4 項專題要求共 12 道判斷 |
| `language.js`、`terms.js`、`reader.js`、`vendor/` | 內置 OpenCC、145 組繁體考綱用詞、中英精讀。保留授權文件 |
| `japanese.js`、`content/japanese.js` | 日文用語、官方日文標題、每日三詞及自測 |
| `lock.js`、`ai.js`、`tutor.js`、`ai-page.js`、`content/scenes.js` | AI 老師。`lock.js` 是登入及密鑰加密。`ai.js` 是 OpenAI 及 Claude 的請求、密鑰、錄音及顯示。`tutor.js` 是答錯先想、問老師及麥克風。`ai-page.js` 是 `#/learn/ai` 各頁。`scenes.js` 是訪談情境 |
| `content/standards.js`、`content/flashcards.js` | 52 項 GIAS 準則、9 個框架、460 個雙語詞條及延伸閱讀連結 |
| `progress.js`、`notebook.js`、`offline.js`、`sw.js`、`scripts/release.cjs` | 舊進度相容、備份、離線快取及完整性。任何上線檔案變動都要重新產生清單 |
| `scripts/icon.svg`、`scripts/make-icons.cjs`、`icon-512.png`、`icon-192.png`、`apple-touch-icon.png`、`splash/` | App 圖示及 iPhone 啟動畫面。三段圓弧代表三科，顏色與應用內三科一致，勾代表通過。源檔是 `icon.svg`，`board.js` 的 `logo()` 及首頁進度環用同一圖形。改圖後執行 `node scripts/make-icons.cjs`，再執行 `node scripts/release.cjs`。已裝到主畫面的圖示不會自動更新，見下方「iPhone 版面」 |

### 資料不可混用的地方

- `content/*.js` 的 `answer` 從零起算，`whyWrongZh` 與四個原始選項逐項對應。`bank/*.js` 每行為 `ID | 中文題幹 | 英文題幹 | 正解 | 干擾項 | 干擾項 | 干擾項`，每個選項是 `中文~英文~中文理由`。文字內不可使用分隔符。前端每次作答重新排列並記錄原始索引，解析不要引用固定答案字母。
- 不要改穩定題號、原始正確索引及存儲鍵。本機進度 `cia_study_app_v1`，同步設定 `cia_study_sync_v1`，計時草稿 `cia_exam_v2`，繁簡偏好 `cia_script`。AI 的三個鍵見「AI 老師」。不要清空學習數據。若大幅改變已發佈題目所測能力，應保留在同一考點及判斷組內。
- 中文源為簡體，運行時轉繁體。整卷中文正解理由至少 30 字、干擾理由至少 14 字。英文理由至少 17 字符並以句末標點結束。

## 3　校對工作流程

編輯底稿不在本倉庫，隨交接包的 `integration/` 提供，勿發佈到 Pages。工具放在應用倉庫旁邊的 `integration/` 內運行，並讀寫相鄰的 `../cia-combined/`。

```sh
node editor-db.cjs
python3 forms.py list 3D8 16 re
python3 polish11.py get '2A3-C10 2B5-A2' 2 re rank 0
# 寫 pending.psv 後
python3 polish11.py save
python3 forms.py pass 3D8 'A1,B1:15.2'
python3 forms.py emit
node editor-db.cjs
python3 editor.py emit
cd ../cia-combined && node scripts/release.cjs && node --test tests/*.test.cjs
```

編輯工具以 0 表示正確項，1 至 3 為原始順序循環後續的干擾項，與考生看到的次序無關。`pending.psv` 每題一行題號，之後只列要改的選項，空欄保留原值。直接手改應用題庫時須同步編輯底稿，否則再次運行會覆蓋。`tests/engine.test.cjs` 對部分計算題及四道關鍵題的措辭有獨立檢查，改題後要一併核對。

## 4　下一步

1. **專題要求日期。** 2026-12-21 已重核 IIA 專題要求頁及考試參考書目，書目仍為 V5.5.2026.10.15。網絡安全、第三方、組織行為、組織韌性的生效日（2026-02-05、2026-09-15、2026-12-15、2027-04-30）及開考月份（第三方 2027 年 3 月、組織行為 6 月、組織韌性 10 月）與 `topical.js` 一致。新發佈的反腐敗專題要求於 2027-11-23 生效，尚未列入考試參考書目，已在計劃頁另列，不計入考期範圍。人才管理仍屬即將發佈。IIA 政策為生效至少六個月後才出題。每次發佈前查看 IIA 最新公告。
2. **真機驗收。** 尚未用真實 iPhone 或 iPad Safari 及個人 Gist 同步驗收。
3. **日常練習校對。** 2,270 道日常練習題已全部逐題校對，`reviewed.refs` 已為全部 3,307 題登記依據。情境題仍有 363 題的正確選項在中文或英文是唯一最長或最短，多為數值、單詞概念或角色名稱，如要再平衡可按基礎題的方法處理。整卷、診斷及課文仍有少量「有否」「電郵」等書面用語，可按需要統一。
4. **中性稱謂。** 全部 3,307 題已改用職稱或中性寫法，中英文均無以「他／她」或 he／she 泛指的人物。

## 5　驗證

本輪使用 Node 22、Playwright 1.63 及 Chrome for Testing 158。瀏覽器測試會建立臨時本機伺服器和獨立瀏覽器資料，毋須真實令牌。`CHROME` 須指向 Chromium 可執行檔，預設 `/usr/bin/chromium`。`migration.cjs` 及 `handoff.test.cjs` 要求 Git 歷史包括 `73bc747`。

```sh
set -e
node scripts/release.cjs
node scripts/release.cjs --check
node --test tests/*.test.cjs
for t in browser full offline migration progress rounds sync calendar room review workbook bilingual reading methods route phone japanese taps ai; do node "tests/$t.cjs"; done
git diff --check
```

正式發佈只把應用倉庫快進推送到 `main`，不得強推。若遠端有新工作，先合併再全套重測。發佈後設定 `CIA_URL=https://heymian-dotcom.github.io/cia-study/` 再跑 `tests/browser.cjs`、`tests/full.cjs` 及 `tests/offline.cjs`，並比較線上 `sw.js` 的離線版本與本地是否一致。若快取未更新，先確認 Pages 檔案一致，切勿清除考生進度。

## 6　官方核對來源

[三科題數及時間](https://www.theiia.org/en/certifications/cia/) · [考綱](https://www.theiia.org/en/certifications/cia/exam-prep-resources/exam-syllabus/) · [考生手冊](https://www.theiia.org/globalassets/site/certifications/certification-candidate-handbook.pdf) · [公開樣題](https://www.theiia.org/en/certifications/cia/exam-prep-resources/exam-review-courses/exam-preparation-and-practice-resources/sample-exam-questions/) · [考試參考書目](https://www.theiia.org/globalassets/site/certifications/certified-internal-auditor/cia-exam-references-v5.pdf) · [專題要求](https://www.theiia.org/en/standards/2024-standards/topical-requirements/) · [全球內部審計準則](https://www.theiia.org/en/content/standards/complete-global-internal-audit-standards/)

繁體考綱 PDF 可分科查閱 [Part 1](https://www.theiia.org/globalassets/site/certifications/certifications/cia/cia-part-1-syllabus-cht.pdf)、[Part 2](https://www.theiia.org/globalassets/site/certifications/certifications/cia/cia-part-2-syllabus-cht.pdf) 和 [Part 3](https://www.theiia.org/globalassets/site/certifications/certifications/cia/cia-part-3-syllabus-cht.pdf)。練習分數不能換算為官方 250 至 750 分，亦不承諾真題相似度或通過率。
