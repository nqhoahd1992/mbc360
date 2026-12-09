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

body.append('<h2>Phần 1. Mở đầu (slide {r:problem:req-overview})</h2>')
body.append(slide('problem','Vấn đề','1 phút',
 ['“Quy trình phát triển sản phẩm của chúng ta hiện nằm trong 64 sheet Excel.” (Workbook V18 có 55 sheet; cùng workbook v2 bổ sung thì ứng dụng theo dõi 64 tab.) Kết slide bằng câu hỏi “64 sheet đó gồm những gì?” để sang slide kế tiếp.',
  'Ba nỗi đau: khó biết dự án đang ở đâu; khó chứng minh ai đã duyệt; và với mỹ phẩm, không có gì ngăn một claim chưa đủ bằng chứng, một thành phần bị cấm hay một hồ sơ pháp lý còn thiếu đi tiếp sang gate sau.',
  'Nhấn mạnh: đây là <b>khoảng trống của quy trình</b>, không phải kể một sự cố cụ thể.'],
 ex=['<i>(minh họa)</i> Hôm nay muốn biết một sản phẩm đang kẹt ở đâu, người quản lý phải mở sheet tiến độ, sheet claim, sheet nguyên liệu, rồi hỏi ba người xem việc nào đã xong. Mỗi người có một phiên bản file.',
     'Trong Excel, một ô đã được duyệt vẫn sửa được mà không để lại dấu vết. Trong MBc360, việc sửa dữ liệu đã duyệt phải mở lại gate kèm lý do (slide {n:req-lock}).']))
body.append(slide('xl-book','64 sheet đó chia thành bốn nhóm','1,5 phút',
 ['Nối từ slide trước: “64 sheet đó gồm những gì?”. Cho giám đốc thấy “đây là file Excel bạn đang quen”. Bốn nhóm: <b>4 Phase page</b> (mỗi giai đoạn một sheet); <b>45 sổ bằng chứng</b>, mỗi sổ một chủ đề; <b>9 sheet hồ sơ NPD front-end</b> (bốn bước nghiên cứu trước khi khóa công thức và các sheet tham chiếu); <b>6 sheet hệ thống</b> (giới thiệu, hướng dẫn, danh sách yêu cầu, chỉ mục mẫu, bản đồ gate, góp ý). Cộng lại 64.',
  'Nhấn mạnh: trong Excel người phụ trách chỉ được ghi vào tên sheet và dòng đầu, không có chỗ nào để bắt buộc ai phải làm gì.',
  'Các slide tiếp theo mở từng loại: Phase page (kèm 12 gate), sổ bằng chứng và hồ sơ NPD front-end.'],
 ex=['Tên 45 sổ còn mang tên người phụ trách ở phía trước. Khi chuyển sang MBc360, tên người không còn nằm trong tên sổ mà được chọn cho từng dự án (slide {n:xl-map}).']))
body.append(slide('xl-phase','Bốn Phase page dùng chung một bố cục','2 phút',
 ['Bên trái là bảy khối có mặt ở cả bốn Phase page, theo đúng thứ tự trên sheet: đầu trang (người phụ trách và bốn tài liệu tham chiếu của phase), Project Identification, Phase Gate Flow, bảng chọn, Key Gate Checks, 8 Angles Coverage, Sign-off.',
  'Bên phải là phần riêng của từng giai đoạn: các bảng chọn. Mỗi bảng chọn là một câu hỏi (ví dụ “Target users”), mỗi dòng là một đáp án có thể chọn, và mỗi dòng có cùng các cột: gate, đáp án, chọn hay không, người phụ trách, trạng thái, đường dẫn bằng chứng, ghi chú.',
  'Số bảng đếm trên chính sheet Excel: Phase 1 có 6 bảng, Phase 2 có 6, Phase 3 có 8, Phase 4 có 5.',
  'Nói rõ: Excel ghi được tất cả những thứ này, nhưng không có gì bắt buộc phải điền, và ô chữ ký chỉ là chỗ gõ tên.'],
 ex=['Phase 3 có 8 bảng, trong đó có Skincare for Two và bốn ngăn an toàn: thai kỳ, cho con bú, em bé, bơi.',
     'Phase 1 có 6 bảng chọn: vùng cơ thể, loại sản phẩm, người dùng, thị trường, claim, đường chứng minh ban đầu.']))
body.append(slide('what','Bốn giai đoạn, mười hai gate','1,5 phút',
 ['Nối từ slide Phase page: mỗi Phase page giữ ba gate, cộng lại là 12 gate. Chỉ vào sơ đồ từ trái sang phải. Bốn giai đoạn: User &amp; Product Definition (Gate 1–3), Ingredient &amp; Formula Qualification (Gate 4–6), Validation &amp; Quality Control (Gate 7–9), Evidence, Release &amp; Improvement (Gate 10–12).',
  'Mỗi gate là một <b>điểm dừng</b> của quy trình.',
  'Bảy gate viền đỏ (3, 4, 7, 8, 9, 10, 11) là gate quan trọng. Vì sao quan trọng sẽ nói ở slide {n:critical}.',
  'Slide kế tiếp nói một gate dừng như thế nào: trạng thái và năm quyết định.'],
 ex=['Gate 4 là sàng lọc nguyên liệu và nhà cung cấp, đứng <b>trước</b> Gate 5 là khóa công thức. Nghĩa là không thể chốt công thức khi nguyên liệu chưa được xem.',
     'Gate 7 là an toàn khi tiếp xúc với mẹ và bé. Gate 10 là hồ sơ pháp lý và bằng chứng claim. Gate 12 là theo dõi sau khi bán.']))
body.append(slide('req-gate','Một gate là một điểm dừng, với năm quyết định','1 phút',
 ['Mỗi gate có hai thứ: <b>trạng thái</b> (Not Started, In Progress, Complete, Gap, Hold, N/A) và <b>quyết định</b> (Proceed, Proceed with Conditions, Hold, Backtrack, N/A).',
  'Gate chỉ <b>qua</b> khi trạng thái là Complete và quyết định là Proceed hoặc Proceed with Conditions. Các tổ hợp khác thì chưa qua.',
  'Gate mở theo thứ tự: Gate 2 chỉ mở khi Gate 1 đã qua.',
  'Slide kế tiếp mở sổ bằng chứng, là nơi ghi bằng chứng cho các gate.'],
 ex=['Gate 3 đang In Progress và ai đó muốn ký Proceed: hệ thống từ chối, báo “stage status là In Progress, hãy lưu là Complete trước”.',
     'Trạng thái Gap (có khoảng trống) không cho Proceed thường: gap phải được đánh giá mức độ và được mang theo bằng một việc có theo dõi, hoặc được giải quyết.']))
body.append(slide('xl-register','Mỗi sổ ghi bằng chứng của một chủ đề','2 phút',
 ['Bên trái là cách một sổ được dựng: dòng REVIEW OWNER, tên sổ và mục đích, bảng dữ liệu (mỗi cột một thông tin, mỗi dòng một bản ghi), rồi cột bằng chứng là đường dẫn tới tài liệu gốc (SDS, CoA, báo cáo thử nghiệm).',
  'Bên phải là hai kiểu sổ: <b>sổ có sẵn danh sách</b> (công ty đã điền sẵn các dòng, người dùng chỉ ghi trạng thái và bằng chứng) và <b>sổ ghi dần</b> (dòng trống, thêm một dòng mỗi khi có một bản ghi mới).',
  'Dải dưới cùng cho biết 45 sổ chia theo chủ đề: bằng chứng, an toàn và claim 13; pháp lý và hồ sơ PIF 9; marketing và truyền thông 6; công thức và sản xuất 5; bao bì và artwork 4; nguyên liệu và họ sản phẩm 3; GMP, vi sinh và ổn định 3; chi phí và hậu mãi 2. Tổng bằng 45.',
  'Chốt: dữ liệu rất giàu, nhưng mỗi sổ là một file con riêng, không có gì nối sổ với gate nào đang chờ nó.'],
 ex=['Sổ có sẵn danh sách: Prohibited Ingredients, 12 nhóm thành phần như paraben, phthalate; người dùng ghi tình trạng của sản phẩm với từng nhóm.',
     'Sổ ghi dần: Supplier &amp; Raw Material, mỗi nguyên liệu một dòng với nhà cung cấp, SDS, CoA.']))
body.append(slide('xl-npd','Bốn bước nghiên cứu phải xong trước khi khóa công thức','1,5 phút',
 ['Nhóm này khác hai loại trước: đây không phải nơi ghi bằng chứng đã có, mà là phần nghiên cứu và lập kế hoạch phải xong trước khi khóa công thức. Sheet Roadmap quy định bốn bước theo thứ tự: nhu cầu và cơ sở khoa học; đối thủ và giải pháp hiện có; sản phẩm mục tiêu và công nghệ nền; kế hoạch bằng chứng.',
  'Mỗi bước có sheet riêng và gate ký duyệt (đọc từ cột “Sign-off gate” của Roadmap): bước 1 ở Gate 2, bước 2 ở Gate 3, bước 3 mở từ Gate 3 và phải xong, ký duyệt trước khi khóa công thức ở Gate 5; bước 4 có kế hoạch trước khi khóa công thức ở Gate 5, còn quy trình thử nghiệm chi tiết ở Gate 8. (Sheet chỉ ghi “SG03→SG05” và “SG05 / SG08”; cách đọc này theo nội dung từng bước.) Roadmap nói hai điều: làm công thức bị giữ lại cho đến khi bước 1 đến 3 được ký duyệt; và kế hoạch bằng chứng của bước 4 phải có trước khi khóa công thức ở Gate 5.',
  'Chín sheet của nhóm gồm bốn sheet bước, sheet Roadmap, Needs Document và ba sheet tham chiếu (Ingredient Monograph, Evidence &amp; Search Rules, Ingredient Review). Không phải sheet nào cũng là bảng nhiều dòng: có sheet là biểu mẫu, có sheet là bảng quy tắc xếp bậc bằng chứng.',
  'Nói rõ: trong Excel, quy tắc “giữ lại” chỉ là một dòng chữ, không có gì ngăn ai bắt đầu làm công thức sớm.'],
 ex=['Bước 4 yêu cầu lập kế hoạch bằng chứng (điểm đo, nhóm so sánh, kết quả tối thiểu chấp nhận được, định nghĩa thất bại) trước khi khóa công thức, rồi mới đến quy trình thử nghiệm chi tiết sau khi có mẫu thử.']))
body.append(slide('xl-map','Mỗi nhóm của Excel có chỗ tương ứng trong MBc360','1,5 phút',
 ['Cầu nối sang phần giải pháp, đi theo đúng bốn nhóm ở slide {n:xl-book}: không bỏ gì của file Excel, mỗi nhóm có một chỗ tương ứng.',
  '<b>Phase page</b> thành trang Phase 1 đến 4, dữ liệu lưu riêng cho từng dự án. Bên trong: Phase Gate Flow thành bảng quyết định 12 gate, gate mở theo thứ tự; bảng chọn và Key Gate Checks giữ nguyên cột nhưng mục bắt buộc chưa xong chặn gate; ô Sign-off để gõ tên thành chữ ký xác thực qua Google Authenticator, mỗi người ký bằng tài khoản M365 của mình.',
  '<b>Sổ bằng chứng</b> gom theo nhóm trách nhiệm và dùng danh sách chung của công ty. Tên người trong tên sheet thành người phụ trách được chọn cho từng dự án khi tạo dự án, vì mỗi dự án có một nhóm người khác nhau.',
  '<b>Hồ sơ NPD front-end</b> có trang riêng cho từng bước, và bước chưa xong chặn gate tương ứng (Gate 2, 3, 5, 8). <b>Hệ thống và tham chiếu</b> thành nhóm System Guide &amp; Reference.',
  'Từ đây vào phần nền tảng, slide {n:req-overview}.']))
body.append(slide('req-overview','Sáu yêu cầu cần có và cách phần mềm đáp ứng','30 giây',
 ['Chỉ đọc cột trái, nói: “Đây là những gì MBC đòi hỏi ở một dự án. Các slide sau cho thấy phần mềm biến từng đòi hỏi thành ràng buộc thế nào.”',
  'Sáu dòng: đi qua 12 gate theo thứ tự; mỗi gate có việc bắt buộc; việc phải có bằng chứng; đúng người quyết định; không sửa lặng lẽ sau khi duyệt; mỗi thị trường một đường.']))

body.append('<h2>Phần 2. Nền tảng: yêu cầu của MBC và cách phần mềm giải quyết (slide {r:req-blockers:req-change})</h2>')
body.append(slide('req-blockers','Ba mức yêu cầu, chỉ hai mức đầu sinh ra blocker','1 phút',
 ['Mỗi gate có danh sách yêu cầu riêng, chia ba mức theo định nghĩa của chính đội chuyên gia: <b>Mandatory</b> phải xong trước khi gate qua; <b>Conditional</b> chỉ bắt buộc khi điều kiện áp dụng cho dự án; <b>Supporting</b> là thực hành tốt, không giữ gate lại.',
  '<b>Blocker</b> là yêu cầu cần chặn mà chưa đạt. Hệ thống liệt kê blocker ngay ở gate, bấm vào là tới đúng chỗ xử lý.',
  'Danh sách chia ba nhóm theo thứ tự làm: yêu cầu của gate, Phase Gate Flow, chữ ký.',
  'Các yêu cầu còn chia theo một chiều khác, <b>độc lập với ba mức</b>: yêu cầu chưa xong có <b>cho gate đi tiếp bằng Proceed with Conditions</b> hay không. <b>Cho đi tiếp</b>: chưa xong vẫn cho gate qua nếu được ghi thành Next Action; gồm việc còn mở ở mức thường và một số yêu cầu được đánh dấu riêng (ví dụ kết quả tính chi phí ở Gate 5 khi chi phí là Must). <b>Không cho đi tiếp</b>: chưa xong thì vẫn chặn gate; gồm việc Critical còn mở, bằng chứng bắt buộc chưa đủ, lý do không áp dụng của mục quan trọng chưa được xác nhận, an toàn cho mẹ bầu và cho con bú.',
  'Một yêu cầu Mandatory cũng có thể là loại gỡ được, và một yêu cầu Conditional không mặc định là gỡ được. Slide về ngoại lệ có kiểm soát nói tiếp phần theo dõi sau khi gate qua.',
  'Đừng gọi ba mức là “ba loại blocker”: Supporting không bao giờ chặn. Nếu cùng một việc trở thành bắt buộc ở một dự án nào đó, nó nằm ở một mục Conditional riêng, không phải mục Supporting được nâng lên.'],
 ex=['Gate 1 hiện sáu yêu cầu bắt buộc: Product request record, Project owner, Request source, Initial product scope, Initial target market and user, Initial constraints/known deadlines/risk flags.',
     'Supporting: kết quả tính chi phí ở Gate 5. Chưa nhập thì chỉ bị nhắc ở nhóm “Will not block, but confirm”, gate vẫn qua. Chỉ khi yêu cầu thương mại của dự án được đặt là <b>Must</b> (dòng “Target cost or commercial boundary” ở bảng yêu cầu Phase 1, tab Gate 02) thì một mục Conditional riêng mới chặn.']))
body.append(slide('req-trigger','Yêu cầu Conditional: mỗi sản phẩm có bộ yêu cầu riêng','1 phút',
 ['Không phải mọi sản phẩm cùng yêu cầu. Yêu cầu Conditional bật lên theo dữ liệu của dự án và có <b>ba trạng thái</b>: áp dụng, không áp dụng, chưa đánh giá (Pending).',
  'Điểm quan trọng nhất: <b>chưa đánh giá cũng chặn gate</b>. Nếu không, một câu hỏi bị bỏ trống sẽ lặng lẽ biến thành “không áp dụng”.',
  'Kết luận “không áp dụng” có thể đến từ câu trả lời Assessment của người làm việc, từ dữ liệu dự án hoặc từ N/A do người chọn kèm lý do; hệ thống ghi lại lý do. Với mục quan trọng, người giữ chức năng độc lập phải xác nhận (Acknowledgement, slide {n:req-critical}). Ba trạng thái này do câu trả lời Assessment cùng dữ liệu dự án quyết định; slide kế tiếp tách hai khái niệm đó.'],
 ex=['Sản phẩm có người dùng <b>Infant 0+</b>: quy trình an toàn trẻ sơ sinh bật lên ở nhiều gate khác nhau (Gate 2, 4, 5, 6, 7, 8–9, 10), tổng cộng 8 mục Conditional.',
     'Sản phẩm chọn <b>Family use</b> (dùng cho cả gia đình): hệ thống không tự coi là có trẻ nhỏ, nhưng bắt buộc xác nhận các nhóm tuổi thực tế. Chưa xác nhận thì coi là chưa đánh giá và chặn, thay vì lặng lẽ bỏ qua cả quy trình trẻ em.'])) 
body.append(slide('req-assess','Ba trạng thái từ đâu ra: Assessment và Acknowledgement','1 phút',
 ['Nối từ ba trạng thái ở slide {n:req-trigger}: trạng thái do đâu mà có, và ai kiểm tra nó.',
  '<b>Assessment</b>: người làm việc trả lời một câu hỏi về sản phẩm (Yes, No hoặc Pending), ví dụ “Có nghiên cứu trên người không?”. Câu trả lời cùng dữ liệu của dự án và của công ty quyết định yêu cầu Conditional ở trạng thái áp dụng hay không áp dụng. Pending là chưa đánh giá, vẫn chặn.',
  '<b>Acknowledgement</b>: người giữ chức năng độc lập (Safety, Regulatory, Quality...) xác nhận rằng kết luận “không áp dụng” là đúng, dù kết luận đó đến từ câu trả lời Assessment, từ ô đã tick và bản ghi của dự án, hay từ dữ liệu chung của công ty. Khi nào Acknowledgement là bắt buộc: slide {n:req-critical}.',
  'Hai thứ <b>không đi theo cặp 1-1</b>: một Assessment có thể kéo theo nhiều Acknowledgement, hoặc không có cái nào.'],
 ex=['Kết luận “không áp dụng” có thể đến từ ba nguồn. Câu trả lời Assessment: “Có nghiên cứu trên người không?” trả lời No. Dữ liệu của dự án: không tick nhóm mẹ bầu hay trẻ sơ sinh ở Gate 2, danh sách claim không có claim nào cần Regulatory xem, dự án không bán ở thị trường ASEAN. Dữ liệu chung của công ty: phân loại rủi ro nguyên liệu cho thấy công thức không có nguyên liệu bị đánh dấu, hồ sơ quy định của thị trường không có yêu cầu bao bì riêng.',
     'Assessment về trẻ sơ sinh (family use, contact) kéo theo 8 mục ở nhiều gate, mỗi mục cần Acknowledgement riêng khi không áp dụng. Assessment về mẹ bầu và cho con bú kéo theo 4 mục.',
     'Assessment “thay đổi chỉ mang tính hành chính?” (Gate 3) không có Acknowledgement nào vì mục của nó không nằm trong danh sách quan trọng.',
     'Trong 32 mục Conditional có điều kiện kích hoạt, 27 mục có Acknowledgement. Phần lớn điều kiện của chúng lấy từ dữ liệu của dự án hoặc của công ty chứ không từ một Assessment: nguyên liệu bị đánh dấu rủi ro, nhóm sản phẩm dễ nhiễm vi sinh, thị trường ASEAN, claim cần Regulatory xem.']))
body.append(slide('req-critical','Conditional quan trọng: “không áp dụng” phải được xác nhận','1 phút',
 ['Slide trước nói Assessment và Acknowledgement là gì; slide này nói khi nào Acknowledgement là <b>bắt buộc</b>. Chỉ khi cả ba điều kiện cùng đúng: (1) có <b>kết luận Không áp dụng</b>, từ câu trả lời Assessment, từ dữ liệu, hoặc do người dùng chọn N/A kèm lý do ở bảng yêu cầu Phase 2 đến 4 (trẻ sơ sinh, thai kỳ, nghiên cứu trên người, độ ổn định, hồ sơ quy định, đóng Change Control); (2) mục thuộc <b>nhóm quan trọng</b>, theo bảng của chính đội chuyên gia; (3) <b>người giữ chức năng độc lập xác nhận</b> (Acknowledgement), chưa xác nhận thì vẫn chặn.',
  'Một số dòng của các bảng đó không bao giờ được chọn N/A, ví dụ ba dòng về độ ổn định và hai dòng về hồ sơ quy định.',
  'Proceed with Conditions không gỡ được chặn này.',
  'Người giữ chức năng đã được khai báo khi tạo dự án (bắt buộc cho mọi chức năng). Chỉ người đó xác nhận được; Lead và quản trị viên không xác nhận thay. Dự án tạo trước khi bắt buộc khai báo có thể còn chức năng “Unassigned”; khi đó mục bị chặn.',
  'Không có nút từ chối: người không đồng ý thì không xác nhận, gate vẫn bị chặn cho tới khi ai đó sửa dữ kiện đứng sau lý do (ví dụ tick nhóm mẹ bầu).',
  'Xác nhận chỉ có giá trị khi lý do còn khớp với dữ liệu hiện tại. Dữ liệu đổi làm kết luận không còn đúng thì xác nhận cũ mất hiệu lực và phải xác nhận lại.'],
 ex=['Với quy trình trẻ sơ sinh, màn hình ghi rõ người xác nhận: Safety / Scientific Review (Gate 2, 4, 5, 6, 7, 9, 10), Quality (Gate 6, 9), Safety / study reviewer (Gate 8), Regulatory (Gate 10).',
     '<i>(minh họa)</i> Sản phẩm kem tay chỉ dành cho người lớn, không tick nhóm mẹ bầu hay trẻ sơ sinh. Hệ thống ghi lý do “không có nhóm người dùng đặc biệt nên không áp dụng”. Người giữ chức năng liên quan (ví dụ Safety) xác nhận lý do đó. Nếu sau đó ai đó muốn tick “Pregnancy”, hệ thống từ chối cho tới khi xác nhận kia được rút, để không có xác nhận nào đứng trên một lý do đã sai.']))
body.append(slide('req-hard','Đi tiếp có điều kiện: việc còn dở thành Next Action','1 phút',
 ['Thực tế không phải việc nào cũng xong trước gate. Proceed with Conditions là cách <b>mang việc còn dở qua gate</b>, và công cụ để mang là <b>Next Action</b>: mỗi việc còn dở được ghi thành một Next Action có người phụ trách, hạn, tiêu chí hoàn thành, điều kiện báo cấp trên (slide {n:req-actions} nói chi tiết).',
  'Chỉ mang được việc mức thường. Việc Critical, bằng chứng bắt buộc, lý do không áp dụng của mục quan trọng chưa được xác nhận, và an toàn cho mẹ bầu và cho con bú không mang được (slide {n:req-blockers}).',
  'Sau khi gate qua, việc còn mở là điều kiện đã chấp nhận: vẫn bị theo dõi, quá hạn được gắn nhãn, và không tự động chặn gate kế tiếp. Nới lỏng một điều kiện (đổi người phụ trách, kéo dài hạn, hạ mức ưu tiên) phải qua một bước xem xét có ghi lại.',
  'Một số gate sau có điều kiện riêng, ví dụ điều kiện pháp lý “trước khi ra mắt” phải xong trước khi Gate 11 cho ra mắt.'],
 ex=['<i>(minh họa)</i> Gate 5 còn một việc thường: “chốt báo giá bao bì”. Ghi thành Next Action (người phụ trách: Procurement, hạn: trước Gate 6, tiêu chí: có báo giá bằng văn bản). Gate đi tiếp bằng Proceed with Conditions.',
     '<i>(minh họa)</i> Gate 7 còn một việc mức Critical về an toàn: dù ghi đầy đủ, Proceed with Conditions vẫn bị từ chối cho tới khi việc đó đóng.']))
body.append(slide('req-actions','Next Action: việc còn lại có người, hạn, tiêu chí','1 phút',
 ['Mỗi việc có: mô tả, người phụ trách, hạn, mức ưu tiên (Low, Medium, High, Critical), tiêu chí hoàn thành, điều kiện báo cấp trên, và trạng thái (Open, In Progress, Awaiting Information, Ready for Verification, Closed, Cancelled).',
  'Ảnh hưởng tới gate: chưa đóng mức thường thì chặn Proceed thường, Proceed with Conditions cho qua; Critical chưa đóng chặn cả hai; Closed hoặc Cancelled không chặn. Mỗi việc thuộc về một gate; khi đóng giai đoạn, hệ thống xét Next Action của cả ba gate trong phase (slide {n:req-phase}).',
  'Đóng việc: việc rủi ro cao hoặc về an toàn, pháp lý, claim, phát hành, chất lượng nguyên liệu phải do <b>người xác minh độc lập</b> đóng, không phải người phụ trách. Việc hành chính mức thấp thì người phụ trách tự đóng, kèm bằng chứng. Hủy việc quan trọng cần lý do và đánh giá tác động.',
  'Phần theo dõi sau khi gate qua đã nói ở slide {n:req-hard}.'],
 ex=['<i>(minh họa)</i> Việc “hoàn tất báo cáo ổn định 3 tháng” (mức High, loại Claims) do QA phụ trách. Khi xong, QA chuyển sang Ready for Verification, rồi một người khác (không phải QA) xác minh và đóng.']))
body.append(slide('req-flow','Từ blocker đến gate mở: bốn bước, không bỏ bước','1 phút 30 giây',
 ['Bốn bước: (1) làm các yêu cầu của gate; (2) Phase Gate Flow: Owner xác nhận trạng thái Complete, hạn, bằng chứng, đây <b>cũng là một blocker</b>; (3) ký ba lần: Prepared, Reviewed, Approved, mỗi người bằng mã xác thực; (4) gate qua, gate sau mở, dữ liệu đã ký bị khóa.',
  'Chữ ký là dòng cuối cùng, chỉ thỏa được bằng cách ký. Người Approved ký, quyết định đi tiếp được ghi nhận; hệ thống từ chối nếu lúc đó còn blocker.',
  '<b>Chữ ký của người Approved là quyết định cuối cùng của gate.</b>'],
 ex=['Trên màn hình Gate 1: tiêu đề ghi “7 blocking the sign-off”. Đó là sáu yêu cầu cộng Phase Gate Flow. Dòng chữ ký không được đếm vì chỉ ký mới thỏa nó.']))
body.append(slide('req-sign','Khi ký: chọn gì, của ai là quyết định, và nếu Hold hoặc N/A','1 phút',
 ['Cửa sổ ký có <b>bốn lựa chọn</b>: Proceed, Proceed with Conditions, Hold, N/A. Backtrack không nằm trong cửa sổ ký, đó là hành động riêng ở Phase Gate Flow.',
  'Hold, N/A và Proceed with Conditions bắt buộc có ghi chú. Mỗi lần ký cần mã 6 số từ ứng dụng authenticator.',
  'Lựa chọn của Prepared và Reviewed là <b>khuyến nghị</b> của họ. Lựa chọn của Approved là <b>quyết định của gate</b>.',
  'Nếu Approved chọn Hold hoặc N/A: gate ghi đúng quyết định đó và chưa qua; gate vẫn là gate đang mở, các gate sau vẫn khóa; muốn đi tiếp, người Approved rút chữ ký (kèm lý do) rồi ký lại.'],
 ex=['Reviewed ký Proceed, Approved ký Hold. Màn hình hiện nhãn “Decisions differ” và cảnh báo “quyết định của bạn khác người trước, bạn vẫn ký được, chữ ký của bạn là quyết định của gate”.',
     'Người ký Proceed khi gate còn In Progress sẽ thấy lỗi ngay trong cửa sổ ký. Ký Hold thì được ở mọi trạng thái, vì dừng lại không cần gate xong.']))
body.append(slide('req-phase','Đóng một giai đoạn: đủ năm điều kiện, rồi ba chữ ký','1,5 phút',
 ['Ngoài chữ ký của từng gate còn có chữ ký <b>đóng cả giai đoạn</b>. Một giai đoạn có ba gate. Để đóng được, cả năm điều kiện phải đúng: (1) ba gate đã qua; (2) mọi Key Gate Check xong, hoặc N/A kèm lý do (một số check không bao giờ được N/A); (3) tám góc nhìn (8 Angles) đã xét, hoặc N/A kèm lý do; (4) Next Action đã đóng, trừ khi gate đó qua bằng Proceed with Conditions (việc Critical thì không bao giờ được để mở); (5) pre-work của phase, tức là những gì đã nhập trước khi phase mở, đã được người phụ trách xem và chấp nhận (từ Phase 2).',
  'Khi năm điều kiện đúng thì khối chữ ký mới mở. Ba chữ ký là Prepared, Reviewed, Approved: Lead chỉ định từng người, chỉ đúng người đó ký được bằng tài khoản và mã xác thực của chính mình; người chuẩn bị phải khác người duyệt và người phê duyệt. Còn chữ ký thì dữ liệu cấp phase bị khóa; người ký rút được chữ ký kèm lý do.',
  'Chữ ký phase không thay chữ ký gate: gate quyết định từng gate, phase là bước duyệt thêm khi đóng cả giai đoạn. Phase đóng xong thì gate đầu của phase kế tiếp mới mở.'],
 ex=['Phase 2 gồm Gate 4, 5, 6. Gate 6 vừa qua nhưng một Key Gate Check của phase còn để trống: khối chữ ký phase vẫn khóa, và Gate 7 chưa mở.']))
body.append(slide('critical','Gate quan trọng cần thêm một người đại diện chức năng độc lập','1 phút',
 ['Với 7 gate quan trọng (3, 4, 7, 8, 9, 10, 11), ngoài ba chữ ký của <b>ba người khác nhau</b> còn cần một người đại diện chức năng độc lập.',
  'Project Lead chỉ định người này <b>trước khi</b> ai được ký. Người Reviewed hoặc Approved phải chính là người đại diện chức năng đó.',
  'Ở gate thường, chỉ cần người chuẩn bị khác hai người còn lại.'],
 ex=['Gate 7 (an toàn mẹ và bé): người đại diện là Safety hoặc Scientific Review. Gate 9 (ổn định, sẵn sàng phát hành): người đại diện là Quality. Gate 3 (claim): Technical hoặc Regulatory.',
     'Ai chỉ định ai: Owner của gate chỉ định Prepared và Reviewed; Approved và người đại diện chức năng do Lead (hoặc quản trị viên) chỉ định.']))
body.append(slide('req-lock','Đã duyệt thì không sửa lặng lẽ','1 phút',
 ['<b>Khóa</b>: gate qua thì dữ liệu gắn với gate đó chỉ còn đọc. Nội dung đã ký mà đổi thì chữ ký báo cũ.',
  '<b>Backtrack</b>: muốn sửa phải mở lại gate kèm lý do. Bản ghi cũ và chữ ký cũ được giữ, không xóa.',
  '<b>Nhật ký</b>: mọi thay đổi ghi người làm và thời điểm; thay đổi trên gate ghi cả giá trị trước và sau.',
  'Kết quả: trả lời được “ai duyệt, dựa trên gì, khi nào” mà không cần hỏi lại ai.'],
 ex=['Backtrack từ Gate 8 về Gate 3 mở lại các gate từ 3 đến 8, và chữ ký của mọi giai đoạn bị chạm tới (giai đoạn 1, 2, 3) bị xóa khỏi trạng thái hiện hành, nhưng vẫn lưu trong lịch sử Backtrack. Không phải sửa thầm một ô.',
     'Thêm một thị trường sau khi Gate 1 đã qua: được phép, nhưng mở một bản đánh giá bắt buộc do Regulatory ghi, và thị trường đó chưa duyệt launch được cho tới khi đánh giá xong. Bỏ thị trường đã có thì không được, phải đánh dấu Withdrawn.']))

body.append(slide('req-change','Đổi công thức lớn: bằng chứng cũ không tự qua gate','1,5 phút',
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
