"""Build the public annual guide and projection cards from current lesson data.

Builds the combined guide, each full-year playbook, and the projection cards.
It never reads a private schedule or school records.
Run with Python containing reportlab and pypdf. Optional --out selects a folder.
"""
from pathlib import Path
import argparse, html, json, re, subprocess
from functools import lru_cache
from io import BytesIO
from PIL import Image as PILImage
from reportlab.pdfgen import canvas
from reportlab.lib import colors
from reportlab.lib.pagesizes import letter, landscape
from reportlab.lib.utils import ImageReader
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle, PageBreak, KeepTogether, Image, ActionFlowable
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from pypdf import PdfReader, PdfWriter

parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('--out',type=Path)
args=parser.parse_args()
HQ=Path(__file__).resolve().parents[1]
WORK=(args.out or HQ/'assets'/'guides').resolve()
WORK.mkdir(parents=True,exist_ok=True)
EDITION='December 3, 2026'
NAVY=colors.HexColor('#123348'); BLUE=colors.HexColor('#1768a2'); LIGHT=colors.HexColor('#eef5f8'); GREEN=colors.HexColor('#26704d')
styles=getSampleStyleSheet()
styles.add(ParagraphStyle(name='BodyC',fontName='Helvetica',fontSize=10,leading=14,spaceAfter=7,textColor=NAVY))
styles.add(ParagraphStyle(name='SmallC',fontName='Helvetica',fontSize=8.5,leading=11,spaceAfter=4,textColor=NAVY))
styles.add(ParagraphStyle(name='HeadC',fontName='Helvetica-Bold',fontSize=19,leading=23,spaceAfter=12,textColor=NAVY))
styles.add(ParagraphStyle(name='SubC',fontName='Helvetica-Bold',fontSize=12,leading=16,spaceBefore=10,spaceAfter=6,textColor=BLUE,keepWithNext=True))
styles.add(ParagraphStyle(name='TableC',fontName='Helvetica',fontSize=8.3,leading=10.5,textColor=NAVY))
def clean(v):
    return str(v).replace('Mr. Macek','your teacher').replace('\u2014',' - ').replace('\u2013','-').replace('\u2011','-').replace('\u2019',"'").replace('\u2018',"'").replace('\u201c','"').replace('\u201d','"')
def p(t,style='BodyC'):return Paragraph(html.escape(clean(t)).replace('\n','<br/>'),styles[style])
def hp(t):return p(t,'HeadC')
def sub(t):return p(t,'SubC')
def table(rows,widths):
    t=Table([[p(c,'TableC') for c in row] for row in rows],colWidths=widths,repeatRows=1,hAlign='LEFT')
    t.setStyle(TableStyle([('BACKGROUND',(0,0),(-1,0),LIGHT),('VALIGN',(0,0),(-1,-1),'TOP'),('LINEBELOW',(0,0),(-1,0),1,BLUE),('LINEBELOW',(0,1),(-1,-1),.3,colors.HexColor('#ccdce5')),('LEFTPADDING',(0,0),(-1,-1),7),('RIGHTPADDING',(0,0),(-1,-1),7),('TOPPADDING',(0,0),(-1,-1),7),('BOTTOMPADDING',(0,0),(-1,-1),7)]))
    return t
def footer(c,d):
    c.saveState();c.setFont('Helvetica',8);c.setFillColor(NAVY)
    c.setFillColor(colors.HexColor('#78B3E0'));c.rect(40,d.pagesize[1]-28,d.pagesize[0]-80,6,stroke=0,fill=1)
    c.setFillColor(LIGHT);c.rect(d.pagesize[0]-135,d.pagesize[1]-28,95,6,stroke=0,fill=1);c.setFillColor(NAVY)
    c.drawString(40,24,'CIRC | Grades 5-6 | '+EDITION)
    c.drawRightString(d.pagesize[0]-40,24,str(d.page));c.restoreState()
def pdf(path,story):
    path.parent.mkdir(parents=True,exist_ok=True)
    IllustratedGuide(str(path),pagesize=letter,rightMargin=40,leftMargin=40,topMargin=40,bottomMargin=81,title=path.stem,author='CIRC').build(story,onFirstPage=footer,onLaterPages=footer)
def section(story,title,lines):
    story.append(sub(title))
    if isinstance(lines,str):lines=[lines]
    for s in lines:
        if s:story.append(p(s))

js="""import {PLAYBOOKS,listMeetings,pathLabel} from './src/model/playbooks.js';
import {classroomLessons,classroomSelection,classroomTeachingVisual,CLASS_SCREEN_VISUAL} from './src/model/classroom-lessons.js';
import {stepVisualsFor,finishedVisualFor} from './src/model/step-visuals.js';
import {openingStepVisuals} from './src/model/opening-step-visuals.js';
import {paperStepVisuals} from './src/model/paper-step-visuals.js';
const lessons = new Map();
function recordLesson(lesson) {
  if (lessons.has(lesson.ref)) return;
  const pictures = stepVisualsFor(lesson);
  if (pictures.length!==lesson.steps.length) throw new Error('Missing step picture: '+lesson.ref);
  lessons.set(lesson.ref,{...lesson,visual:classroomTeachingVisual(lesson.ref),pictures,
      paperPictures:paperStepVisuals[lesson.ref],finished:finishedVisualFor(lesson)});
}
const books = PLAYBOOKS.map(book => {
  const meetings = listMeetings(book.id).map(meeting => {
    const choices = Object.keys(meeting.paths).map(path => {
      const params = new URLSearchParams({playbook:book.id, meeting:meeting.number, grade:path==='g6'?6:5});
      if (path==='on-track') params.set('option', path);
      const {lesson} = classroomSelection(params);
      recordLesson(lesson);
      return {path, label:pathLabel(path), ref:lesson.ref, title:lesson.title};
    });
    return {...meeting, choices};
  });
  return {...book, meetings};
});
// Older grade links still serve six additional lessons. Include them at the
// end of the combined guide and cards without renumbering either year's visit.
for (const grade of [5, 6]) for (const lesson of classroomLessons(grade)) recordLesson(lesson);
console.log(JSON.stringify({books, lessons:[...lessons.values()],classScreen:CLASS_SCREEN_VISUAL, openingStepVisuals}));"""
data=json.loads(subprocess.check_output(['node','--input-type=module','-e',js],cwd=HQ,text=True,encoding='utf-8'))
assert data['lessons'] and all(l['minutes']==35 and sum(s['minutes'] for s in l['steps'])==35 for l in data['lessons'])
def teaching_figure(visual):
    illustration = Image(str(HQ/'assets'/'teaching'/visual['file']))
    illustration._restrictSize(420,215)
    illustration.hAlign = 'LEFT'
    return KeepTogether([sub(visual['title']), illustration, Spacer(1,5),p(visual['caption'],'SmallC')])

@lru_cache(maxsize=None)
def printable_image(src):
    # Embedded JPEGs keep the illustrated year small enough to open on a phone.
    with PILImage.open(HQ / src) as original:
        sample = original.convert('RGB')
        sample.thumbnail((1152, 680), PILImage.Resampling.LANCZOS)
        encoded = BytesIO()
        sample.save(encoded, 'JPEG', quality=83, optimize=True, subsampling=0)
        return encoded.getvalue()

def lesson_image(visual, width, height):
    diagram = Image(BytesIO(printable_image(visual['src'])))
    diagram._restrictSize(width, height)
    diagram.hAlign = 'LEFT'
    return diagram

def illustrated_step(label, directions, visual, teacher_cues=()):
    words = [p(label, 'SubC')]
    words.extend(p(line, 'SmallC') for line in directions)
    if teacher_cues:
        words.append(p('Teacher cue', 'SubC'))
        words.extend(p(line, 'SmallC') for line in teacher_cues)
    figure = [lesson_image(visual, 306, 184), Spacer(1, 4), p(visual['caption'], 'SmallC')]
    panel = Table([[words, figure]], colWidths=[204, 318], hAlign='LEFT')
    panel.setStyle(TableStyle([('VALIGN',(0,0),(-1,-1),'TOP'),
        ('LEFTPADDING',(0,0),(0,0),0),('RIGHTPADDING',(0,0),(0,0),10),
        ('LEFTPADDING',(1,0),(1,0),6),('RIGHTPADDING',(1,0),(1,0),6),
        ('TOPPADDING',(0,0),(-1,-1),5),('BOTTOMPADDING',(0,0),(-1,-1),8),
        ('LINEBELOW',(0,0),(-1,-1),0.6,colors.HexColor('#C4D9E9'))]))
    return panel

class CurrentExample(ActionFlowable):
    def __init__(self, visual, label):
        super().__init__()
        self.visual, self.label = visual, label

    def apply(self, doc):
        doc.example, doc.example_label = self.visual, self.label

class IllustratedGuide(SimpleDocTemplate):
    def afterPage(self):
        # Retain a visual reference with the safety, prep and evidence pages,
        # including when those notes continue on a second page.
        c = self.canv
        c.saveState()
        c.setStrokeColor(colors.HexColor('#BCD2E2'))
        c.line(40, 72, self.pagesize[0]-40, 72)
        image = ImageReader(BytesIO(printable_image(self.example['src'])))
        c.drawImage(image, 40, 34, 87, 33, preserveAspectRatio=True, anchor='w')
        c.setFillColor(NAVY)
        c.setFont('Helvetica-Bold', 9)
        c.drawString(136, 49, clean(self.example_label))
        c.restoreState()
def route_pages(b, lesson_number):
    entry = {'src': 'assets/teaching/' + data['classScreen']['file']}
    story = [CurrentExample(entry, 'Class screen controls'),hp(b['name']+' | '+b['year']), p(b['summary']), p(b['capacity'])]
    if b.get('openingRotations'):
        story += [sub('Before A1: the two opening rotations'), p('The recorded opening sequence was introductions and the two agreements, then rules review and classroom entry. The timed activities below are reusable teaching plans. The first numbered lesson remains A1.')]
        for index, rotation in enumerate(b['openingRotations'], 1):
            story += [sub(f"Opening {index} | {rotation['title']}"),p(rotation['goal']),p('Set out: '+rotation['materials'])]
            pictures = data['openingStepVisuals'][index - 1]
            assert len(pictures) == len(rotation['blocks'])
            for (minutes, direction), visual in zip(rotation['blocks'], pictures):
                story.append(illustrated_step(f'{minutes} min', [direction], visual))
            story.append(p('Finish check: '+rotation['evidence'],'SmallC'))
        story += [PageBreak(), hp('Playbook A | Numbered route'), p(b['stationHold'])]
    story.append(p('Choose the visit your homeroom has reached. Use the PDF bookmarks to go directly to the lesson listed in the table. Each plan includes materials, 35 minutes of directions, a finish check and an alternative.'))
    rows=[['Visit','Unit / season','Lesson number and path']]
    for m in b['meetings']:
        rows.append([m['number'],m['unit']+' / '+m['season'],'\n'.join(f"L{lesson_number[c['ref']]:02d} {c['label']}: {c['title']}" for c in m['choices'])])
    story += [table(rows,[35,147,350]),teaching_figure(data['classScreen']),PageBreak()]
    return story

def lesson_pages(i, l):
    story = [CurrentExample(l['finished'], 'Finished example for L'+f'{i:02d}'), hp(f'L{i:02d} | '+l['title']),
             p('GOAL: '+l['goal']),p('35 minutes','SmallC'),
             illustrated_step('What yours could look like', [l['turnIn']], l['finished'])]
    section(story,'1. Prepare the room',l['prep'])
    section(story,'Materials','; '.join(l['materials']))
    section(story,'Safety',l['safety'])
    if l.get('prepRequired'):section(story,'Prepare and test this first',l['prepRequired'])
    if l.get('bladeGuide'):
        blade = l['bladeGuide']
        story.append(illustrated_step(blade['title'], blade['directions'], blade['picture']))
    section(story,'2. Introduce the challenge',l['intro'])
    if l.get('visual'):story.append(teaching_figure(l['visual']))
    elapsed=0
    story.append(sub('3. Teach the 35-minute lesson'))
    for step, visual in zip(l['steps'], l['pictures']):
        label=f"{elapsed:02d}-{elapsed+step['minutes']:02d} min | {step['label']}"
        story.append(illustrated_step(label, step['directions'], visual, step.get('teacherDirections', ())))
        elapsed+=step['minutes']
    section(story,'4. Check the work and reset',l['turnIn'])
    section(story,'Success check',l['success'])
    if l.get('adapt'):
        section(story,'Support and stretch',[k.replace('grade5','Grade 5').replace('grade6','Grade 6').capitalize()+': '+v for k,v in l['adapt'].items()])
    section(story,'Another way to do it',l['fallback'])
    section(story,'Optional next challenge',l['extension'])
    if l.get('cleanup'):section(story,'Cleanup',l['cleanup'])
    section(story,'Teacher notes',l['teacherNotes'])
    if l.get('paperPath'):
        pp=l['paperPath']
        story.append(sub('Complete paper path'))
        assert len(pp['directions']) == len(l['paperPictures'])
        for index, (direction, picture) in enumerate(zip(pp['directions'], l['paperPictures']), 1):
            story.append(illustrated_step(f'Paper step {index}', [direction], picture))
        section(story,'Paper evidence',pp['evidence'])
        section(story,'Practice data',pp['data']['label'])
        story.append(table([pp['data']['columns']]+pp['data']['rows'],[100,150,94,94,94]))
    return story

def write_guide(guide, books, lessons):
    global BLUE, LIGHT
    BLUE = colors.HexColor('#102B50')
    LIGHT = colors.HexColor('#A6EAFF' if len(books)==1 and books[0]['id']=='b' else '#F5CF46')
    styles['HeadC'].textColor = BLUE
    styles['SubC'].textColor = BLUE
    lesson_number = {lesson['ref']:i+1 for i,lesson in enumerate(lessons)}
    story = []
    for book in books:
        story.extend(route_pages(book, lesson_number))
    for i,lesson in enumerate(lessons,1):
        story.extend(lesson_pages(i, lesson))
        if i < len(lessons): story.append(PageBreak())
    pdf(guide,story)
    reader = PdfReader(guide)
    writer = PdfWriter()
    writer.append(reader,import_outline=False)
    for index,page in enumerate(reader.pages):
        for line in page.extract_text().splitlines():
            if re.match(r'^L\d{2} \| ',line) or line.startswith('Playbook A | ') or line.startswith('Playbook B | '):
                writer.add_outline_item(line,index)
    with guide.open('wb') as f:
        writer.write(f)

guide=WORK/'CIRC-Teacher-Guide.pdf'
write_guide(guide, data['books'], data['lessons'])
annual_guides=[]
by_ref = {lesson['ref']:lesson for lesson in data['lessons']}
for book in data['books']:
    refs = dict.fromkeys(c['ref'] for m in book['meetings'] for c in m['choices'])
    book_path = WORK / f"CIRC-Playbook-{book['id'].upper()}.pdf"
    write_guide(book_path, [book], [by_ref[ref] for ref in refs])
    annual_guides.append(book_path)

# Projector cards: large text, one step per page. Bookmark the lesson in the PDF.
BLUE, LIGHT = colors.HexColor('#1768a2'), colors.HexColor('#eef5f8')
cards=WORK/'CIRC-Classroom-Cards.pdf'
c=canvas.Canvas(str(cards),pagesize=landscape(letter),invariant=1);W,H=landscape(letter)
def card(title, lines, visual, kicker='', tail=''):
    c.setFillColor(LIGHT);c.rect(0,0,W,H,fill=1,stroke=0)
    c.setFillColor(BLUE);c.rect(0,H-58,W,58,fill=1,stroke=0)
    c.setFillColor(colors.white);c.setFont('Helvetica-Bold',14);c.drawString(35,H-35,clean(kicker)[:108])
    titlep=Paragraph(html.escape(clean(title)),ParagraphStyle('CT',fontName='Helvetica-Bold',fontSize=27,leading=32,textColor=NAVY));_,th=titlep.wrap(W-70,H);titlep.drawOn(c,35,H-78-th)
    text_top=H-90-th
    paragraphs = []
    for size in (22, 20, 18, 16):
        style=ParagraphStyle('CardDirections',fontName='Helvetica',fontSize=size,leading=size*1.2,textColor=NAVY)
        paragraphs = [Paragraph(html.escape(clean(line)), style) for line in lines]
        heights = [paragraph.wrap(W-86, H)[1] for paragraph in paragraphs]
        if text_top-sum(h+7 for h in heights)>=228:
            break
    y=text_top
    for paragraph, height in zip(paragraphs, heights):
        paragraph.drawOn(c,43,y-height)
        y -= height+7
    picture = ImageReader(BytesIO(printable_image(visual['src'])))
    image_height=y-46
    assert image_height>=135,(title,lines,image_height)
    c.drawImage(picture,35,43,W-70,image_height,preserveAspectRatio=True,anchor='c')
    c.setFont('Helvetica',11);c.setFillColor(NAVY);c.drawString(35,25,clean(tail)[:115]);c.drawRightString(W-35,25,str(c.getPageNumber()));c.showPage()
card('One step at a time',['Open the lesson from the PDF bookmarks.','Move to the next pictured step when your table is ready.','Grade 5 tests wind turbines while Grade 6 works on CIRC Tank. Both grades will build and test a Makey Makey retrieval game.'],{'src':'assets/teaching/'+data['classScreen']['file']},'CIRC | Current Playbooks A and B',EDITION+' | Same lesson directions as CIRC HQ')
for i,l in enumerate(data['lessons'],1):
    key=f'lesson-{i}';c.bookmarkPage(key);c.addOutlineEntry(f'L{i:02d} '+clean(l['title']),key,level=0)
    card(l['title'],[l['goal'], l['turnIn']],l['finished'],f'L{i:02d} | Goal | 35 minutes','Teacher guide lesson '+f'L{i:02d}')
    for j,s in enumerate(l['steps'],1):
        # Preserve every direction; split crowded steps into readable continuation cards.
        chunks=[];group=[];chars=0
        for line in s['directions']:
            if group and (len(group)>=3 or chars+len(line)>390):chunks.append(group);group=[];chars=0
            group.append(line);chars+=len(line)
        if group:chunks.append(group)
        for k,chunk in enumerate(chunks):
            card(s['label']+(' (continued)' if k else ''),chunk,l['pictures'][j-1],f"L{i:02d} | Step {j} of {len(l['steps'])} | {s['minutes']} minutes",l['title'])
    card('Show your learning',[l['turnIn']],l['finished'],f'L{i:02d} | Finish check',l['title'])
    if l.get('paperPath'):
        paper = l['paperPath']
        paper_title = paper.get('title') or 'No-fan paper path'
        paper_key = key+'-paper'
        c.bookmarkPage(paper_key);c.addOutlineEntry(clean(paper_title),paper_key,level=1)
        for j,(direction,picture) in enumerate(zip(paper['directions'],l['paperPictures']),1):
            card(paper_title,[direction],picture,f'L{i:02d} | Paper step {j} of {len(paper["directions"])}',l['title'])
for book in data['books']:
    for i,rotation in enumerate(book.get('openingRotations',[]),1):
        key=f'opening-{i}';c.bookmarkPage(key);c.addOutlineEntry(f'Opening {i} | '+clean(rotation['title']),key,level=0)
        for j,((minutes,direction),picture) in enumerate(zip(rotation['blocks'],data['openingStepVisuals'][i-1]),1):
            card(rotation['title'],[direction],picture,f'Opening {i} | Step {j} of {len(rotation["blocks"])} | {minutes} minutes',rotation['goal'])
c.save()


print(json.dumps({'lessons':len(data['lessons']),'guide_pages':len(PdfReader(guide).pages),'card_pages':len(PdfReader(cards).pages),'outputs':[str(path) for path in [guide,*annual_guides,cards]]},indent=2))
