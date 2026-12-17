"""Writes the sample files the demo recorder uses into demo-out/samples (needs Pillow and python-docx)."""
import math, wave, struct, zipfile, shutil, os
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import docx
os.makedirs('demo-out/samples', exist_ok=True); os.chdir('demo-out/samples')
F = 'C:/Windows/Fonts/'
def font(n, s):
    try: return ImageFont.truetype(F+n, s)
    except: return ImageFont.load_default()
# 1. "photo": a mug-like subject on a gradient background
W,H=900,700
img=Image.new('RGB',(W,H))
d=ImageDraw.Draw(img)
for y in range(H):
    d.line([(0,y),(W,y)],fill=(170+y//12,200-y//10,215-y//14))
for i in range(0,W,60): d.line([(i,500),(i+200,H)],fill=(140,150,160),width=3)
d.ellipse([260,560,660,640],fill=(90,90,100))
d.rounded_rectangle([300,200,600,600],radius=40,fill=(214,64,44))
d.ellipse([560,300,720,480],outline=(214,64,44),width=34)
d.rectangle([300,200,600,240],fill=(240,240,235))
d.text((360,380),"TOOLKIT",font=font('arialbd.ttf',48),fill=(255,240,220))
img=img.filter(ImageFilter.GaussianBlur(0.8))
img.save('mug-photo.jpg',quality=92)
img.save('mug-photo.png')
# 2. logo svg
open('logo.svg','w').write('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><rect width="200" height="200" fill="#f4efe6"/><circle cx="100" cy="100" r="70" fill="#e4572e"/><path d="M60 120 L100 50 L140 120 Z" fill="#1d1d1b"/><text x="100" y="185" font-family="Georgia" font-size="22" text-anchor="middle" fill="#1d1d1b">Toolkit</text></svg>')
# 3. markdown
md='''# Field Notes

A short sample document for the **Toolkit** converters.

## Why in-browser

- Files never leave the device
- No server costs
- Works offline once engines are cached

## Steps

1. Drop a file
2. Pick a format
3. Download the result

| Tool | Engine |
| --- | --- |
| OCR | Tesseract |
| Video | ffmpeg.wasm |

> Everything runs on your own processor.
'''
open('field-notes.md','w').write(md)
# 4. docx
doc=docx.Document()
doc.add_heading('Quarterly Report',0)
doc.add_paragraph('This Word file was made to test the document converter. It has headings, a list and a table.')
doc.add_heading('Highlights',1)
for t in ['Revenue up 12%','Two new tools shipped','Zero files uploaded']: doc.add_paragraph(t,style='List Bullet')
tb=doc.add_table(rows=3,cols=2); 
for r,(a,b) in enumerate([('Tool','Uses'),('Cutout','4,210'),('OCR','1,880')]): tb.cell(r,0).text=a; tb.cell(r,1).text=b
doc.add_picture('mug-photo.png',width=docx.shared.Inches(2.5))
doc.save('quarterly-report.docx')
# 5. text PDF via PIL? need real text layer -> build with simple handwritten PDF
def textpdf(path, lines):
    objs=[]
    content='BT /F1 26 Tf 72 740 Td (%s) Tj ET\n'%lines[0]
    y=700
    for l in lines[1:]:
        content+='BT /F1 12 Tf 72 %d Td (%s) Tj ET\n'%(y,l); y-=18
    objs.append('<< /Type /Catalog /Pages 2 0 R >>')
    objs.append('<< /Type /Pages /Kids [3 0 R] /Count 1 >>')
    objs.append('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>')
    objs.append('<< /Length %d >>\nstream\n%sendstream'%(len(content),content))
    objs.append('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>')
    out='%PDF-1.4\n'; offs=[]
    for i,o in enumerate(objs):
        offs.append(len(out)); out+='%d 0 obj\n%s\nendobj\n'%(i+1,o)
    x=len(out); out+='xref\n0 %d\n0000000000 65535 f \n'%(len(objs)+1)
    for o in offs: out+='%010d 00000 n \n'%o
    out+='trailer\n<< /Size %d /Root 1 0 R >>\nstartxref\n%d\n%%%%EOF\n'%(len(objs)+1,x)
    open(path,'w').write(out)
textpdf('memo.pdf',['Project Memo','The toolkit converts documents entirely in the browser.','pdf.js reads the text layer and rebuilds headings and paragraphs.','- Markdown output keeps structure','- HTML and plain text are also available','Nothing is uploaded to a server at any point.'])
# 6. scanned page image + scanned PDF (image only, saved by PIL)
sc=Image.new('RGB',(1240,1754),(250,248,242)); d=ImageDraw.Draw(sc)
d.text((120,140),'Scanned Receipt',font=font('georgia.ttf',72),fill=(20,20,20))
for i,l in enumerate(['Coffee beans 1kg ........ 24.50','Paper filters x100 ........ 6.90','Ceramic mug ........ 18.00','Total ........ 49.40','Thank you for shopping local.']):
    d.text((120,320+i*90),l,font=font('arial.ttf',44),fill=(30,30,30))
sc=sc.rotate(0.6,fillcolor=(250,248,242)).filter(ImageFilter.GaussianBlur(0.6))
sc.save('scanned-receipt.png'); sc.save('scanned-receipt.pdf',resolution=150)
# 7. big photo-heavy PDF for compression: several pages of photo
pages=[img.resize((1700,1322)).convert('RGB') for _ in range(3)]
pages[0].save('brochure.pdf',save_all=True,append_images=pages[1:],resolution=200,quality=98)
# 8. wav audio: a short chord melody
fr=44100; w=wave.open('chime.wav','w'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(fr)
notes=[523.25,659.25,783.99,1046.5]; buf=b''
for k,f in enumerate(notes*2):
    for i in range(int(fr*0.35)):
        t=i/fr; a=math.exp(-4*t)*0.5
        buf+=struct.pack('<h',int(32767*a*math.sin(2*math.pi*f*t)))
w.writeframes(buf); w.close()
# 9. animated gif "video"
frames=[]
for k in range(30):
    fimg=Image.new('RGB',(320,240),(244,239,230)); dd=ImageDraw.Draw(fimg)
    x=20+k*9; dd.ellipse([x,90,x+60,150],fill=(228,87,46)); dd.text((10,10),'frame %d'%k,fill=(0,0,0))
    frames.append(fimg)
frames[0].save('bouncing-ball.gif',save_all=True,append_images=frames[1:],duration=60,loop=0)
# 10. font: Geist (OFL) from the site's own dependencies
shutil.copy('../../node_modules/@fontsource-variable/geist/files/geist-latin-wght-normal.woff2','geist.woff2')
