# -*- coding: utf-8 -*-
# Speaker document for the MBc360 presentation. Sections are keyed by SLIDE ID (the file name in docs/presentations/deck/slides/), never by
# number: the numbers are read from docs/presentations/deck/deck.json when this runs, so reordering the deck cannot make the document lie.
# See docs/presentations/README.md for how this stays in step with the deck.
import json, os, re
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)  # docs/presentations
ORDER = json.load(open(os.path.join(ROOT, 'deck', 'deck.json'), encoding='utf-8'))['order']
# The cover is not counted as a slide (owner, 2026-12-07): the document numbers the slides after it from 1, so "slide 1" here is the second
# slide of the deck. Anything listed here is skipped when counting.
UNNUMBERED = ['cover']
NUMBERED = [sid for sid in ORDER if sid not in UNNUMBERED]
def num(sid):
    if sid not in NUMBERED: raise SystemExit(f'speaker doc refers to slide "{sid}", which is not a numbered slide of deck/deck.json')
    return NUMBERED.index(sid) + 1
def resolve(text):
    text = re.sub(r'\{n:([a-z0-9-]+)\}', lambda m: str(num(m.group(1))), text)
    def rng(m):
        a, b = num(m.group(1)), num(m.group(2))
        return str(a) if a == b else f'{a}–{b}'
    return re.sub(r'\{r:([a-z0-9-]+):([a-z0-9-]+)\}', rng, text)
import html
def esc(s): return s

CSS = """
@page { size: A4; margin: 18mm 16mm 18mm 16mm; }
* { box-sizing: border-box; }
body { font-family: 'Helvetica Neue', Arial, sans-serif; font-size: 10.5pt; line-height: 1.5; color: #222; }
h1 { font-size: 22pt; margin: 0 0 4pt; color: #AD203A; }
h2 { font-size: 14pt; margin: 18pt 0 6pt; color: #1E1A1D; border-bottom: 2px solid #AD203A; padding-bottom: 3pt; page-break-after: avoid; }
h3 { font-size: 11.5pt; margin: 12pt 0 3pt; color: #AD203A; page-break-after: avoid; }
p { margin: 0 0 6pt; }
ul { margin: 0 0 6pt 0; padding-left: 16pt; }
li { margin: 0 0 3pt; }
.meta { color: #666; font-size: 9.5pt; margin-bottom: 8pt; }
.slide { page-break-inside: avoid; margin-bottom: 4pt; }
.tag { display: inline-block; background: #F6E8EB; color: #AD203A; font-weight: 700; font-size: 9pt; padding: 1pt 7pt; border-radius: 9pt; margin-right: 6pt; }
.say { background: #FAF7F5; border-left: 3px solid #AD203A; padding: 6pt 10pt; margin: 4pt 0 6pt; }
.ex { background: #EEF5EE; border-left: 3px solid #2E7D32; padding: 6pt 10pt; margin: 4pt 0 6pt; }
.q { background: #F3F3F7; border-left: 3px solid #5560a0; padding: 6pt 10pt; margin: 4pt 0 6pt; }
.warn { background: #FFF6E5; border-left: 3px solid #E0A100; padding: 6pt 10pt; margin: 4pt 0 6pt; }
.lbl { font-weight: 700; font-size: 9pt; text-transform: uppercase; letter-spacing: .5px; display: block; margin-bottom: 2pt; }
table { border-collapse: collapse; width: 100%; margin: 4pt 0 8pt; font-size: 9.5pt; }
th, td { border: 1px solid #ccc; padding: 3pt 6pt; text-align: left; vertical-align: top; }
th { background: #F1ECE8; }
.cover { padding-top: 60pt; }
.small { font-size: 9pt; color: #666; }
"""

def slide(sid, title, mins, say, ex=None, extra=''):
    h = f'<div class="slide"><h3>Slide {{n:{sid}}} · {title} <span class="small">({mins})</span></h3>'
    h += '<div class="say"><span class="lbl">Nói gì</span><ul>' + ''.join(f'<li>{x}</li>' for x in say) + '</ul></div>'
    if ex: h += '<div class="ex"><span class="lbl">Ví dụ thực tế</span>' + ''.join(f'<p>{x}</p>' for x in ex) + '</div>'
    h += extra + '</div>'
    return h

body = []
body.append('''<div class="cover"><h1>MBc360: tài liệu nói khi thuyết trình</h1>
</div>''')

body.append('<h2>Phần 1. Mở đầu, khung phase và gate, và nơi giữ dữ liệu (slide {r:problem:xl-npd})</h2>')
body.append(slide('problem','Vấn đề','1 phút',
 ['“Quy trình phát triển sản phẩm của chúng ta hiện nằm trong 64 sheet Excel.” (Workbook V18 có 55 sheet; cùng workbook v2 bổ sung thì ứng dụng theo dõi 64 tab.) Kết slide bằng câu hỏi “64 sheet đó gồm những gì?” để sang slide kế tiếp.',
  'Ba nỗi đau: khó biết dự án đang ở đâu; khó chứng minh ai đã duyệt; và với mỹ phẩm, không có gì ngăn một claim chưa đủ bằng chứng, một thành phần bị cấm hay một hồ sơ pháp lý còn thiếu đi tiếp sang gate sau.',
  'Nhấn mạnh: đây là <b>khoảng trống của quy trình</b>, không phải kể một sự cố cụ thể.'],
 ex=['<i>(minh họa)</i> Hôm nay muốn biết một sản phẩm đang kẹt ở đâu, người quản lý phải mở sheet tiến độ, sheet claim, sheet nguyên liệu, rồi hỏi ba người xem việc nào đã xong. Mỗi người có một phiên bản file.',
     'Trong Excel, một ô đã được duyệt vẫn sửa được mà không để lại dấu vết. Trong MBc360, việc sửa dữ liệu đã duyệt phải mở lại gate kèm lý do (slide {n:req-lock}).']))
body.append(slide('xl-book','64 sheet đó chia thành bốn nhóm','1,5 phút',
 ['Nối từ slide trước: “64 sheet đó gồm những gì?”. Cho giám đốc thấy “đây là file Excel bạn đang quen”. Bốn nhóm: <b>4 Phase page</b> (mỗi giai đoạn một sheet); <b>45 sổ bằng chứng</b>, mỗi sổ một chủ đề; <b>9 sheet hồ sơ NPD front-end</b> (bốn bước nghiên cứu trước khi khóa công thức và các sheet tham chiếu); <b>6 sheet hệ thống</b> (giới thiệu, hướng dẫn, danh sách yêu cầu, chỉ mục mẫu, bản đồ gate, góp ý). Cộng lại 64.',
  'Nhấn mạnh: trong Excel người phụ trách chỉ được ghi vào tên sheet và dòng đầu, không có chỗ nào để bắt buộc ai phải làm gì.',
  'Các slide tiếp theo mở từng loại: 12 gate, Phase page, rồi sổ bằng chứng và hồ sơ NPD front-end ở phần nền tảng.'],
 ex=['Tên 45 sổ còn mang tên người phụ trách ở phía trước. Khi chuyển sang MBc360, tên người không còn nằm trong tên sổ mà được chọn cho từng dự án (slide {n:xl-map}).']))
body.append(slide('xl-map','Mỗi nhóm của Excel có chỗ tương ứng trong MBc360','1,5 phút',
 ['Cầu nối sang phần giải pháp, đi theo đúng bốn nhóm ở slide {n:xl-book}: không bỏ gì của file Excel, mỗi nhóm có một chỗ tương ứng.',
  '<b>Phase page</b> thành trang Phase 1 đến 4, dữ liệu lưu riêng cho từng dự án. Bên trong: Phase Gate Flow thành bảng quyết định 12 gate, gate mở theo thứ tự; bảng chọn và Key Gate Checks giữ nguyên cột nhưng mục bắt buộc chưa xong chặn gate; ô Sign-off để gõ tên thành chữ ký xác thực qua Google Authenticator, mỗi người ký bằng tài khoản M365 của mình.',
  '<b>Sổ bằng chứng</b> gom theo nhóm trách nhiệm và dùng danh sách chung của công ty. Tên người trong tên sheet thành người phụ trách được chọn cho từng dự án khi tạo dự án, vì mỗi dự án có một nhóm người khác nhau.',
  '<b>Hồ sơ NPD front-end</b> có trang riêng cho từng bước, và bước chưa xong chặn gate tương ứng (Gate 2, 3, 5, 8). <b>Hệ thống và tham chiếu</b> thành nhóm System Guide &amp; Reference.',
  'Từ slide kế tiếp, mọi thứ nói theo ứng dụng: trước hết là 12 gate (slide {n:what}) và Phase page (slide {n:xl-phase}).']))
body.append(slide('what','0.1 Bốn giai đoạn, mười hai cổng kiểm soát','1,5 phút',
 ['Từ đây nói theo ứng dụng: quy trình đi qua 12 gate. Chỉ vào sơ đồ từ trái sang phải. Bốn giai đoạn: User &amp; Product Definition (Gate 1–3), Ingredient &amp; Formula Qualification (Gate 4–6), Validation &amp; Quality Control (Gate 7–9), Evidence, Release &amp; Improvement (Gate 10–12).',
  'Mỗi gate là một <b>điểm dừng</b> của quy trình.',
  'Bảy gate viền đỏ (3, 4, 7, 8, 9, 10, 11) là gate quan trọng. Vì sao quan trọng sẽ nói ở slide {n:critical}.',
  'Slide kế tiếp nói Phase page: mỗi Phase page giữ ba gate, cộng lại là 12 gate.'],
 ex=['Gate 4 là sàng lọc nguyên liệu và nhà cung cấp, đứng <b>trước</b> Gate 5 là khóa công thức. Nghĩa là không thể chốt công thức khi nguyên liệu chưa được xem.',
     'Gate 7 là an toàn khi tiếp xúc với mẹ và bé. Gate 10 là hồ sơ pháp lý và bằng chứng claim. Gate 12 là theo dõi sau khi bán.']))
body.append(slide('xl-phase','0.2 Bốn Phase page dùng chung một khung','2 phút',
 ['Bên trái là bảy khối của một Phase page, theo thứ tự trên màn hình: đầu trang (người phụ trách, ghi chú của phase và bốn đường dẫn tham chiếu); mỗi gate một tab, bên phải của tab là danh sách blocker của gate; Phase Gate Flow (trạng thái và quyết định của gate); các bảng dữ liệu; Key Gate Checks (mỗi phase có 9 hoặc 10 check); Next Actions và ba chữ ký của gate; cuối cùng là tab đóng phase gồm 8 Angles Coverage, tóm tắt bằng chứng và ba chữ ký của phase.',
  'Bên phải là phần riêng của từng giai đoạn: các bảng của mục 4. Có hai kiểu bảng. <b>Bảng chọn</b>: mỗi dòng là một lựa chọn (ví dụ “Target users”), có các cột chọn hay không, người phụ trách, trạng thái, bằng chứng, ghi chú. <b>Bảng yêu cầu</b>: mỗi dòng là một yêu cầu, có mức tối thiểu, lý do, người phụ trách, trạng thái; ở bảng yêu cầu của Phase 1 mỗi dòng còn có mức ưu tiên Must, Should hoặc Could.',
  'Số bảng trong ứng dụng: Phase 1 có 10 bảng (8 bảng chọn, 2 bảng yêu cầu), Phase 2 có 9 (4 bảng chọn, 5 bảng yêu cầu), Phase 3 có 9 (1 và 8), Phase 4 có 8 (5 và 3). Cộng lại 36, gồm 18 bảng chọn và 18 bảng yêu cầu.'],
 ex=['Phase 3 có 9 bảng, trong đó có Skincare for Two và bốn ngăn an toàn: thai kỳ, cho con bú, em bé, bơi.',
     'Phase 1 có 8 bảng chọn: nguồn gốc yêu cầu, loại thay đổi, vùng cơ thể, loại sản phẩm, người dùng, thị trường, claim, đường chứng minh ban đầu; và 2 bảng yêu cầu: yêu cầu và loại trừ, bối cảnh dùng cho trẻ sơ sinh.']))
body.append(slide('pass-gate','0.3 Việc cần làm để đóng một cổng kiểm soát','1,5 phút',
 ['Slide này là mục lục cho mấy slide kế tiếp: cần làm những việc gì để một gate qua, theo thứ tự làm.',
  '<b>Một. Làm các việc trong bảng chọn, bảng yêu cầu và Key Gate Checks</b> của Phase page. Mỗi dòng của bảng là một việc cụ thể, thường ngắn (slide {n:xl-phase}).',
  '<b>Hai. Xử lý xong các yêu cầu đang chặn gate (blocker).</b> Một yêu cầu của gate là một điều kiện mà gate đòi; nó có thể gồm nhiều việc và đọc dữ liệu từ bảng, từ sổ bằng chứng (nơi giữ dữ liệu nhiều hơn một dòng trạng thái, slide {n:xl-register}) hoặc từ hồ sơ NPD front-end (slide {n:xl-npd}). Không phải dòng nào của bảng cũng chặn gate, chỉ những dòng mà một yêu cầu của gate đọc. Yêu cầu Conditional chỉ chặn khi điều kiện áp dụng cho dự án, và điều đó được quyết định bằng các Assessment (slide {n:req-trigger} và {n:req-assess}).',
  '<b>Ba. Xử lý Next Action còn mở:</b> Next Action Critical phải đóng, kể cả khi chọn Proceed with Conditions; Next Action thường chỉ được để mở khi chọn Proceed with Conditions, còn Proceed thường thì phải đóng hết (slide {n:req-actions}).',
  '<b>Bốn. Đặt trạng thái Gate thành Complete</b> khi hệ thống không còn blocker. Trạng thái và quyết định nói ở slide {n:req-gate}.',
  '<b>Năm. Ba người ký và ghi quyết định:</b> Prepared, Reviewed, Approved; người duyệt ghi Proceed hoặc Proceed with Conditions. Gate quan trọng thêm người độc lập (slide {n:req-sign}).',
  'Chốt: việc nào chưa làm thì hiện thành blocker ngay tại gate. Slide này chưa nói chi tiết; các slide sau lần lượt mở từng việc.'],
 ex=['Gate 5 là khóa công thức. Để Gate 5 qua: các yêu cầu bắt buộc đã xong, kể cả bước 1 đến 3 của NPD front-end, trạng thái Complete, rồi ba người ký và người duyệt ghi Proceed. Thiếu bước 3 thì Gate 5 hiện blocker ngay tại gate.']))
body.append(slide('req-tables','1.1 Bảng chọn và bảng yêu cầu khác nhau thế nào','1,5 phút',
 ['Phase page có hai loại bảng, tổng 36 bảng: 18 bảng chọn và 18 bảng yêu cầu (slide {n:xl-phase}).',
  '<b>Bảng chọn: mỗi dòng một lựa chọn.</b> Một dòng có tên lựa chọn, ô chọn, người phụ trách, trạng thái Y / N / NA, đường dẫn bằng chứng và ghi chú. Dùng để ghi dự án chọn gì: người dùng mục tiêu, thị trường, loại sản phẩm, claim, bao bì. Gate đọc theo hai cách: một số bảng đòi có ít nhất một dòng được chọn, và ô chọn quyết định yêu cầu Conditional nào áp dụng. Số bảng chọn theo Phase 1 đến 4 là 8, 4, 1 và 5.',
  '<b>Bảng yêu cầu: mỗi dòng một yêu cầu phải làm xong.</b> Một dòng có tên yêu cầu, mức ưu tiên Must, Should hoặc Could, mức tối thiểu (chuẩn có sẵn, người làm đọc để biết dòng phải đạt đến đâu), lý do kiểm soát, người phụ trách, trạng thái và đường dẫn bằng chứng. Một dòng xong, hoặc N/A kèm lý do; vài dòng không bao giờ được N/A. Gate đọc một số dòng cụ thể hoặc cả bảng. Mọi bảng yêu cầu đều có cột mức ưu tiên: Must phải xong, Should và Could hoãn được nhưng phải tham chiếu tới một Next Action cụ thể. Cần nói đúng hiện trạng: luật này hiện chỉ được ứng dụng thực thi ở Gate 2 (bảng Phase 1); ở các gate khác cột mức ưu tiên chưa làm thay đổi điều gate đòi, và việc có mở rộng sang đó hay không đang chờ chuyên gia (Round 6, câu 60). Số bảng yêu cầu theo Phase 1 đến 4 là 2, 5, 8 và 3.',
  'Chốt: không phải dòng nào cũng chặn gate, chỉ những dòng mà một yêu cầu của gate đọc. Chi tiết nằm ở các slide về yêu cầu của gate, từ slide {n:req-blockers}.'],
 ex=['Bảng chọn: “Target Users / Life Stage” ở Gate 2. Chọn dòng có thai kỳ thì nhóm kiểm tra an toàn thai kỳ ở Gate 7 trở thành bắt buộc.',
     'Bảng yêu cầu: dòng “Target pH / pH range” ở Gate 5 là một việc cụ thể; Gate 5 chỉ qua khi dòng đó xong. Dòng “Infant-use safety conclusion” ở Gate 10 không bao giờ được để N/A.']))
body.append(slide('req-keychecks','1.2 Key Gate Checks: các việc phải xong để đóng gate','1,5 phút',
 ['Key Gate Checks là loại bảng thứ ba trên Phase page, ngoài bảng chọn và bảng yêu cầu (slide {n:req-tables}). Mỗi gate có ba hoặc bốn check, tổng 39 trên bốn phase (10, 10, 10 và 9). Chúng không nằm trong 36 bảng nói ở slide {n:xl-phase}.',
  '<b>Một dòng ghi gì:</b> Done, Y / N / NA, ngày, người ghi (chữ viết tắt), bằng chứng, phương pháp và ghi chú. Bằng chứng và phương pháp chỉ nhập được sau khi tick Done; ghi chú bắt buộc khi chọn N/A.',
  '<b>Khi nào tính là xong:</b> tick Done và chọn Y, hoặc chọn N/A kèm lý do ghi ở ghi chú. Có một check không bao giờ được N/A: sàng lọc hạn chế và thận trọng chung ở Gate 7. Check bắt buộc chưa xong của gate đang mở có dấu sao đỏ.',
  '<b>Ai đọc nó:</b> gate đọc Key Gate Checks qua các yêu cầu bắt buộc của gate: 36 trong 39 check được một yêu cầu bắt buộc đọc, nên chưa xong thì thành blocker (slide {n:req-blockers}). Phase kiểm lại cả 39 check khi đóng phase, kể cả ba check mà gate không đòi bắt buộc (một ở Gate 3, hai ở Gate 12). Gate qua thì các check của gate chỉ còn đọc.'],
 ex=['Gate 4 có bốn check, ví dụ “Ingredient functions identified and RM document pack requested” và “Prohibited, restricted and caution ingredient screen completed”. Chưa tick Done và chọn Y (hoặc N/A kèm lý do) cho check nào thì check đó hiện thành blocker ở Gate 4.']))
body.append(slide('xl-register','1.3 Mỗi sổ ghi bằng chứng của một chủ đề','2 phút',
 ['Bên trái là cách một trang sổ trong ứng dụng được dựng: người phụ trách (chọn cho từng dự án, hiện ở đầu trang), tên sổ và mục đích, bảng dữ liệu (mỗi cột một thông tin, mỗi dòng một bản ghi), cột bằng chứng là đường dẫn tới tài liệu gốc (SDS, CoA, báo cáo thử nghiệm), và khóa: khi gate gắn với sổ đã qua, sổ chỉ còn đọc.',
  'Bên phải là hai kiểu sổ: <b>30 sổ có sẵn danh sách</b> (công ty đã điền sẵn các dòng, người dùng chỉ ghi trạng thái và bằng chứng) và <b>54 sổ ghi dần</b> (dòng trống, thêm một dòng mỗi khi có một bản ghi mới). Tổng 84 sổ.',
  'Dải dưới cùng là các nhóm trong thanh bên của dự án: 11 nhóm theo trách nhiệm, 66 mục (R&amp;I 13, Regulatory 13, Project Manager 9, Sales &amp; Marketing 6, System Guide &amp; Reference 6, Formulation 5, Packaging / Artwork 4, Raw Material Operations 3, Supply Chain 3, Quality &amp; GMP 2, Quality 2). Một số mục là trang riêng chứa nhiều sổ, hoặc trang không phải sổ (nhóm System Guide &amp; Reference), nên số mục không bằng số sổ.',
  'Chốt: sổ nào là mục bắt buộc của gate thì thiếu dữ liệu sẽ hiện thành blocker ngay ở gate đó.'],
 ex=['Sổ có sẵn danh sách: Prohibited Ingredients, 12 nhóm thành phần như paraben, phthalate; người dùng ghi tình trạng của sản phẩm với từng nhóm.',
     'Sổ ghi dần: Supplier &amp; Raw Material, mỗi nguyên liệu một dòng với nhà cung cấp, SDS, CoA.']))
body.append(slide('xl-npd','1.4 Bốn bước nghiên cứu phải xong trước khi khóa công thức','1,5 phút',
 ['Nhóm này khác nhóm sổ bằng chứng: đây không phải nơi ghi bằng chứng đã có, mà là phần nghiên cứu và lập kế hoạch phải xong trước khi khóa công thức. Có bốn bước theo thứ tự, mỗi bước một trang riêng trong ứng dụng: nhu cầu và cơ sở khoa học (Needs &amp; Scientific Basis); đối thủ và giải pháp hiện có (Competitor Landscape); sản phẩm mục tiêu và công nghệ nền (Target Product &amp; Tech Platform); kế hoạch bằng chứng (Evidence Plan &amp; Claim Support).',
  'Gate của từng bước: bước 1 ở Gate 2, bước 2 ở Gate 3, bước 3 mở từ Gate 3 và phải ghi xong trước khi khóa công thức ở Gate 5, bước 4 có kế hoạch trước khi khóa công thức ở Gate 5 còn quy trình thử nghiệm chi tiết ở Gate 8. Mỗi bước là một mục bắt buộc ở gate của nó trong danh sách blocker, nên bước nào chưa ghi thì gate đó chưa qua.',
  'Cùng nhóm còn năm trang hỗ trợ: Ingredient Monograph, Evidence Hierarchy &amp; Search Rules, Development Brief, Vulnerable-User Assessment, Carrier / Emollient System Review.'],
 ex=['Bước 4 yêu cầu lập kế hoạch bằng chứng (điểm đo, nhóm so sánh, kết quả tối thiểu chấp nhận được, định nghĩa thất bại) trước khi khóa công thức, rồi mới đến quy trình thử nghiệm chi tiết sau khi có mẫu thử.']))
body.append('<h2>Phần 2. Nền tảng: yêu cầu của gate, Next Action, trạng thái, chữ ký và sau khi ký (slide {r:req-blockers:req-change})</h2>')

body.append(slide('req-blockers','2.1 Ba mức yêu cầu, chỉ hai mức đầu sinh ra blocker','1 phút',
 ['Mỗi gate có danh sách yêu cầu riêng, chia ba mức theo định nghĩa của chính đội chuyên gia: <b>Mandatory</b> phải xong trước khi gate qua; <b>Conditional</b> chỉ bắt buộc khi điều kiện áp dụng cho dự án; <b>Supporting</b> là thực hành tốt, không giữ gate lại.',
  '<b>Blocker</b> là yêu cầu cần chặn mà chưa đạt. Hệ thống liệt kê blocker ngay ở gate, bấm vào là tới đúng chỗ xử lý.',
  'Danh sách chia ba nhóm theo thứ tự làm: yêu cầu của gate, Phase Gate Flow, chữ ký.',
  'Các yêu cầu còn chia theo một chiều khác, <b>độc lập với ba mức</b>: yêu cầu chưa xong có <b>cho gate đi tiếp bằng Proceed with Conditions</b> hay không. <b>Cho đi tiếp</b>: chưa xong vẫn cho gate qua nếu được ghi thành Next Action; gồm việc còn mở ở mức thường và một số yêu cầu được đánh dấu riêng (ví dụ kết quả tính chi phí ở Gate 5 khi chi phí là Must). <b>Không cho đi tiếp</b>: chưa xong thì vẫn chặn gate; gồm việc Critical còn mở, bằng chứng bắt buộc chưa đủ, lý do không áp dụng của mục quan trọng chưa được xác nhận, an toàn cho mẹ bầu và cho con bú.',
  'Một yêu cầu Mandatory cũng có thể là loại gỡ được, và một yêu cầu Conditional không mặc định là gỡ được. Slide về ngoại lệ có kiểm soát nói tiếp phần theo dõi sau khi gate qua.',
  'Đừng gọi ba mức là “ba loại blocker”: Supporting không bao giờ chặn. Nếu cùng một việc trở thành bắt buộc ở một dự án nào đó, nó nằm ở một mục Conditional riêng, không phải mục Supporting được nâng lên.'],
 ex=['Gate 1 hiện sáu yêu cầu bắt buộc: Product request record, Project owner, Request source, Initial product scope, Initial target market and user, Initial constraints/known deadlines/risk flags.',
     'Supporting: kết quả tính chi phí ở Gate 5. Chưa nhập thì chỉ bị nhắc ở nhóm “Will not block, but confirm”, gate vẫn qua. Chỉ khi yêu cầu thương mại của dự án được đặt là <b>Must</b> (dòng “Target cost or commercial boundary” ở bảng yêu cầu Phase 1, tab Gate 02) thì một mục Conditional riêng mới chặn.']))
body.append(slide('req-trigger','2.2 Yêu cầu Conditional: mỗi sản phẩm có bộ yêu cầu riêng','1 phút',
 ['Không phải mọi sản phẩm cùng yêu cầu. Yêu cầu Conditional bật lên theo dữ liệu của dự án và có <b>ba trạng thái</b>: áp dụng, không áp dụng, chưa đánh giá (Pending).',
  'Điểm quan trọng nhất: <b>chưa đánh giá cũng chặn gate</b>. Nếu không, một câu hỏi bị bỏ trống sẽ lặng lẽ biến thành “không áp dụng”.',
  'Với kết luận “không áp dụng”, hệ thống ghi lại lý do. Slide này chỉ nói ba trạng thái; trạng thái do đâu mà có (Assessment) và ai kiểm tra nó (Acknowledgement) là việc của slide kế tiếp ({n:req-assess}).'],
 ex=['Sản phẩm có người dùng <b>Infant 0+</b>: quy trình an toàn trẻ sơ sinh bật lên ở nhiều gate khác nhau (Gate 2, 4, 5, 6, 7, 8–9, 10), tổng cộng 8 mục Conditional.',
     'Sản phẩm chọn <b>Family use</b> (dùng cho cả gia đình): hệ thống không tự coi là có trẻ nhỏ, nhưng bắt buộc xác nhận các nhóm tuổi thực tế. Chưa xác nhận thì coi là chưa đánh giá và chặn, thay vì lặng lẽ bỏ qua cả quy trình trẻ em.'])) 
body.append(slide('req-assess','2.3 Assessment và Acknowledgement: xác định và xác nhận yêu cầu Conditional có áp dụng cho dự án không','3 phút',
 ['Nối từ ba trạng thái ở slide {n:req-trigger}: trạng thái do đâu mà có, và ai kiểm tra nó.',
  '<b>Assessment</b>: người làm việc trả lời một câu hỏi về sản phẩm (Yes, No hoặc Pending), ví dụ “Có nghiên cứu trên người không?”. Câu trả lời cùng dữ liệu của dự án và của công ty quyết định yêu cầu Conditional ở trạng thái áp dụng hay không áp dụng. Pending là chưa đánh giá, vẫn chặn.',
  '<b>Acknowledgement</b>: người giữ chức năng độc lập (Safety, Regulatory, Quality...) xác nhận rằng kết luận “không áp dụng” là đúng, bất kể kết luận đó đến từ đâu.',
  'Acknowledgement được làm <b>ngay tại bảng dữ liệu của mục</b> có kết luận “không áp dụng”, không phải ở danh sách blocker. Nó <b>chỉ bắt buộc với mục thuộc nhóm quan trọng</b> (an toàn, pháp lý, claim, phát hành, theo bảng của đội chuyên gia). Chưa xác nhận thì gate vẫn chặn và Proceed with Conditions không gỡ được.',
  'Kết luận “không áp dụng” có thể đến từ Assessment, từ dữ liệu dự án và dữ liệu chung của công ty, hoặc từ N/A do người dùng chọn kèm lý do ở bảng yêu cầu Phase 2 đến 4 (trẻ sơ sinh, thai kỳ, nghiên cứu trên người, độ ổn định, hồ sơ quy định, đóng Change Control). Một số dòng không bao giờ được chọn N/A, ví dụ ba dòng về độ ổn định và hai dòng về hồ sơ quy định.',
  'Chỉ người giữ chức năng (khai báo khi tạo dự án) xác nhận được; Lead và quản trị viên không thay. Dự án cũ còn chức năng “Unassigned” thì mục bị chặn. Không có nút từ chối: người không đồng ý thì không xác nhận, gate chặn cho tới khi ai đó sửa dữ kiện đứng sau lý do (ví dụ tick nhóm mẹ bầu).',
  'Xác nhận chỉ có giá trị khi lý do còn khớp với dữ liệu hiện tại; dữ liệu đổi thì xác nhận cũ mất hiệu lực và phải xác nhận lại.',
  'Hai thứ <b>không đi theo cặp 1-1</b>: một Assessment có thể kéo theo nhiều Acknowledgement, hoặc không có cái nào.'],
 ex=['Kết luận “không áp dụng” có thể đến từ ba nguồn. Câu trả lời Assessment: “Có nghiên cứu trên người không?” trả lời No. Dữ liệu của dự án: không tick nhóm mẹ bầu hay trẻ sơ sinh ở Gate 2, danh sách claim không có claim nào cần Regulatory xem, dự án không bán ở thị trường ASEAN. Dữ liệu chung của công ty: phân loại rủi ro nguyên liệu cho thấy công thức không có nguyên liệu bị đánh dấu, hồ sơ quy định của thị trường không có yêu cầu bao bì riêng.',
     'Assessment về trẻ sơ sinh (family use, contact) kéo theo 8 mục ở nhiều gate, mỗi mục cần Acknowledgement riêng khi không áp dụng. Assessment về mẹ bầu và cho con bú kéo theo 4 mục.',
     'Assessment “thay đổi chỉ mang tính hành chính?” (Gate 3) không có Acknowledgement nào vì mục của nó không nằm trong danh sách quan trọng.',
     'Với quy trình trẻ sơ sinh, màn hình ghi rõ người xác nhận: Safety / Scientific Review (Gate 2, 4, 5, 6, 7, 9, 10), Quality (Gate 6, 9), Safety / study reviewer (Gate 8), Regulatory (Gate 10).',
     '<i>(minh họa)</i> Sản phẩm kem tay chỉ dành cho người lớn, không tick nhóm mẹ bầu hay trẻ sơ sinh. Hệ thống ghi lý do “không có nhóm người dùng đặc biệt nên không áp dụng”, và người giữ chức năng liên quan (ví dụ Safety) xác nhận. Nếu sau đó ai đó muốn tick “Pregnancy”, hệ thống từ chối cho tới khi xác nhận kia được rút.',
     'Trong 32 mục Conditional có điều kiện kích hoạt, 27 mục có Acknowledgement. Phần lớn điều kiện của chúng lấy từ dữ liệu của dự án hoặc của công ty chứ không từ một Assessment: nguyên liệu bị đánh dấu rủi ro, nhóm sản phẩm dễ nhiễm vi sinh, thị trường ASEAN, claim cần Regulatory xem.']))
body.append(slide('req-hard','3.1 Qua gate với Proceed with Conditions (PwC): việc còn dở thành Next Action','1 phút',
 ['Thực tế không phải việc nào cũng xong trước gate. Proceed with Conditions (PwC) là cách <b>qua gate dù còn việc dở</b>: người duyệt chọn PwC thay cho Proceed thường (Proceed thường đòi mọi việc mức thường đã xong), và gate vẫn qua nếu phần còn lại đã thành Next Action. Next Action là công cụ để <b>mang việc còn dở đi tiếp</b>, và công cụ để mang là <b>Next Action</b>: mỗi việc còn dở được ghi thành một Next Action có người phụ trách, hạn, tiêu chí hoàn thành, điều kiện báo cấp trên (slide {n:req-actions} nói chi tiết).',
  'Chỉ mang được việc mức thường. Việc Critical, bằng chứng bắt buộc, lý do không áp dụng của mục quan trọng chưa được xác nhận, và an toàn cho mẹ bầu và cho con bú không mang được (slide {n:req-blockers}).',
  'Sau khi gate qua, việc còn mở là điều kiện đã chấp nhận: vẫn bị theo dõi, quá hạn được gắn nhãn, và không tự động chặn gate kế tiếp. Nới lỏng một điều kiện (đổi người phụ trách, kéo dài hạn, hạ mức ưu tiên) phải qua một bước xem xét có ghi lại.',
  'Một số gate sau có điều kiện riêng, ví dụ điều kiện pháp lý “trước khi ra mắt” phải xong trước khi Gate 11 cho ra mắt.'],
 ex=['<i>(minh họa)</i> Gate 5 còn một việc thường: “chốt báo giá bao bì”. Ghi thành Next Action (người phụ trách: Procurement, hạn: trước Gate 6, tiêu chí: có báo giá bằng văn bản). Gate đi tiếp bằng Proceed with Conditions.',
     '<i>(minh họa)</i> Gate 7 còn một việc mức Critical về an toàn: dù ghi đầy đủ, Proceed with Conditions vẫn bị từ chối cho tới khi việc đó đóng.']))
body.append(slide('req-actions','3.2 Next Action: việc còn lại có người, hạn, tiêu chí','1 phút',
 ['Mỗi việc có: mô tả, người phụ trách, hạn, mức ưu tiên (Low, Medium, High, Critical), tiêu chí hoàn thành, điều kiện báo cấp trên, và trạng thái (Open, In Progress, Awaiting Information, Ready for Verification, Closed, Cancelled).',
  'Ảnh hưởng tới gate: chưa đóng mức thường thì chặn Proceed thường, Proceed with Conditions cho qua; Critical chưa đóng chặn cả hai; Closed hoặc Cancelled không chặn. Mỗi việc thuộc về một gate; khi đóng giai đoạn, hệ thống xét Next Action của cả ba gate trong phase (slide {n:req-phase}).',
  'Đóng việc: việc rủi ro cao hoặc về an toàn, pháp lý, claim, phát hành, chất lượng nguyên liệu phải do <b>người xác minh độc lập</b> đóng, không phải người phụ trách. Việc hành chính mức thấp thì người phụ trách tự đóng, kèm bằng chứng. Hủy việc quan trọng cần lý do và đánh giá tác động.',
  'Phần theo dõi sau khi gate qua đã nói ở slide {n:req-hard}.'],
 ex=['<i>(minh họa)</i> Việc “hoàn tất báo cáo ổn định 3 tháng” (mức High, loại Claims) do QA phụ trách. Khi xong, QA chuyển sang Ready for Verification, rồi một người khác (không phải QA) xác minh và đóng.']))
body.append(slide('req-gate','4.1 Trạng thái của một gate','1,5 phút',
 ['Mỗi gate có một <b>trạng thái</b>, nằm trong Phase Gate Flow của gate. <b>Đường đi chính</b> có ba trạng thái: Not Started (chưa bắt đầu), In Progress (đang làm) và Complete (đã làm xong). Slide kế tiếp (slide {n:req-flow}) cho thấy trạng thái đổi theo từng việc.',
  '<b>Complete</b> là điều kiện để ký cho gate đi tiếp: ký Proceed hoặc Proceed with Conditions bị từ chối nếu gate chưa Complete.',
  'Ba trạng thái còn lại là <b>rẽ khỏi đường chính</b> và gate chưa qua. <b>Gap</b> (còn khoảng trống) không cho Proceed thường: khoảng trống phải được đánh giá mức độ, rồi hoặc được mang theo bằng một việc có theo dõi, hoặc được giải quyết. <b>Hold</b> (tạm dừng) và <b>N/A</b> (không áp dụng) không bao giờ là qua.',
  'Gate chỉ <b>qua</b> khi trạng thái là Complete và quyết định là Proceed hoặc Proceed with Conditions, kèm hết blocker và đủ chữ ký. Quyết định là phần người duyệt chọn khi ký, nói ở slide {n:req-sign}. Gate mở theo thứ tự: Gate 2 chỉ mở khi Gate 1 đã qua; riêng Gate 10 đến 12 chạy theo từng thị trường.'],
 ex=['Gate 3 đang In Progress và ai đó muốn ký Proceed: hệ thống từ chối, báo “stage status là In Progress, hãy lưu là Complete trước”.',
     'Trạng thái Gap (có khoảng trống) không cho Proceed thường: gap phải được đánh giá mức độ và được mang theo bằng một việc có theo dõi, hoặc được giải quyết.']))
body.append(slide('req-flow','4.2 Từ blocker đến gate mở: trạng thái đổi theo từng việc','2 phút',
 ['Slide này nối slide trước, về trạng thái của gate (slide {n:req-gate}), với slide về lúc ký (slide {n:req-sign}), và dùng đúng năm việc của slide mục lục (slide {n:pass-gate}).',
  '(1) Làm các việc trong bảng chọn, bảng yêu cầu và Key Gate Checks; gate ở trạng thái In Progress. (2) Xử lý xong các yêu cầu đang chặn gate, tức là các blocker; danh sách blocker giảm dần. (3) Xử lý Next Action còn mở; Next Action Critical phải đóng. (4) Điền Phase Gate Flow, gồm Owner, hạn và bằng chứng, rồi đặt trạng thái Complete; Phase Gate Flow <b>cũng là một blocker</b>. (5) Ba người ký Prepared, Reviewed, Approved, mỗi người bằng mã xác thực; người Approved chọn quyết định.',
  'Chữ ký là dòng cuối cùng, chỉ thỏa được bằng cách ký. Ký Proceed hoặc Proceed with Conditions bị từ chối nếu gate chưa Complete; hệ thống cũng từ chối nếu lúc người Approved ký còn blocker. <b>Chữ ký của người Approved là quyết định cuối cùng của gate.</b> Gate qua thì gate sau mở và dữ liệu đã ký bị khóa.',
  'Nếu gặp khoảng trống thì trạng thái rẽ sang Gap, tạm dừng thì Hold, không áp dụng thì N/A, và gate chưa qua.'],
 ex=['Trên màn hình Gate 1: tiêu đề ghi “7 blocking the sign-off”. Đó là sáu yêu cầu cộng Phase Gate Flow. Dòng chữ ký không được đếm vì chỉ ký mới thỏa nó.']))
body.append(slide('req-sign','5.1 Khi ký: chọn gì, của ai là quyết định, và nếu Hold hoặc N/A','1 phút',
 ['Cửa sổ ký có <b>bốn lựa chọn</b>: Proceed, Proceed with Conditions, Hold, N/A. Backtrack không nằm trong cửa sổ ký, đó là hành động riêng ở Phase Gate Flow.',
  'Hold, N/A và Proceed with Conditions bắt buộc có ghi chú. Mỗi lần ký cần mã 6 số từ ứng dụng authenticator.',
  'Lựa chọn của Prepared và Reviewed là <b>khuyến nghị</b> của họ. Lựa chọn của Approved là <b>quyết định của gate</b>.',
  'Nếu Approved chọn Hold hoặc N/A: gate ghi đúng quyết định đó và chưa qua; gate vẫn là gate đang mở, các gate sau vẫn khóa; muốn đi tiếp, người Approved rút chữ ký (kèm lý do) rồi ký lại.'],
 ex=['Reviewed ký Proceed, Approved ký Hold. Màn hình hiện nhãn “Decisions differ” và cảnh báo “quyết định của bạn khác người trước, bạn vẫn ký được, chữ ký của bạn là quyết định của gate”.',
     'Người ký Proceed khi gate còn In Progress sẽ thấy lỗi ngay trong cửa sổ ký. Ký Hold thì được ở mọi trạng thái, vì dừng lại không cần gate xong.']))
body.append(slide('critical','5.2 Gate quan trọng cần thêm một người đại diện chức năng độc lập','1 phút',
 ['Với 7 gate quan trọng (3, 4, 7, 8, 9, 10, 11), ngoài ba chữ ký của <b>ba người khác nhau</b> còn cần một người đại diện chức năng độc lập.',
  'Project Lead chỉ định người này <b>trước khi</b> ai được ký. Người Reviewed hoặc Approved phải chính là người đại diện chức năng đó.',
  'Ở gate thường, chỉ cần người chuẩn bị khác hai người còn lại.'],
 ex=['Gate 7 (an toàn mẹ và bé): người đại diện là Safety hoặc Scientific Review. Gate 9 (ổn định, sẵn sàng phát hành): người đại diện là Quality. Gate 3 (claim): Technical hoặc Regulatory.',
     'Ai chỉ định ai: Owner của gate chỉ định Prepared và Reviewed; Approved và người đại diện chức năng do Lead (hoặc quản trị viên) chỉ định.']))
body.append(slide('req-phase','5.3 Đóng một giai đoạn: ba điều kiện của phase, rồi ba chữ ký','1,5 phút',
 ['Ngoài chữ ký của từng gate còn có chữ ký <b>đóng cả giai đoạn</b>. Một giai đoạn có ba gate. Slide chỉ nói những điều kiện thuộc riêng phase; Key Gate Check và Next Action đã được kiểm ở từng gate (các slide trước), nên không nhắc lại, dù hệ thống vẫn kiểm lại cả hai lúc đóng phase.',
  'Ba điều kiện của phase: (1) ba gate đã qua; (2) tám góc nhìn (8 Angles) đã xét, hoặc N/A kèm lý do; (3) pre-work của phase, tức là dữ liệu đã nhập sớm vào phase này trước khi phase mở (phase chỉ mở khi phase trước đã đóng, nhưng ứng dụng vẫn cho nhập sớm); mỗi bảng đã lưu lúc đó được đánh dấu là một mục pre-work, và người phụ trách lĩnh vực của bảng phải xem rồi chọn Accepted, Updated hoặc Rejected. Phase 1 không có pre-work vì không có gì đi trước nó.',
  'Khi ba điều kiện đúng thì khối chữ ký mới mở. Ba chữ ký là Prepared, Reviewed, Approved: Lead chỉ định từng người, chỉ đúng người đó ký được bằng tài khoản và mã xác thực của chính mình; người chuẩn bị phải khác người duyệt và người phê duyệt. Ngay khi có một trong ba chữ ký, phần dữ liệu riêng của phase chỉ còn đọc: tám góc nhìn (8 Angles), tóm tắt bằng chứng, xác nhận pre-work, và ở Phase 4 là các dòng yêu cầu không thuộc gate nào (đóng thay đổi). Dữ liệu của từng gate thì đã bị khóa từ khi gate qua. Muốn sửa phần của phase, người ký rút chữ ký, kèm lý do.',
  'Chữ ký phase không thay chữ ký gate: gate quyết định từng gate, phase là bước duyệt thêm khi đóng cả giai đoạn. Phase đóng xong thì gate đầu của phase kế tiếp mới mở.'],
 ex=['Phase 2 gồm Gate 4, 5, 6. Gate 6 vừa qua nhưng tám góc nhìn của phase chưa được xét: khối chữ ký phase vẫn khóa, và Gate 7 chưa mở.']))
body.append(slide('req-lock','6.1 Đã duyệt thì không sửa lặng lẽ','1 phút',
 ['<b>Khóa</b>: gate qua thì dữ liệu gắn với gate đó chỉ còn đọc. Nội dung đã ký mà đổi thì chữ ký báo cũ.',
  '<b>Backtrack</b>: muốn sửa phải mở lại gate kèm lý do. Bản ghi cũ và chữ ký cũ được giữ, không xóa.',
  '<b>Nhật ký</b>: mọi thay đổi ghi người làm và thời điểm; thay đổi trên gate ghi cả giá trị trước và sau.',
  'Kết quả: trả lời được “ai duyệt, dựa trên gì, khi nào” mà không cần hỏi lại ai.'],
 ex=['Backtrack từ Gate 8 về Gate 3 mở lại các gate từ 3 đến 8, và chữ ký của mọi giai đoạn bị chạm tới (giai đoạn 1, 2, 3) bị xóa khỏi trạng thái hiện hành, nhưng vẫn lưu trong lịch sử Backtrack. Không phải sửa thầm một ô.',
     'Thêm một thị trường sau khi Gate 1 đã qua: được phép, nhưng mở một bản đánh giá bắt buộc do Regulatory ghi, và thị trường đó chưa duyệt launch được cho tới khi đánh giá xong. Bỏ thị trường đã có thì không được, phải đánh dấu Withdrawn.']))
body.append(slide('req-change','6.2 Đổi công thức lớn: bằng chứng cũ không tự qua gate','1,5 phút',
 ['Nối từ slide {n:req-lock}: dữ liệu đã duyệt thì khóa; đây là chuyện xảy ra khi công thức đã duyệt cần đổi thật.',
  '<b>Change Control trước</b>: công thức đã duyệt chỉ đổi qua một change đã được đánh giá tác động và duyệt cho thực hiện, rồi mới tạo được phiên bản mới.',
  '<b>Quality quyết định</b>: người giữ chức năng Quality / change-control chọn, cho từng loại bằng chứng (độ ổn định, hiệu quả chất bảo quản, an toàn, hồ sơ...), cái nào phải làm lại cho phiên bản mới, cái nào dùng lại được. Loại đã có dòng ghi phiên bản cũ được xếp sẵn vào “làm lại”; muốn dùng lại phải viết lý do. Change công thức chưa có quyết định này thì chưa duyệt cho thực hiện được.',
  '<b>Gate đọc quyết định</b>: Gate 5, 7, 8, 9, 10, 11 không qua được cho đến khi mọi mục “làm lại” có bằng chứng ghi cho phiên bản mới.',
  'Chỉ áp dụng cho thay đổi lớn (Major). Thay đổi nhỏ (Minor) không mở lại gate nên không đụng đến bằng chứng.',
  'Nói thẳng nếu bị hỏi: danh sách loại bằng chứng, dấu hiệu “xếp sẵn làm lại” và người quyết định là cách đọc của đội phát triển, đã ghi thành câu hỏi để đội chuyên gia xác nhận ở vòng tới (chưa gửi).'],
 ex=['Đổi chất bảo quản của một serum, F1.0 thành F2.0. Trước đây F2.0 có thể qua Gate 9 chỉ bằng dữ liệu độ ổn định của F1.0 cộng ba chữ ký mới. Nay Quality ghi “làm lại” cho độ ổn định và hiệu quả chất bảo quản, nên Gate 9 chặn cho đến khi có dòng dữ liệu ghi F2.0.',
     'Cùng thay đổi đó, bao bì và lượng đóng không đổi: Quality chọn “dùng lại” và ghi “bao bì và lượng đóng không đổi, chỉ đổi hệ chất bảo quản”. Lý do được lưu cùng change.']))

body.append('<h2>Phụ lục A. Câu hỏi có thể được đặt, và trả lời</h2>')
body.append('''<table><tr><th style="width:34%">Câu hỏi</th><th>Trả lời trung thực</th></tr>
<tr><td>Nếu người ký không đồng ý với kết quả thì sao?</td><td>Họ chọn Hold (dừng) và ghi lý do bắt buộc. Gate ghi đúng quyết định đó và không qua. Khi xử lý xong, họ rút chữ ký (có lý do) rồi ký lại.</td></tr>
<tr><td>Ai cũng ký thay nhau được không?</td><td>Không. Mỗi chữ ký cần mã xác thực từ ứng dụng authenticator của chính người đó, và chỉ người được chỉ định mới ký. Ở gate thường người chuẩn bị phải khác hai người còn lại; ở gate quan trọng cần ba người khác nhau và một người đại diện chức năng độc lập.</td></tr>
<tr><td>Lead hoặc admin có ký thay được không?</td><td>Lead và admin chỉ định người ký, nhưng không ký thay. Với mục cần xác nhận của một chức năng mà chức năng đó chưa có người, hệ thống hiện “Unassigned” và chặn, Lead hay admin không thay thế được.</td></tr>
<tr><td>Sửa dữ liệu sau khi duyệt thì thế nào?</td><td>Dữ liệu gắn với gate đã qua chỉ còn đọc. Muốn sửa phải Backtrack kèm lý do; bản ghi cũ và chữ ký cũ được giữ. Thay đổi lớn (ví dụ công thức đã duyệt) đi qua Change Control, và bằng chứng của phiên bản cũ phải được Quality quyết định làm lại hay dùng lại (slide {n:req-change}).</td></tr>
<tr><td>Một thị trường thêm sau Gate 1 thì sao?</td><td>Được thêm, nhưng mở một bản đánh giá bắt buộc do Regulatory ghi. Thị trường đó chưa duyệt launch được cho tới khi đánh giá xong. Bỏ thị trường đã có thì không được: đánh dấu Withdrawn.</td></tr>
<tr><td>Hệ thống có thay thế quyết định của chuyên gia không?</td><td>Không. Hệ thống chỉ đảm bảo quy trình được theo, bằng chứng có đủ và đúng người ký. Quy tắc nghiệp vụ do đội chuyên gia chốt qua các vòng câu hỏi; chưa chốt thì ghi rõ là suy luận và đưa vào câu hỏi vòng sau.</td></tr>
<tr><td>Mất mạng hoặc Cosmetri ngừng thì sao?</td><td>Ứng dụng đọc dữ liệu Cosmetri mỗi lần và không lưu bản tạm, nên khi Cosmetri không phản hồi thì nhập BOM từ Cosmetri không chạy. Phần còn lại của ứng dụng vẫn dùng được. Dữ liệu công thức đã nhập vào dự án là bản sao tại thời điểm nhập.</td></tr>
<tr><td>Hồ sơ cũ đã có trong Excel thì sao?</td><td><b>[Chưa có câu trả lời.]</b> Nhập/xuất Excel là việc chưa làm. Chuẩn bị câu trả lời nếu bạn có kế hoạch di chuyển dữ liệu.</td></tr>
<tr><td>Bao giờ dùng được cho dự án thật?</td><td><b>[Điền mốc.]</b> Điều kiện: đội review trả lời vòng câu hỏi tiếp theo, hoàn thành thông báo, sao lưu và giám sát, và chạy thử một dự án thật (UAT).</td></tr>
<tr><td>Vì sao không mua phần mềm có sẵn? Chi phí bao nhiêu?</td><td><b>[Điền.]</b> Tài liệu này không có dữ liệu về chi phí hay so sánh với phần mềm khác, nên không đưa con số.</td></tr>
</table>''')

body.append('<h2>Phụ lục B. Thuật ngữ</h2>')
body.append('''<table><tr><th style="width:22%">Thuật ngữ</th><th>Nghĩa và cách nói</th></tr>
<tr><td>Gate (cổng)</td><td>Điểm dừng của dự án: đủ yêu cầu bắt buộc và đủ chữ ký mới đi tiếp. Có 12 gate trong 4 giai đoạn.</td></tr>
<tr><td>Blocker</td><td>Yêu cầu cần chặn mà chưa đạt. Hệ thống liệt kê ngay ở gate.</td></tr>
<tr><td>Mandatory / Conditional / Supporting</td><td>Ba mức yêu cầu: bắt buộc; bắt buộc khi điều kiện áp dụng cho dự án; thực hành tốt, không chặn.</td></tr>
<tr><td>Phase Gate Flow</td><td>Thẻ ở mỗi gate để Owner xác nhận trạng thái, quyết định, hạn và bằng chứng; cũng là một blocker.</td></tr>
<tr><td>Proceed with Conditions</td><td>Đi tiếp, kèm điều kiện được ghi thành Next Action có theo dõi. Không gỡ được việc Critical hay thiếu bằng chứng bắt buộc.</td></tr>
<tr><td>Next Action</td><td>Việc còn lại có người phụ trách, hạn, tiêu chí hoàn thành, mức ưu tiên.</td></tr>
<tr><td>Assessment</td><td>Câu trả lời Yes/No/Pending do người làm việc nhập, quyết định yêu cầu Conditional có áp dụng không.</td></tr>
<tr><td>Acknowledgement</td><td>Xác nhận của người giữ chức năng độc lập rằng kết luận “không áp dụng” là đúng, dù kết luận đó đến từ câu trả lời Assessment, từ ô đã tick và bản ghi của dự án, hay từ dữ liệu chung của công ty.</td></tr>
<tr><td>Backtrack</td><td>Mở lại gate đã qua kèm lý do; bản ghi cũ và chữ ký cũ được giữ.</td></tr>
<tr><td>Công thức (Formula BOM)</td><td>Bảng thành phần và tỷ lệ của sản phẩm, ghi và sửa trên trang Formula BOM. Việc pha thử, thử nghiệm (trials) ghi riêng vào Development Iteration Log; những thử nghiệm không kiểm soát này không bị khóa.</td></tr>
<tr><td>Khóa công thức</td><td>Việc Gate 5 (Formula, BOM &amp; Costing) được duyệt. Từ lúc đó công thức đã duyệt trở thành bản gốc được kiểm soát: muốn đổi phải qua Change Control, kể cả khi dự án đã Backtrack về Gate 5. Một thay đổi lớn tạo phiên bản công thức mới và mở lại các Gate 4 đến 9. Gate 4 (sàng lọc nguyên liệu và nhà cung cấp) đứng trước khóa công thức.</td></tr>
<tr><td>Change Control</td><td>Quy trình thay đổi có kiểm soát sau khi dữ liệu đã được duyệt.</td></tr>
<tr><td>Authenticator</td><td>Ứng dụng tạo mã 6 số trên điện thoại, dùng để xác nhận mỗi chữ ký.</td></tr>
<tr><td>Cosmetri</td><td>Hệ thống dữ liệu công thức và nguyên liệu bên ngoài. MBc360 chỉ đọc, không ghi.</td></tr>
<tr><td>PIF</td><td>Hồ sơ thông tin sản phẩm. Hồ sơ PIF của thị trường phải duyệt trước khi duyệt ra mắt ở thị trường đó.</td></tr>
</table>''')

body.append('<h2>Phụ lục C. Ví dụ thực tế dùng được khi cần minh họa</h2>')
body.append('''<p>Các ví dụ dưới đây lấy từ quy tắc hoặc dữ liệu thật của ứng dụng. Dùng khi cần một ví dụ cụ thể.</p>
<table><tr><th style="width:24%">Chủ đề</th><th>Ví dụ</th></tr>
<tr><td>Thành phần cần xem sớm</td><td>Danh sách thành phần cấm và hạn chế của workbook có dòng <b>Retinol / Retinyl Palmitate / Tretinoin</b> (hạn chế, thận trọng khi mang thai; trong workbook gắn với Gate 7). Theo quy tắc hiện tại, dòng này phải được phân loại từ <b>Gate 4</b>, không đợi tới Gate 7. Dòng <b>Bisphenol S</b> (liên quan bao bì, gắn với Gate 6) thì bắt đầu được xem từ Gate 6.</td></tr>
<tr><td>Claim cần bằng chứng</td><td>Mỗi claim có mức bằng chứng từ A đến E. Claim chỉ ở mức D, E hoặc chưa có mức nào bị coi là giả thuyết và không được duyệt (Supported). Claim đang phát triển vẫn nhập được; chỉ chặn khi cố duyệt phát hành.</td></tr>
<tr><td>Một sản phẩm, nhiều thị trường</td><td>Dự án bán ở Vietnam và Australia: Gate 10 đến 12 có hai làn. Vietnam có thể ở Gate 11 trong khi Australia còn ở Gate 10. Một thị trường được duyệt không làm các thị trường khác trông như đã sẵn sàng. Hồ sơ PIF của thị trường phải duyệt trước khi duyệt launch ở thị trường đó.</td></tr>
<tr><td>Sản phẩm cho trẻ</td><td>Tick Infant 0+ làm bật quy trình an toàn trẻ sơ sinh ở nhiều gate. Gate 7 có một khối riêng gồm 8 hàng cho trẻ sơ sinh (INF-01 đến INF-08). Chọn Family use mà chưa nêu nhóm tuổi thì chặn cho tới khi xác nhận.</td></tr>
<tr><td>Yêu cầu thương mại</td><td>Dòng “Target cost or commercial boundary” trong bảng yêu cầu Phase 1: chọn Must thì kết quả tính chi phí ở Gate 5 trở thành mục Conditional chặn gate. Chọn Should hoặc Could thì chỉ còn nhắc nhẹ.</td></tr>
<tr><td>Chữ ký cũ</td><td>Gate 2 đã ký, sau đó dự án thêm một thị trường mới. Chữ ký Gate 2 vẫn còn hiệu lực, vì thêm thị trường không làm mở lại gate nào; thay vào đó mở một bản đánh giá riêng của Regulatory cho thị trường đó. Ngược lại, nếu nội dung mà một chữ ký phủ bị đổi bằng đường khác thì chữ ký báo “cũ” và phải ký lại.</td></tr>
</table>''')

doc = '<!DOCTYPE html><html lang="vi"><head><meta charset="utf-8"><title>MBc360: tài liệu nói khi thuyết trình</title><style>%s</style></head><body>%s</body></html>' % (CSS, '\n'.join(body))
doc = resolve(doc)
out = os.path.join(ROOT, 'MBc360_Tai_lieu_noi_thuyet_trinh.html')
open(out, 'w', encoding='utf-8').write(doc)
print('wrote', out, len(doc))
