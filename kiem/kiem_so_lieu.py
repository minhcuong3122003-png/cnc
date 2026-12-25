# Đối chiếu trang với NGUON_SO_LIEU.md: chữ có trên trang, câu có trong nguồn, số nào trên trang cũng có dòng nguồn.
import html, io, os, re
G = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); D = os.path.dirname(G)
doc = lambda p: io.open(p, encoding='utf-8').read()
gon = lambda s: re.sub(r'\s+', ' ', s.replace('\xa0', ' ')).strip()
trang, js = doc(G + '/index.html'), doc(G + '/trang.js')
than = re.sub(r'<(b|span|strong)\b[^>]*>|</(b|span|strong)>', ' ', trang.split('<main>')[1].split('<script')[0])
chu = gon(html.unescape(re.sub(r'<[^>]+>', ' ', re.sub(r'</?a\b[^>]*>', '', than))))
nhom = re.findall(r"\['([A-I])', '([^']+)', (\d+|null), '([^']*)'\]", js); tien = lambda x: re.sub(r'\B(?=(\d{3})+$)', '.', x) + ' đ'
chu += ' ' + ' '.join(f"{t} {'Chưa có giá' if g == 'null' else tien(g)} {m}" for _, t, g, m in nhom)
chu += ' ' + ' '.join(re.findall(r"'([^']*)'", js.split('const GIA = [')[0].split('const CUM = [')[1])) + ' ' + ' '.join(re.findall(r"^    '[a-z-]+': \['([^']+)'", js, re.M))
chu = gon(re.sub(r' ([.,:;])', r'\1', chu)); loi = 0
bang = [[gon(c.replace('\0', '|')) for c in l.replace('\\|', '\0').strip('|').split('|')] for l in doc(G + '/NGUON_SO_LIEU.md').split('## 2.')[0].splitlines() if l.startswith('| ') and 'File nguồn' not in l]
for t, f, c in bang:
    s = gon(doc(os.path.join(D, f)))
    if t not in chu: loi += 1; print('KHÔNG CÓ TRÊN TRANG:', t)
    if c not in s: loi += 1; print('KHÔNG CÓ TRONG NGUỒN:', f, '|', c)
SO = r'\d+(?:[.,]\d+)*'; con = chu
for t in sorted((b[0] for b in bang), key=len, reverse=True): con = con.replace(t, ' ')
sot = sorted({m.group() for m in re.finditer(r'(?<![\w/])' + SO + r'(?![\w/])', con)})
co = {x for b in bang for x in re.findall(SO, b[0])}; sot = [x for x in sot if x not in co]
g = [int(x[2]) for x in nhom if x[2] != 'null']; dien = next(int(x[2]) for x in nhom if x[0] == 'I')
print(f'{len(bang)} dòng nguồn, {loi} lỗi. Tổng nhóm {sum(g)}, cơ khí {sum(g) - dien}, điện {dien}.'); assert (sum(g), sum(g) - dien) == (9782063, 8075131)
print('Số trên trang chưa có dòng nguồn:', sot)
print('Gạch ngang dài trên trang:', chu.count('—') + chu.count('–'), '| đường dẫn máy, email:', len(re.findall(r'[A-Z]:\\|@|Users', (trang + js).replace('wght@', ''))))
