#!/usr/bin/env python3
"""Rebuild the 50 downloadable project PDFs from data.js and report-plans.js.
Run locally with Python (reportlab, pillow, pypdf) and Node.js. Hosting is static.
"""
from pathlib import Path
from io import BytesIO
import json, subprocess, html, re
from urllib.parse import quote
from PIL import Image as PILImage, ImageOps
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.lib import colors
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.enums import TA_LEFT
from reportlab.lib.pagesizes import A4
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, Image, PageBreak, KeepTogether
from pypdf import PdfReader

ROOT=Path(__file__).resolve().parents[1]
BASE='https://visionkarnatakafoundation.github.io/vkf-project-partnerships/'
FONT=Path('/usr/share/fonts/truetype/noto')
for name,file in [('Noto','NotoSans-Regular.ttf'),('NotoBold','NotoSans-Bold.ttf'),('NotoItalic','NotoSans-Italic.ttf')]:
    pdfmetrics.registerFont(TTFont(name,str(FONT/file)))
pdfmetrics.registerFontFamily('Noto',normal='Noto',bold='NotoBold',italic='NotoItalic',boldItalic='NotoBold')
GREEN=colors.HexColor('#164d3d');INK=colors.HexColor('#1b3029');MUTED=colors.HexColor('#52645a');LINE=colors.HexColor('#d7e2d9');MINT=colors.HexColor('#eaf1eb')
styles={
 'body':ParagraphStyle('body',fontName='Noto',fontSize=10.1,leading=15,textColor=INK,spaceAfter=9),
 'small':ParagraphStyle('small',fontName='Noto',fontSize=8.8,leading=12.8,textColor=MUTED,spaceAfter=6),
 'label':ParagraphStyle('label',fontName='NotoBold',fontSize=9,leading=13,textColor=GREEN,spaceAfter=5),
 'h1':ParagraphStyle('h1',fontName='NotoBold',fontSize=25,leading=30,textColor=GREEN,spaceAfter=13),
 'h2':ParagraphStyle('h2',fontName='NotoBold',fontSize=14,leading=19,textColor=GREEN,spaceBefore=12,spaceAfter=9),
 'h3':ParagraphStyle('h3',fontName='NotoBold',fontSize=10.4,leading=15,textColor=INK,spaceAfter=4),
 'white':ParagraphStyle('white',fontName='NotoBold',fontSize=9.2,leading=13,textColor=colors.white),
 'cell':ParagraphStyle('cell',fontName='Noto',fontSize=9.5,leading=13.5,textColor=INK),
 'boldcell':ParagraphStyle('boldcell',fontName='NotoBold',fontSize=9.5,leading=13.5,textColor=INK),
}
def clean(s):return str(s).replace('–','-').replace('—','-').replace('\u2011','-')
def para(text,kind='body',raw=False):return Paragraph(clean(text) if raw else html.escape(clean(text)),styles[kind])
def cash(n):
    s=str(int(n)); last=s[-3:];rest=s[:-3]; parts=[]
    while rest:parts.insert(0,rest[-2:]);rest=rest[:-2]
    return '₹'+(','.join(parts)+',' if parts else '')+last

def load():
    code="global.window={};require('./data.js');require('./report-plans.js');process.stdout.write(JSON.stringify(window.VKFReports));"
    return json.loads(subprocess.check_output(['node','-e',code],cwd=ROOT,text=True))

def table(rows,widths,header=False):
    t=Table(rows,colWidths=widths,hAlign='LEFT')
    rules=[('VALIGN',(0,0),(-1,-1),'TOP'),('LEFTPADDING',(0,0),(-1,-1),10),('RIGHTPADDING',(0,0),(-1,-1),10),('TOPPADDING',(0,0),(-1,-1),9),('BOTTOMPADDING',(0,0),(-1,-1),9),('LINEBELOW',(0,0),(-1,-1),.45,LINE)]
    if header:rules.extend([('BACKGROUND',(0,0),(-1,0),GREEN),('TEXTCOLOR',(0,0),(-1,0),colors.white)])
    t.setStyle(TableStyle(rules));return t

def section(title,text):return [para(title,'h2'),para(text)]

def build(r,c,out):
    width=A4[0]-88
    doc=SimpleDocTemplate(str(out),pagesize=A4,rightMargin=44,leftMargin=44,topMargin=72,bottomMargin=54,title=f"{r['code']} Project Report - {r['title']}",author='Vision Karnataka Foundation',subject='Proposed pilot for project partners')
    story=[para(f"PROJECT REPORT · {r['code']} · PROPOSED PILOT",'label'),para(r['title'],'h1'),para(r['overview'])]
    img=PILImage.open(ROOT/'assets/projects'/f"project-{r['id']:02d}.webp").convert('RGB')
    img=ImageOps.fit(img,(1440,228));stream=BytesIO();img.save(stream,format='JPEG',quality=85);stream.seek(0)
    story.extend([Image(stream,width=width,height=80),Spacer(1,3),para('Illustrative project image','small')])
    facts=[[para('PLANNED REACH','label'),para(r['unit'],'cell')],[para('BUDGET & PERIOD','label'),para(f"{cash(r['ask'])} · {r['months']} months · Karnataka",'boldcell')]]
    story.extend([table(facts,[112,width-112]),Spacer(1,10),para(c['introduction'],'small'),para('What this pilot funds','h2'),para(r['inputs']),para('Six-month delivery plan','h2')])
    rows=[]
    for phase in r['phases']:
        rows.append([para(phase['period'],'label'),para('<b>'+html.escape(phase['title'])+'</b><br/>'+html.escape(clean(phase['detail'])),'cell',True)])
    story.extend([table(rows,[82,width-82]),Spacer(1,8),para('The six-month period starts after funding, site readiness and delivery arrangements are confirmed. Local site to be agreed with VKF.','small'),PageBreak()])
    story.extend([para(f"{r['code']} · USE OF FUNDS",'label'),para('Budget and planned results','h1'),para(f"Full proposed pilot budget: {cash(r['ask'])}. The first four lines support project delivery (80%); coordination and VKF shared operations each receive 10%.")])
    rows=[[para('Use of funds','white'),para('Share','white'),para('Amount · INR','white')]]
    for line in r['budget']:
        rows.append([para(line['label'],'cell'),para(f"{line['share']}%",'cell'),para(cash(line['amount']),'boldcell')])
    rows.append([para('Total proposed pilot budget','boldcell'),para('100%','boldcell'),para(cash(r['ask']),'boldcell')])
    t=table(rows,[width-154,54,100],True);t.setStyle(TableStyle([('BACKGROUND',(0,-1),(-1,-1),MINT)]));story.extend([t,Spacer(1,12),para(c['budgetNote'],'small')])
    story.extend(section('Planned targets',r['targets']))
    story.append(para('Evidence for partner review','h2'))
    rows=[[para(a,'boldcell'),para(b,'cell')] for a,b in r['evidence']]
    story.extend([table(rows,[width*.43,width*.57]),Spacer(1,10),para('These are planned targets. Actual results and costs will be reported against the agreed baseline; sales, income and participant outcomes are not guaranteed.','small'),PageBreak()])
    story.extend([para(f"{r['code']} · DELIVERY & CONTINUITY",'label'),para('A practical delivery plan','h1'),para('Before the pilot starts','h2'),para(r['conditions'])])
    story.append(para('Proposed delivery roles','h2'))
    for title,detail in c['roles']:story.append(para('<b>'+html.escape(title)+':</b> '+html.escape(detail),'small',True))
    story.append(para('Key risks and planned responses','h2'))
    rows=[[para(a,'boldcell'),para(b,'cell')] for a,b in r['risks']]
    story.append(table(rows,[width*.40,width*.60]));story.extend(section('Continuity and the next cycle',r['renewal']));story.append(para(c['continuityNote'],'small'))
    story.append(para('Proposed reporting and review','h2'))
    for title,detail in c['reporting']:story.append(para('<b>'+html.escape(clean(title))+':</b> '+html.escape(clean(detail)),'small',True))
    story.extend([Spacer(1,6),para('Agree the final plan with VKF','h2'),para('Confirm the site, scope, final costs, reporting milestones and official receiving details before transfer.','small')])
    url=BASE+'#report/'+str(r['id'])
    wa='https://wa.me/919743003942?text='+quote(f"Hello VKF, I have reviewed the project report for {r['code']}: {r['title']}. Please help me confirm the final scope, budget and next steps.")
    story.append(para(f'<link href="{html.escape(url,quote=True)}" color="#164d3d"><u>Review this project online</u></link>  ·  <link href="{html.escape(wa,quote=True)}" color="#164d3d"><u>Connect on WhatsApp</u></link>','small',True))
    def page(canvas,doc):
        canvas.saveState();canvas.setFillColor(GREEN);canvas.rect(0,A4[1]-9,A4[0],9,fill=1,stroke=0)
        canvas.drawImage(str(ROOT/'assets/vkf-logo.png'),44,A4[1]-55,width=39,height=31,preserveAspectRatio=True,mask='auto')
        canvas.setFont('NotoBold',10);canvas.drawString(93,A4[1]-35,'VISION KARNATAKA FOUNDATION');canvas.setFont('Noto',8.5);canvas.setFillColor(MUTED);canvas.drawString(93,A4[1]-49,'PROJECT PARTNERSHIPS')
        canvas.setFont('Noto',8);canvas.drawRightString(A4[0]-44,A4[1]-35,'+91 9743003942');canvas.drawRightString(A4[0]-44,A4[1]-49,'contact@vkfoundations.org')
        canvas.setStrokeColor(LINE);canvas.line(44,42,A4[0]-44,42)
        canvas.setFont('Noto',8);canvas.setFillColor(MUTED);canvas.drawString(44,28,f"{r['code']} · Proposed pilot · {c['version']}");canvas.drawRightString(A4[0]-44,28,f"Page {doc.page}")
        canvas.restoreState()
    doc.build(story,onFirstPage=page,onLaterPages=page)
    reader=PdfReader(out)
    if len(reader.pages)!=3:raise ValueError(f"{r['code']}: expected 3 pages, got {len(reader.pages)}")
    text='\n'.join(page.extract_text() for page in reader.pages)
    for expected in [r['code'],r['title'],cash(r['ask']),'+91 9743003942']:
        if clean(expected) not in re.sub(r'\s+', ' ', text):raise ValueError(f"Missing {expected} in {out.name}")
    if '■' in text or '\ufffd' in text:raise ValueError('Invalid glyph')
    return out.stat().st_size

if __name__=='__main__':
    payload=load();out=ROOT/'reports';out.mkdir(exist_ok=True)
    count=0;size=0
    for r in payload['projects']:
        size+=build(r,payload['common'],out/f"{r['code']}-project-report.pdf");count+=1
    print(json.dumps({'reports':count,'pages_per_report':3,'total_bytes':size,'directory':str(out)}))
