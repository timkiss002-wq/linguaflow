# LinguaFlow

> Lộ trình IELTS 6.5 cá nhân: Reading + Writing, từ 14/11/2026 đến 15/04/2027.

## Lộ trình (từ 11/2026)

LinguaFlow giờ chỉ dạy **tiếng Anh, IELTS Reading và Writing**. Tiếng Trung, Listening, nghe – chép chính tả và bài
kiểm tra trình độ thích ứng cũ đã được bỏ (đường dẫn cũ chuyển về trang mới).

- **Hôm nay** (`/dashboard`, từ 02/01/2027 là **quán cà phê**):
  - **Câu ngữ pháp mỗi ngày**: mở trang là có một người trong quán nói một câu còn thiếu, chọn một trong ba gói đường (phím 1–3).
    Sai thì hiện ngay giải thích: điều cần nhớ, lý do của từng lựa chọn, công thức, câu tương tự. Mỗi ngày một câu theo lịch; bấm
    **Câu khác** mới có thêm (câu sai từ hôm trước quay lại trước). 100 câu, mỗi cấu trúc IELTS 5 câu: sửa `content/daily/cafe.txt` →
    `node scripts/build-cafe.mjs`, thu giọng bằng `scripts/build-voices.py`; hết thì tới trắc nghiệm của 20 cấu trúc. Lưu ở `cafe:v1`.
    Cách chọn câu: `src/lib/cafe/`.
  - **Phiếu** kẹp ở mép quầy là kế hoạch của ngày (việc còn nợ làm trước); cốc cà phê phin đầy dần theo số việc đã xong. Danh sách đầy đủ
    (xem từ, đánh dấu xong, học vượt) ở ngay dưới quán.
  - Quán vẽ bằng SVG trong `src/features/cafe/`: sáng, trưa, chiều, tối theo giờ máy; nắng, mây, mưa theo ngày. Mọi chuyển động dừng khi
    người dùng tắt hiệu ứng trong hệ điều hành, khi bấm nút dừng, hoặc khi quán ra khỏi màn hình. Nhạc chỉ bật khi bấm.
- **Lộ trình** (`/lo-trinh`): 3 giai đoạn — Nền tảng (16/11 → 10/01: ngữ pháp, 15 từ/ngày), Luyện tập
  (11/01 → 07/03: Reading theo dạng câu, Writing theo khung, 12 từ/ngày, nghỉ Tết 04–14/02), Thi thử (08/03 → 15/04).
  Mỗi ngày (`/lo-trinh/:date`) có danh sách việc, link tới bài tập và danh sách từ cần học. Không khóa theo lịch: học xong ngày trước là mở được ngày sau (học vượt).
- **Ngữ pháp** (`/grammar`, từ 02/01/2027), ba mục:
  - **Bài trong sách** (`/grammar/sach/:bài`): 80 bài của sách PDF "IELTS Academic: Foundation to Band 7.0", giữ nguyên số bài,
    gồm 11 bài người học tự gửi. Làm cả bài trên một trang, bấm Kiểm tra một lần (điểm là lần đầu), đáp án và lý do hiện ngay
    dưới từng câu, rồi chỉ làm lại câu sai. Bài viết và nói có bài mẫu mở sau khi làm. 9 bài đọc nằm trong mục Reading
    (`content/ielts-tests/book-units.json`, `reading-3.json`). Nội dung: `content/book/*.json`, hình: `public/book/`; cách chấm:
    `src/lib/book/`; giao diện: `src/features/book/`. Bài đang làm dở lưu ở `sach:v1`.
  - **Cấu trúc IELTS** (`/grammar/:cấu-trúc`): 20 cấu trúc câu ZIM dạy cho IELTS Writing và Speaking, chia 5 nhóm. Mỗi cấu trúc có
    công thức, ví dụ theo Task, lỗi hay gặp, 10 câu trắc nghiệm, 4 câu viết lại và link bài ZIM; câu luyện tự soạn. Sửa ở
    `content/grammar/structures.txt` → `node scripts/build-grammar.mjs`.
  - **Trò chuyện**: 9 tình huống (`content/daily/scenes.txt` → `node scripts/build-scenes.mjs`).
  Bài ngữ pháp mỗi ngày (`/ngu-phap/:date`, `src/lib/grammar-ways/`) và phần ngữ pháp của Lộ trình dùng 62 điểm của 20 cấu trúc này.
  Các bài cũ (16 chủ điểm + dịch câu, trắc nghiệm ngữ pháp, Sửa lỗi sai, Câu chuẩn S-V-O, phần ngữ pháp của Bài tập tổng hợp) đã
  xóa ngày 02/01/2027; đường dẫn cũ chuyển về trang mới. Tiếng Anh CNTT (`/tieng-anh-cntt`) giữ nguyên.
- **Từ vựng**: `content/roadmap/vocab.json` lấy từ Google Sheet "Vocab Ielts" (tuần 1–10 + "Ielts reading chưa thuộc";
  từ đã Check TRUE không xếp lại) và 143 từ bổ sung (Media, Urbanisation, Globalisation & Tourism, Science). Nút "Thêm
  vào Sổ từ" nhập từ của ngày vào sổ; "Rút … từ" đưa các từ của ngày ra khỏi sổ để dành học sau; việc từ vựng tự đánh dấu xong khi mọi từ đã được ôn.
  Đây là **từ vựng thụ động** (chỉ cần nhận ra khi đọc: Anh → Việt, từ đồng nghĩa, đoán loại từ từ đuôi).
- **Từ vựng chủ động** (`content/roadmap/active-vocab.json`, bản giống hệt trong các tab "CĐ 01–18" của Google Sheet):
  ~510 collocation cho Writing theo 18 chủ đề (15 chủ đề có tuần trong lộ trình, 3 chủ đề tự học thêm). Thứ Hai – thứ
  Bảy của giai đoạn 1–2, mỗi ngày 5 cụm + bài **dịch câu với cụm từ** (`/viet-cau/:date`): mỗi cụm 3 câu tiếng Việt đơn
  giản (`content/roadmap/active-sentences.txt` → `node scripts/build-active-sentences.mjs` → `active-sentences.json`),
  dịch sang tiếng Anh, chấm đúng / sai ngay trên máy với đáp án mẫu, có gợi ý; xong khi đúng ngay lần đầu ≥ 80%. Hiện có
  câu cho mọi tuần của lộ trình (1.305 câu); cụm chưa có câu thì dùng câu ví dụ tiếng Việt. Tuần 5 là **Work & Career**, tuần 14
  là **Life & Lifestyle** (Tourism chuyển sang phần tự học).
- **Writing tuần** (`content/roadmap/writing-weeks.txt` → `node scripts/build-writing-weeks.mjs`): mỗi tuần có từ vựng chủ
  động một chủ đề Writing gồm 8 họ từ chọn lọc (**Word form tuần**, `/word-form/:date`: bảng từ rồi 16 câu điền dạng từ, chấm
  chặt) và **đoạn văn tuần** (`/writing-tuan/:date`): dịch đoạn văn mẫu từng câu — mỗi câu chỉ dùng cụm từ, word form, từ bổ
  sung / phrasal verb / idiom đã học đến tuần đó (có test kiểm tra) — rồi tự viết 120–150 từ cho đề thứ hai, máy đánh dấu từ
  của tuần đã dùng. Giai đoạn 1: thứ Bảy + Chủ nhật; giai đoạn 2: thứ Năm + thứ Bảy (tuần Tết: thứ Tư). Đề viết theo khung /
  thi thử giai đoạn 2–3 được chọn theo chủ đề đã học (technology, education, career, urban, life).
- **Dịch ví dụ** (`/dich-vi-du/:date`, 11/2026): ví dụ của từng từ / cụm học trong ngày được cho bằng tiếng Việt
  (`content/roadmap/example-vi.json`), dịch lại sang tiếng Anh, bắt buộc dùng đúng từ đó. Hiện có bản Việt cho 4 tuần đầu
  (16/11 → 13/12); ngày chưa có bản Việt thì không xếp bài.
- **Ôn từ trong ngữ cảnh** (`/bai-tap?de=on-tu-1`, `on-tu-2`, 12/2026): Luyện thi → Bài tập tổng hợp → "Ôn từ 1", "Ôn từ 2".
  Mỗi bài 34 câu, chỉ hỏi từ có trong `content/roadmap/vocab.json` (có test kiểm tra): 10 câu CLOSEST, 10 câu OPPOSITE, một
  đoạn điền 8 ô, một bài đọc với đoạn tóm tắt 6 ô kéo thả từ 11 cụm. Chấm xong có nghĩa của từng lựa chọn, câu chứa đáp án
  trong bài đọc với các cặp paraphrase cùng màu. Làm xong phần nào, từ cùng nghĩa / trái nghĩa của phần đó hiện trong **Bảng
  paraphrase** và lưu được vào Sổ từ. Nội dung: `content/exercise-sets/vocab-*.json`; logic: `src/lib/vocab-context/`.
- **Kiểm tra trình độ** (`/lo-trinh/kiem-tra`): bài làm ngày 14/11/2026, làm lại 10/01 và 07/03, so với lần đầu.
- Logic lộ trình: `src/lib/roadmap/plan.ts` (thuần, có test), tiến độ: `src/lib/roadmap/progress.ts` (lưu trong trình duyệt).

## Trang tiếng Đức (`/de`, 1/2027)

Tiếng Đức từ con số 0 tới phần cơ bản của A1, khoảng 15 phút mỗi ngày: ôn từ đến hạn rồi học bài tiếp theo. Menu: Hôm nay, Phát âm,
Từ vựng (Sổ từ | Ôn tập), Ngữ pháp, Hội thoại; cùng giao diện với trang tiếng Anh.

- **Phát âm**: 4 bài (`src/lib/de/sounds.ts`) và bảng chữ cái, cách đọc ghi cho người Việt.
- **30 bài**, mỗi bài 10 từ (danh từ kèm der / die / das, mỗi giống một màu), 1 điểm ngữ pháp và 1 hội thoại người học tự chọn câu trả lời.
  Bài sau mở khi xong cả 3 phần của bài trước.
- Nội dung viết ở `content/de/a1-*.txt`, dựng thành `a1.json` bằng `npx vite-node scripts/build-de-a1.ts`; script báo lỗi nếu câu nào
  dùng từ chưa dạy tới bài đó.
- **Ôn tập**: từ theo lặp lại ngắt quãng, 3 bước (chọn nghĩa → der/die/das hoặc nghe chọn từ → gõ lại); câu ngữ pháp làm sai quay lại
  từ hôm sau cho tới khi đúng ngay lần đầu.
- Tiến độ ở `de:v1` trong trình duyệt, đồng bộ theo tài khoản qua `progress_sync` nên không cần migration mới (`src/lib/de/progress.ts`).
- Từ, câu và hội thoại tiếng Đức có giọng thu sẵn (`public/sounds/talks-de`); tên chữ cái do máy đọc. Hội thoại tiếng Hàn cũng có (`talks-ko`).
  Thu thêm bằng `scripts/build-voices-ko-de.py` (Supertonic 3); câu chưa thu thì máy đọc, máy không có giọng thì hiện bằng chữ.
- **Hội thoại tình huống** tiếng Đức (13) và tiếng Hàn (16) như bên tiếng Anh: `content/de|ko/scenes.txt`, sửa xong chạy
  `npx vite-node scripts/build-scenes-ko-de.ts`. Mở khi học xong từ vựng và ngữ pháp tới bài ghi ở đầu tình huống. Tiến độ: `de-talk:v1`, `ko-talk:v1`.

## Trang tiếng Hàn (`/ko`, 12/2026)

Học Hangul từ con số 0, chuyển bằng nút **EN / 中文 / 한국어 / DE**. 8 bài (10 nguyên âm cơ bản → phụ âm → nguyên âm ghép →
phụ âm căng → phụ âm cuối → 10 từ đầu tiên, `src/lib/ko/hangul.ts`), mỗi bài 4 bước: nghe → chọn chữ, nhìn chữ → chọn cách
đọc, nghe → gõ, ghép khối. Có bàn phím Hàn trên màn hình. Ôn theo lặp lại ngắt quãng (bảng `ko_cards`). Trang Bảng chữ:
cách đọc từng chữ cho người Việt + ô ghép khối thử.

Sau bảng chữ là lộ trình **TOPIK I** (`/ko/so-cap`): 60 buổi, thứ 3 và thứ 7, mỗi buổi 4 phần × 15 phút (từ vựng, ngữ pháp, hội thoại,
ôn). 1.666 từ, mỗi từ một câu ví dụ chỉ dùng từ đã học tới buổi đó; 120 mẫu ngữ pháp; 60 hội thoại tự chọn câu trả lời.

- **Sổ từ** (`/ko/tu-vung`): từ đã học, câu ví dụ, lịch ôn, từ hay quên. **Ôn tập** (`/ko/so-cap/on`): mỗi từ 3 bước (nghĩa → điền vào
  câu → nhớ lại từ), thêm tối đa 5 câu ngữ pháp từng sai từ hôm trước.
- **Ngữ pháp** (`/ko/ngu-phap`), **Hội thoại** (`/ko/hoi-thoai`, chung `src/features/talk` với tiếng Đức).
- **Luyện đề** (`/ko/de-thi`): 6 đề × 20 câu (8 nghe, 12 đọc) theo dạng câu TOPIK I, đề N mở khi xong buổi N×10; nộp bài mới biết đúng sai.
- Nội dung: `content/ko/topik1/*.txt` (buổi học), `examples/*.txt` (câu ví dụ theo thứ tự từ), `replies.txt` (câu trả lời sai của hội thoại),
  `tests.txt` (đề). Sửa xong chạy `python3 scripts/build-ko-topik1.py`. Mã từ theo vị trí (`ko-tNN-MM`): từ mới ở các buổi đã học chỉ
  thêm vào cuối.
- Lưu: từ ở `ko_cards`, phần đã học ở `ko_lesson_parts` (buổi + 100), câu ngữ pháp sai và điểm đề ở `ko:v1` (`progress_sync`).

## Trang tiếng Trung (`/zh`, 12/2026)

Web học chữ Hán riêng, chuyển qua lại với trang tiếng Anh bằng nút **EN / 中文** trên thanh bên trái; cùng màu, cùng menu
và cùng trang Từ vựng với tiếng Anh.

- **Từ vựng** có hai tab như tiếng Anh (thêm tab Đục lỗ, xem dưới), và là đúng các trang đó (`VocabularyPage`, `VocabularyPracticePage`, `ReviewPage`)
  mở với `<StudyLanguageProvider lang="zh">`: **Sổ từ** (`/zh/tu-vung`, Luyện gõ từ ở `/zh/tu-vung/luyen`) và **Ôn tập**
  (`/zh/on-tap`). Từ nằm chung bảng `vocabulary` với tiếng Anh (`language = 'zh'`), mỗi trang chỉ hiện từ của tiếng đó.
  Sửa một trang là sửa cho cả hai; chỗ khác nhau chỉ là chữ trên trang và vài quy tắc cho chữ Hán bên dưới.
- Mỗi lượt ôn 10 từ, 3 bước: nhìn chữ Hán chọn nghĩa → điền chữ Hán vào câu (từ có câu ví dụ) → nhìn nghĩa gõ lại chữ Hán.
  Pinyin và tiếng chỉ hiện sau khi trả lời. Gõ một từ khác trong sổ có nghĩa y hệt (大概 / 大约 = khoảng) không tính là sai.
  Có thêm Lật thẻ nhanh. Lịch ôn dùng cùng cài đặt với phần tiếng Anh.
- **Lộ trình theo đề thi HSK 3.0** (đề cương 11/2025, thi từ 12/2026), tới HSK5. `content/zh/hsk3.json` là 130 từ HSK1–3 còn
  thiếu, `hsk4.json` 550 từ, `hsk5.json` 1.480 từ, xếp thành bài 10 từ theo chủ đề (13 + 55 + 148 bài, 2 bài một ngày). Từ cùng
  cấp mà người học đã biết từ trước (`known` trong mỗi file: HSK1–3 bản cũ và từ đã tích trong sheet) không dạy lại, chỉ đếm vào
  tiến độ; ở **Lộ trình** xem được danh sách này và đưa từ đã quên vào Sổ từ. Mã từ (`h4-0001`) tính từ chỗ đứng khi nạp
  (`makeBook`), không lưu ở đâu: Sổ từ nhận từ theo chữ Hán, nên đổi thứ tự hay danh sách không mất tiến độ.
- Mỗi từ có 2 câu ví dụ, ít nhất 1 câu đục lỗ và 1 câu đọc hiểu (`choice.txt` cho HSK3–4, `choice5.txt` cho HSK5); mọi câu chỉ
  dùng từ đã biết (`base.json`), từ đứng trước nó trong lộ trình và chính nó: `src/lib/hsk/need.ts` tách câu thành từ, script và
  test kiểm tra. `syllabus.json` (từ của đề thi theo cấp) và `base.json` chỉ dùng cho script và test.
- Từ học trước khi đổi sang HSK 3.0 vẫn ở Sổ từ và vẫn ôn như cũ: `extra.json` giữ nghĩa các câu ví dụ cũ, `choice-old.txt` giữ câu
  đọc hiểu của chúng.
- Mỗi ngày 20 từ mới (đổi được). Bấm "Học N từ mới" ở **Hôm nay** (hoặc một phần từ mới ở **Lộ trình**) thì các từ tiếp theo
  của lộ trình vào Sổ từ (topic HSK3/4/5) rồi học ở Ôn tập; "Mở khóa thêm" lấy 20 từ của ngày hôm sau.
- **Chuyển tiến độ cũ**: bản đầu của trang tiếng Trung lưu tiến độ ở `hsk_cards` và `hsk_review_inputs`. Lần đầu mở trang, app
  chép sang Sổ từ (lịch ôn, số lần quên, mức gõ, Check); hai bảng cũ giữ nguyên. Những lần sau chỉ lấy phần làm thêm trên
  trang cũ, nên từ đã xoá khỏi sổ không quay lại (`planMove` trong `src/features/hsk/notebook.ts`, có test).
- **Đục lỗ** (`/zh/duc-lo`, bài mỗi ngày ở `/zh/duc-lo/hom-nay`): như câu đục lỗ bên tiếng Anh nhưng kéo thả. 2.598 câu; câu và khung
  từ chỉ dùng từ đã biết và từ của lộ trình, và câu chỉ mở khi mọi từ của lộ trình trong đó đã học. Trang tổng hợp chia theo chặng
  của lộ trình (HSK3, HSK4 phần 1–5, HSK5). Mỗi ngày 3 câu: câu sai quay lại hôm sau, tối đa một câu đúng đến hạn (2, 4, 7, 15, 30
  ngày), còn lại là câu mới của từ vừa học. Câu viết ở `content/zh/gap.txt`; sửa xong chạy `npx vite-node scripts/build-zh-gap.ts`
  (kiểm tra luật trên rồi ghi `gap.json` kèm pinyin). Mã câu là khối + thứ tự trong khối, kết quả ghi theo mã đó nên đừng đổi chỗ
  câu. Tiến độ ở `zh-gap:v1`, đồng bộ theo tài khoản. Logic: `src/lib/hsk/gap.ts`; phần kéo thả dùng chung với IELTS
  (`src/features/vocab-context/wordBox.tsx`).
- **Ngữ pháp · Sắp xếp câu** (`/zh/ngu-phap`, bài mỗi ngày ở `/zh/ngu-phap/hom-nay`): 54 điểm ngữ pháp, 339 câu xếp bằng kéo thả
  (排列词语成句). Mỗi ngày đọc 1 điểm mới rồi xếp 5 câu: câu của điểm đó và tối đa 2 câu ôn (sai → hôm sau; đúng → 2, 4, 7, 15, 30
  ngày). Dồn từ 3 câu sai thì hôm đó chỉ ôn. Câu chỉ dùng từ đã biết và từ của lộ trình đã học; điểm mở khi có ít nhất 3 câu mở. Nội dung ở
  `content/zh/arrange.txt` (kèm các thứ tự khác cũng đúng); sửa xong chạy `npx vite-node scripts/build-zh-arrange.ts`, câu mới thêm vào
  cuối mỗi điểm vì số thứ tự là mã câu. Tiến độ ở `zh-arrange:v1`, đồng bộ theo tài khoản. Logic: `src/lib/hsk/arrange.ts`.
- **Hội thoại** (`/zh/hoi-thoai`): như hội thoại tiếng Anh (chung `src/features/scenes`): nghe, chọn cách nói, nghe lại rồi nói theo;
  không chấm điểm, không thu âm. 24 tình huống × 6 lượt, mỗi tình huống mở khi đã học hết từ của lộ trình trong đó (`need`). Nội dung ở
  `content/zh/scenes.txt`; sửa xong chạy `npx vite-node scripts/build-zh-scenes.ts` (kiểm tra từ, ghi pinyin), rồi
  `scripts/build-voices-zh.py` để thu câu mới (giọng Kokoro, `public/sounds/talks-zh`); câu chưa thu thì máy đọc. Tiến độ ở `zh-talk:v1`,
  đồng bộ theo tài khoản. Logic: `src/lib/hsk/talks.ts`, phần chung `src/lib/talks`, `src/features/scenes`.
- **Ôn luyện HSKK** (`/zh/hskk`): 45 đề nói theo cấp HSK (HSK4: 30, HSK5: 15, `content/zh/hskk.json`; 10 đề HSK6 cũ chỉ còn để hiện bài đã lưu), không AI,
  không micro. 8 phút: 1 phút xem gợi ý (cách triển khai, ý tưởng, từ nên dùng) → gợi ý ẩn → 7 phút gõ bài.
  Hết giờ (hoặc nộp sớm) bài tự lưu vào bảng `hskk_answers`, không chấm điểm. Đề gợi ý hôm nay ưu tiên đề có nhiều từ đã học.
- **Luyện thi CSCA** (`/zh/csca`): bản web của hai tài liệu PDF (`public/csca/`, tải được ở từng môn), cùng thứ tự câu và đáp án.
  Tiếng Trung xã hội: 14 chặng, mỗi chặng 10 từ → điền 10 câu, thêm 10 từ → điền 10 câu, rồi câu dạng đề; đề nâng cao 40 câu, 45 phút.
  Toán bằng tiếng Trung: 14 chặng, mỗi chặng 10 thuật ngữ + công thức → nối nghĩa, rồi 8 câu trắc nghiệm; đề thi thử 48 câu, 60 phút; bảng
  số cần thuộc. Các chặng không khóa. **Từ CSCA không nằm trong bảng `vocabulary`**: 420 từ có Sổ từ CSCA và Ôn từ CSCA riêng, không
  tính vào Sổ từ, Ôn tập hay mục tiêu ngày của HSK. Câu làm sai được giữ lại tới khi đúng ngay lần đầu. Nội dung:
  `content/csca/chinese.json`, `math.json` (sửa trực tiếp, `src/lib/csca/csca.test.ts` kiểm tra); công thức vẽ bằng KaTeX. Mã câu (`x1-21`)
  và chữ Hán của từ là khóa tiến độ nên đừng đổi. Tiến độ ở `csca:v1`, đồng bộ theo tài khoản, không cần migration.
- Logic: `src/lib/hsk/` (danh sách, mục tiêu ngày, lộ trình, ngữ pháp, HSKK) và `src/features/hsk/notebook.ts` (danh sách ↔
  Sổ từ), đều có test. Mục tiêu ngày lưu ở bảng `hsk_settings`.

LinguaFlow is a web app for learning **English** and **Chinese (Simplified, with Pinyin, HSK 3–6)** by
dictation: listen to one sentence read aloud, type what you hear, and see exactly what you
missed. Saved words are reviewed later as flashcards with spaced repetition.

Audio comes from the browser's built-in text-to-speech, so every sentence matches its audio exactly
and no video or audio files are stored. (Video lessons were dropped in M3 — see
[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md#quyết-định-m3-bỏ-video).)

Architecture, database design and the milestone plan: **[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)**.

## Status

| Milestone | Scope | Status |
|---|---|---|
| M0 | Analysis, architecture, database schema + RLS | ✅ Done |
| M1 | Project setup, authentication, app layout, settings, basic dashboard | ✅ Done |
| M2 | Library, detail page, favorites, My Learning | ✅ Done |
| M3 | Text-to-speech lessons (replaces video), voice settings, Pinyin | ✅ Done |
| M4 | Dictation Room + answer checking (EN words, ZH characters/tones) | ✅ Done |
| M5 | Vocabulary sheet (incl. *Ôn từ vựng* → TRUE/FALSE *Check*), word lookup, context, CSV import/export, typing practice — [design](docs/VOCABULARY.md) | ✅ Done |
| M5b | IELTS word forms: 104 word families, family cards, wrong-type warnings, 4 drills, weak spots, `word_form` errors in dictation — [design](docs/VOCABULARY.md#4-word-form-cho-ielts) | ✅ Done |
| M6 | Flashcard review: SM-2 or fixed intervals (like the learner's sheet), daily new-card limit, word→meaning / meaning→word, forecast | ✅ Done |
| M7 | Dashboard (goal, 6 tiles, study-time chart, EN vs 中文), Statistics (accuracy per week, mistake types, confused pairs), forgot/reset/change password, CI, deploy guide | ✅ Done |
| P1 | Learning profile & goals (IELTS / HSK 2.0 / HSK 3.0 / CEFR), onboarding wizard, official HSK word list (11,470 words), goal progress & recommended lessons — [design](docs/PERSONALIZATION.md#10-p1--đã-triển-khai) | ✅ Done |
| P2 | Strengths & weaknesses page: Chinese mistakes by Pinyin (tone / initial / final / same-sound), English endings & small words, word forms, forgotten words, best study time, same-sound character drill — [design](docs/PERSONALIZATION.md#11-p2--đã-triển-khai) | ✅ Done |
| P3 | Level test: adaptive placement + 2-weekly check-in per skill (Elo), 110-question bank, 27 grammar points, answers graded on the server — [design](docs/PERSONALIZATION.md#12-p3--đã-triển-khai) | ✅ Done |
| P4 | Today's plan on the dashboard: due reviews, level test / check-in, one weak spot, an i+1 lesson — sized to the daily goal, with reasons, auto-ticked, skips and rest days adapt it; dictation keeps the listening level current — [design](docs/PERSONALIZATION.md#13-p4--đã-triển-khai) | ✅ Done |
| P5 | Writing in English or 中文: 28 prompts picked by level, interests and exam (HSK / IELTS), notebook words as targets, drafts, automatic analysis without AI (length, sentences, variety, linking words, HSK levels of words, form checks), comparison with earlier texts, in the daily plan — [design](docs/PERSONALIZATION.md#14-p5--đã-triển-khai) | ✅ Done |
| P6 | ~~AI feedback on writing~~ — **removed 11/2026** (no API available); was: Gemini via a Supabase Edge Function, key on the server): scores on IELTS / HSK criteria, sentence corrections with Vietnamese explanations, improved version; validated against the text, cached, daily limit, opt-in with a privacy notice; repeated error types feed Strengths & Weaknesses — [design](docs/PERSONALIZATION.md#15-p6--đã-triển-khai), [setup](docs/DEPLOY.md) | ❌ Removed |
| W1 | IELTS Task 2 guided writing: one fixed frame per question type (agree, discuss, advantages, problem–solution, two-part), 10 model essays at bands 5.5 / 6.5 / 7.5 with Vietnamese sentences; frame drill, sentence-by-sentence translation with instant checking and fading hints, then save → analysis + AI band score — [design](docs/PERSONALIZATION.md#16-w1--viết-theo-khung-ielts-task-2) | ✅ Done |
| W2 | IELTS Reading & Listening practice tests (written for LinguaFlow): a full Academic Reading test (3 passages) and a full Listening test (4 parts, read by text-to-speech with a voice per speaker); exam mode (timer, listen once) or practice by part; automatic marking with word limits, band estimate, Vietnamese explanation and highlighted evidence for every question; history and weak question types (also on Strengths & Weaknesses) — [design](docs/PERSONALIZATION.md#17-w2--luyện-đề-ielts-reading--listening) | ✅ Done |
| W3 | IELTS Writing exam mode and recurring mistakes: Task 2 under exam conditions (40-minute countdown that survives reloads, no help, automatic submission when time is up, AI band score requested straight away); a "My mistakes" page with AI band per criterion over time, the error categories you repeat most with your own examples, and a drill in which you correct your own past sentences — [design](docs/PERSONALIZATION.md#18-w3--thi-thử-writing-và-lỗi-hay-lặp-lại) | ✅ Done |
| W4 | IELTS Academic Writing Task 1 in the guided mode: five figure types (line graph, bar chart, pie charts, table, process diagram) drawn in the app, a fixed frame for each (introduction, overview, two detail paragraphs), model answers at bands 5.5 / 6.5 / 7.5 with Vietnamese sentences, and a 20-minute exam mode; the figure's data travels with the essay so the AI can mark it — [design](docs/PERSONALIZATION.md#19-w4--writing-task-1-mô-tả-biểu-đồ) | ✅ Done |
| W5 | More IELTS practice: a second Reading test (3 passages) and a second Listening test (4 parts), five more Task 2 prompts and five more Task 1 figures (three prompts per Task 2 type, two per Task 1 chart type), and a sixth Task 1 type — before/after maps drawn in the app, with its own frame (*was transformed from… into…*, *had been replaced by…*, *remained unchanged*) — [design](docs/PERSONALIZATION.md#20-w5--thêm-đề-và-task-1-bản-đồ) | ✅ Done |
| R1 | **Bài tập hằng ngày** (on **Hôm nay**, `/dashboard` while studying English). **Luyện thi → Reading** (`/ielts/reading`) is the single Reading hub: the left column lists every section — Bài lẻ, Full đề, Passage 3 ngắn, Cambridge 10–20, Đề trên web khác (links to YouPass, IELTS Mate, British Council, IDP, IZONE, IELTS Online Tests, plus “paste into the app”, where **Tự ghép cặp** marks the keywords and, through the `p3-pairs` Edge Function (Gemini), finds each partner in the passage so pasted sets are graded pair by pair), Kỹ năng nên học and Sổ paraphrase; `/ielts/passage3` redirects there: three small tasks a day — Reading Passage 3 (4–5 questions answered by first pairing every keyword with its paraphrase in the passage; a keyword with no partner → NOT GIVEN), one IELTS Writing prompt picked at random (guided frame or free writing) and one Listening Part 1. 116 Reading sets written for LinguaFlow (T/F/NG, Y/N/NG, MCQ, summary completion with a word box), each with an illustrated card, a key for every pair and Vietnamese explanations; an index of Passage 3 in Cambridge IELTS 10–20 where learners paste the text from their own book (kept on the device only, with backup/restore); streak and a paraphrase notebook with missed pairs first; **Kỹ năng nên học** — six Passage 3 skills (keyword pairing, paraphrase, FALSE vs NOT GIVEN, writer's view, MCQ distractors, gap word type), each with a how-to, 5–6 quick drills explained in Vietnamese and sets to apply it | ✅ Done |
| R2 | **Listening upgrades**: answer words, numbers and spellings read slower after a short pause ("Nhấn rõ từ khóa", on by default); after marking, every transcript line can be replayed on its own and the line holding the selected answer is outlined; a bank of 5 extra Part 1 conversations (`content/ielts-tests/listening-part1.json`) | ✅ Done |
| Admin | Content page for admins: lessons on/off, question approval with answer statistics, writing prompts on/off, AI usage | ✅ Done |

**Study language.** The top bar always shows “Hôm nay học: Tiếng Anh | Tiếng Trung”, and the first visit of each day
asks which one. The whole app then shows only that language: lessons, notebook, review, writing prompts, statistics,
level test, insights, today's plan and the daily word goal. English-only areas (Luyện đề IELTS, word forms, writing
mistakes) disappear while studying Chinese; a link to one of them switches to English. The choice is kept on the device.

**Navigation.** A top menu (no sidebar) with six areas, each in its own colour: **Home** (today's plan) ·
**Luyện đề IELTS** (Reading, Listening, Writing, Ngữ pháp) · **Lessons** (Explore, My lessons) · **Words** (Notebook, Review, Word forms) ·
**Writing** (Prompts, My mistakes) · **Progress** (Statistics, Strengths & Weaknesses, Level test). Pages of one area are
tabs under the menu. The IELTS pages are practice libraries: filters on the left (format, status, question type — kept
in the URL), cards on the right. Dictation, tests, writing and typing practice open in a focus mode without the menu.
On phones the areas are a bottom tab bar and the filters fold into one panel.

**Reading tests** show passage and questions side by side, each scrolling on its own, with three text sizes. Select text
in the passage to highlight it (click a highlight to remove it); highlights are saved with the answers.
After marking, every question gets the same explanation block: the answer (coloured by type), its place in the text
(“Đoạn B, câu 3” — click to scroll the passage there), the whole sentence that gives the answer with the exact evidence
marked inside it, and the Vietnamese explanation; words in the quoted sentence can be clicked to look up and save. A review
bar lists the wrong questions, steps through them and can hide the correct ones. Short Passage 3 sets quote the sentence
holding the answer with each keyword pair in its own colour.
Where the content provides them, a question also shows its paraphrase pairs tinted in matching colours in the question and
in the quote, the Vietnamese translation of the quoted sentence, and for gaps the kind of word needed; a passage can end
with a “Từ vựng trong bài” table (word, type, IPA, meaning, synonyms, example from the passage) with one-click saving to
the notebook. Done so far for Practice test 1, Passage 1 (`content/ielts-tests/reading-1.json` — see its `_note`).

**Vocabulary goal and review.** The daily goal is 10 new words (first review of a new card); until it is met a banner
shows on every page, and — if the learner clicks “Nhắc tôi” — a system notification appears at 12:00 and 20:00 while
the app is open. When the notebook runs out of new words, 10 IELTS headwords from the word-family list can be added in
one click. Review (`/review`) practises each due word by using it, in rounds over groups of 10: choose the Vietnamese
meaning → fill a gap with the right form of its word family (or the word in its own sentence) → type the word from its
meaning. The mistakes made set the SM-2 rating (no self-grading). Quick flip-cards remain as a second option.

**Writing** is scored straight away: every text the learner writes (free prompts, guided level 4, exam mode) opens its
result page with the AI band already requested (the first time, the learner agrees to sending the text to the AI).

## Tech stack

React 18 · TypeScript · Vite · Tailwind CSS · shadcn/ui · Lucide · React Router · TanStack Query ·
react-hook-form + Zod · Supabase (Postgres, Auth, Row Level Security) · Vitest.

## Run locally

### Prerequisites

- Node.js 20+ (tested with 22)
- Docker Desktop (or any Docker daemon) — for the local Supabase stack

### 1. Install

```bash
git clone https://github.com/<you>/linguaflow.git
```

```bash
cd linguaflow && npm install
```

### 2. Start a local Supabase

```bash
npm run db:start
```

The first run downloads the Supabase Docker images (a few minutes). It applies
`supabase/migrations/*` and `supabase/seed.sql` automatically, then prints the
**API URL** and the **Publishable key** (shown as `ANON_KEY` / `PUBLISHABLE_KEY`).

### 3. Configure the app

```bash
cp .env.example .env.local
```

Put the values printed in step 2 into `.env.local`:

```
VITE_SUPABASE_URL=http://127.0.0.1:54321
VITE_SUPABASE_ANON_KEY=<publishable or anon key>
```

If these are missing, the app shows a setup screen instead of crashing.

### 4. Run

```bash
npm run dev
```

Open <http://localhost:5173>, create an account and sign in. Local Supabase does not require
email confirmation.

### Useful scripts

| Command | What it does |
|---|---|
| `npm run dev` | Dev server on port 5173 |
| `npm test` | Unit tests (Vitest) |
| `npm run lint` / `npm run typecheck` | ESLint / TypeScript |
| `npm run build` | Production build into `dist/` |
| `npm run db:reset` | Recreate the local DB from migrations + seed (**deletes local data**) |
| `npm run seed:build` | Regenerate `supabase/seed.sql` from `content/lessons.json` |
| `npm run db:types` | Regenerate `src/types/database.ts` after changing the schema |
| `npm run db:stop` | Stop the local Supabase containers |

### Make yourself an admin

Admins get an **Admin** page (`/admin`): publish or hide lessons, approve or draft level-test questions (with how
often each one is answered correctly, flagged when it looks too easy or too hard for its level), switch writing
prompts on or off, and see AI feedback usage. Texts themselves are edited in `content/*.json` so every change is
reviewed in git. Promote an account with SQL:

```bash
psql postgresql://postgres:postgres@127.0.0.1:54322/postgres -c "update profiles set role = 'admin' where id = (select id from auth.users where email = 'you@example.com');"
```

## Deploy

Step-by-step guide in Vietnamese: **[docs/DEPLOY.md](docs/DEPLOY.md)**. Summary:

### 1. Supabase (cloud)

1. Create a project at <https://supabase.com> (free tier is enough).
2. Link and push the schema:

   ```bash
   npx supabase login
   ```

   ```bash
   npx supabase link --project-ref <your-project-ref>
   ```

   ```bash
   npx supabase db push
   ```

3. Load the reference data: open **SQL Editor** in the dashboard and run `supabase/seed.sql`.
4. **Authentication → URL Configuration**: set *Site URL* to your frontend URL and add
   `https://<your-domain>/**` to *Redirect URLs*.
5. **Project Settings → API**: copy the Project URL and the anon/publishable key.

### 2. Frontend (Vercel, Netlify, Cloudflare Pages…)

- Build command: `npm run build` · Output directory: `dist`
- Environment variables: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`
- Single-page routing is already configured: `vercel.json` (Vercel) and `public/_redirects` (Netlify/Cloudflare Pages).

The anon key is safe to expose in the browser: all data access is protected by Row Level Security.
Never put the `service_role` / secret key in frontend env vars.

## Project structure

```
src/
  app/          router, providers, layout (top menu)
  pages/        one component per route
  features/     auth, profile, dashboard, … (UI + data hooks per feature)
  lib/          framework-free logic (env, errors; later compare/, srs/, subtitles/)
  components/   shared UI + shadcn/ui primitives
  types/        generated Supabase types
supabase/
  migrations/   SQL schema (tables, RLS, views, RPCs)
  seed.sql      reference data (topics)
  tests/        SQL tests for RLS on plain Postgres
docs/           architecture & plan
```

## How answers are checked

Logic lives in `src/lib/compare/` (pure TypeScript, unit-tested):

- **English** — word by word, case-insensitive, punctuation optional (Settings). A changed word
  that is ≥ 75% similar (swapped letters count once) is a **spelling** slip; otherwise it's a
  **wrong word** (usually misheard). Also reports **missing** and **extra** words.
- **Chinese** — character by character; full-/half-width punctuation and spaces are normalised.
  A wrong character is classified by sound using context-aware Pinyin:
  same sound → **wrong character** (heard it, picked the wrong 汉字, e.g. 的/得, 气/汽);
  same syllable, other tone → **wrong tone** (买/卖); otherwise → **misheard**.
- **Hints** reveal the first unit you haven't got right: first a clue (first letter / Pinyin),
  then the word / character.
- Every Check, Show answer and Skip is saved to `dictation_attempts` with an error summary
  (and the confused pairs), which later feeds the strengths/weaknesses analysis.

Keyboard: `Enter` check / next (ignored while a Pinyin IME is composing), `Alt+R` replay,
`Alt+S` slow, `Alt+H` hint, `Alt+A` show answer, `Alt+←/→` previous / next sentence.

## Spaced review (M6)

Every saved word is a flashcard. Scheduling lives in `src/lib/srs/` (pure, unit-tested) and is saved
atomically through the `record_review` database function.

- **SM-2 (default)** — Again 10 min · Hard 1 d / ×1.2 · Good 1 d → 3 d → × ease · Easy 4 d / × ease × 1.3;
  ease starts at 2.5, never below 1.3; a card is *mastered* from 21 days.
- **Fixed intervals** — one wait per status, default New 1 · Learning 3 · Reviewing 7 · Mastered 30 days
  (same as the learner's Google Sheet), editable in Settings. Good moves one status up, Easy two, Hard
  stays, Again restarts.
- Daily queue = due cards (most overdue first) + new cards up to the daily limit (default 20).
  "Again" cards come back in the same session. Keys: Space, 1–4.

## Lesson content

Lessons live in **`content/lessons.json`** (12 demo lessons: 8 Chinese HSK 3–6, 4 English; 106
sentences with Vietnamese translations, written for this project and marked **Demo**).
To add or edit lessons:

```bash
npm run seed:build
```

```bash
npm run db:reset
```

`seed:build` validates the JSON and regenerates `supabase/seed.sql`. Level-test questions and grammar points live in
**`content/assessment.json`** (correct option first; the build shuffles them), writing prompts in
**`content/writing-tasks.json`**. The
official HSK list is in **`content/hsk-words.json`** (11,470 words, from
[complete-hsk-vocabulary](https://github.com/drkameleon/complete-hsk-vocabulary), MIT; regenerate with
`node scripts/import-hsk.mjs complete.json`), and IELTS word families in **`content/word-families.json`** (104 families, 410 forms, 208 example sentences with a Vietnamese
"why" for each); the build checks that every example answer is a member of its family. The seed is safe to run more
than once. Translations should be reviewed by a native speaker before production use.

### Voices

Speech uses the voices installed on the learner's device. Chrome/Edge on desktop include online
voices; Windows, macOS/iOS and Android can add Chinese/English voices in system settings. The app
picks the best Mandarin/English voice automatically, lets learners choose one in **Settings**, and
explains what to do when no voice is available.

## Testing

- `npm run e2e` — 14 browser suites (281 checks; suite 13 needs [Deno](https://deno.com) and is skipped without it) that drive the real app against the local Supabase,
  including database assertions. See [e2e/README.md](e2e/README.md).
- GitHub Actions (`.github/workflows/ci.yml`) on every push: lint, typecheck, unit tests, seed
  up-to-date check, build, and all migrations + seed applied to a clean Postgres.

- `npm test` — unit tests (validation, filters, voice selection, Pinyin).
- `supabase/tests/` — SQL checks that each user can only see and change their own data.
  Run on a plain Postgres: load `00_supabase_stub.sql`, then every file in `supabase/migrations/`,
  then `01_rls_test.sql`.
