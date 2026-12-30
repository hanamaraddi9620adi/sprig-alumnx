from pathlib import Path
from reportlab.pdfgen.canvas import Canvas
from reportlab.pdfbase import pdfmetrics as fonts
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.lib.colors import HexColor
from pypdf import PdfReader
import os, subprocess
os.chdir(Path(__file__).parent)
for n,f in [('r','segoeui'),('b','segoeuib'),('s','seguisb')]:
    fonts.registerFont(TTFont(n,'C:/Windows/Fonts/'+f+'.ttf'))
W,H=660,900
out=Path('../public/Sprig-Architecture.pdf')
c=Canvas(str(out),pagesize=(W,H))
c.setAuthor('Hanamaraddi Kanakannavar')
c.setTitle('Sprig | Revised architecture for the Alumnx FDE Talent Hunt')
ink='#122F2B'
muted='#425E59'
green='#00624E'
mint='#E6F6EE'
blue='#204F80'
sky='#EBF3FC'
pale='#F3F6F5'
border='#CBDDD5'
wire='#5D8279'
white='#FFFFFF'
def box(x,y,w,h,color=pale,r=10,edge=None):
    c.setFillColor(HexColor(color))
    if edge: c.setStrokeColor(HexColor(edge))
    c.setLineWidth(.85)
    c.roundRect(x,H-y-h,w,h,r,stroke=int(bool(edge)),fill=1)
def label(x,y,t,size=12,font='r',color=ink,align='left',width=None):
    l=fonts.stringWidth(t,font,size)
    if width and l>width: print('OVER',round(l-width,1),t)
    if align=='right': x-=l
    if align=='center': x-=l/2
    c.setFillColor(HexColor(color))
    c.setFont(font,size)
    c.drawString(x,H-y,t)
    return l
def para(x,y,t,width,size=12,lh=17,color=ink,font='r'):
    row=''
    for word in t.split():
        if fonts.stringWidth((row+' '+word).strip(),font,size)>width:
            label(x,y,row,size,font,color)
            row=''
            y+=lh
        row=(row+' '+word).strip()
    label(x,y,row,size,font,color)
    return y
def line(points,color=wire,lw=1.4,arrow=False):
    c.setStrokeColor(HexColor(color))
    c.setLineWidth(lw)
    for (a,b),(x,y) in zip(points,points[1:]): c.line(a,H-b,x,H-y)
    if arrow:
        p=c.beginPath()
        p.moveTo(x-4,H-y+6)
        p.lineTo(x+4,H-y+6)
        p.lineTo(x,H-y)
        p.close()
        c.setFillColor(HexColor(color))
        c.drawPath(p,fill=1,stroke=0)
def down(x,y,end): line([(x,y),(x,end)],arrow=True)
def header(page,title,sub):
    label(36,36,'SPRIG    /    ALUMNX FDE TALENT HUNT',10.5,'b',green)
    label(624,36,'IMPLEMENTATION     /     30 DEC 2026',10,'s',muted,'right')
    label(35,77,title,28,'b',ink,width=600)
    label(36,101,sub,12.5,'r',muted,width=590)
    line([(36,855),(624,855)],border,.85)
    label(36,877,'Hanamaraddi Kanakannavar',10,'s',muted)
    label(624,877,'Sprig    /    %02d    of    02'%page,10,'s',muted,'right')
def stage(x,y,h,title,lines,accent=green,fill=mint):
    box(x,y,282,h,fill)
    label(x+15,y+23,title,13.5,'b',accent,width=253)
    for i,t in enumerate(lines): label(x+15,y+44+16*i,t,11.6,'r',white if fill==green else ink,width=253)
def link(x,y,t,url):
    w=label(x,y,t,10.5,'s',green)
    line([(x,y+2),(x+w,y+2)],green,.55)
    c.linkURL(url,(x,H-y-3,x+w,H-y+11),relative=0,thickness=0)
header(1,'How Sprig answers a learner','Gemini handles guide questions when enabled. The live demo uses local answers pending API access.')
box(36,122,588,75,white,10,border)
label(52,145,'Browser   /   React',14,'b',ink)
label(52,166,'Ask a question or open a PDF or DOCX. The learner reviews the extracted skills, degree and',12)
label(52,182,'experience before sharing the profile. The original file and extracted document stay here.',12)
down(330,197,218)
box(36,218,588,62,ink)
label(52,242,'Node API   /   Vercel',14,'b',white)
label(52,263,'Validate the request, resolve follow-ups and choose a route using the question and context.',12,'r',white,width=555)
line([(330,280),(330,298),(177,298),(177,331)],arrow=True)
line([(330,298),(483,298),(483,331)],arrow=True)
label(36,319,'PROGRAM GUIDE',10,'b',green)
label(342,319,'ALUMNX JOBS',10,'b',blue)
stage(36,331,92,'Retrieve guide evidence',[
'Use topic rules, MiniLM cosine similarity',
'and keywords to select up to three relevant',
'passages from 42 records in memory.'])
stage(342,331,92,'Choose a read-only MCP tool',[
'Use search_jobs_by_keyword for a role or',
'skill. Use search_jobs_by_resume only with',
'a profile the learner has reviewed.'],blue,sky)
for x in [177,483]: down(x,423,444)
stage(36,444,93,'Gemini 3.1 Flash-Lite',[
'With a server key, send the prompt, topic,',
'question and evidence. Gemini composes',
'an answer from cited guide sentences.'],white,green)
stage(342,444,93,'Rank the results in Node',[
'Request up to 16 listings. Check links,',
'remove duplicates and rank by skills,',
'experience, location and source order.'],blue,sky)
for x in [177,483]: down(x,537,558)
stage(36,558,92,'Check the answer',[
'Check IDs and exact sentences against',
'the selected text. Map accepted IDs to',
'guide sections and link the source.'])
stage(342,558,92,'Show up to eight job cards',[
'Link to the original listings. Show matching',
'and missing skills for a profile. A city-only',
'follow-up filters the previous shortlist.'],blue,sky)
line([(177,650),(177,669),(483,669),(483,650)])
down(330,669,688)
box(36,688,588,61,white,10,border)
label(52,711,'Browser   /   Answer and feedback',14,'b')
label(52,732,'Show the reply, track usage by stage and save the thread and learner rating on the device.',12,width=556)
box(36,766,588,73,'#FFF5E3')
label(52,787,'Fallbacks and safeguards',12.5,'b','#784711')
label(52,807,'No evidence or invalid output gives “I couldn’t verify”. No key or a provider outage uses local evidence.',11.6,width=555)
label(52,824,'Empty searches suggest a broader term. Tool errors offer a retry. Job data stays out of Gemini.',11.6,width=555)
c.showPage()
header(2,'What Gemini sees and what it costs','A supported question can trigger one model call. Node checks the answer before displaying it.')
def section(y,num,t):
    label(36,y,num,11,'b',green)
    label(64,y,t,16,'b')
section(140,'01','Model and tool access')
print(para(36,163,'Node calls gemini-3.1-flash-lite with up to three passages. It accepts only complete sentences from the cited IDs, so a changed price or date fails validation. Only Node can call the two jobs tools. Gemini has no access to the profile, shortlist or MCP credentials.',588,12.2,17))
section(233,'02','System prompt used by the server')
box(36,248,588,190,mint)
prompt=subprocess.check_output(['node','--input-type=module','-e',"import {prompt} from './src/gemini.js'; process.stdout.write(prompt)"],cwd='..').decode('utf8')
y=255
for p in prompt.splitlines():
    y=para(51,y+6,p,558,10.85,14.1)
    print('prompt',y)
    y+=12
assert y<=446
section(473,'03','Where a chunk starts and ends')
print(para(36,496,'Each of the 42 curated records starts with the first sentence answering one question and ends after its last relevant condition or exception. The next question or curriculum week starts a new record. Each has an ID, section, category and keywords. There is no sliding overlap.',588,12.1,16.5))
print(para(36,558,'For example, §3.1 record 6 starts at “Standard costs ₹20,060 including GST.” It ends after the shared certificate benefit. Record 7 starts with eligibility. Keeping both prices and benefits together lets Sprig compare the plans without mixing in enrolment criteria.',588,12.1,16.5))
section(640,'04','Why there is no separate vector database')
print(para(36,663,'At build time, MiniLM embeds each category, keyword list and answer into a normalized 384-dimensional vector. Node loads the JSON index into memory. Scanning 42 vectors is inexpensive, and a guide edit only requires rebuilding the index. A hosted database would add a network call.',588,12.1,16.5))
section(742,'05','Estimated Gemini cost per guide answer')
label(36,766,'500 input tokens × $0.25/M  +  150 output tokens × $1.50/M  =  $0.00035',13,'b',green,width=588)
print(para(36,787,'Standard text rates per million tokens. Input includes instructions, question, topic and evidence. Output includes any thinking tokens. Job searches and skipped calls cost $0 in Gemini fees. Hosting is separate.',588,11.35,15.5,muted))
link(36,837,'Google model details','https://ai.google.dev/gemini-api/docs/models/gemini-3.1-flash-lite')
link(165,837,'Gemini API pricing','https://ai.google.dev/gemini-api/docs/pricing#gemini-3.1-flash-lite')
link(282,837,'Sprig guide records','https://github.com/hanamaraddi9620adi/sprig-alumnx/blob/main/src/knowledge.js')
c.showPage()
c.save()
reader=PdfReader(out)
assert len(reader.pages)==2
t=' '.join(p.extract_text() for p in reader.pages)
for s in ['3.1 Flash-Lite','search_jobs_by_keyword','search_jobs_by_resume','₹20,060','$0.00035','384','I couldn’t verify']:
    assert s in t,s
print(out,out.stat().st_size)
