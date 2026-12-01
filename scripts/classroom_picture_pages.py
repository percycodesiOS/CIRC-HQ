"""Print the same action studies used by CIRC, keeping editable/writable pages intact."""
import argparse
import io
import json
import subprocess
from functools import lru_cache
from pathlib import Path
import fitz
from PIL import Image
from reportlab.lib.colors import HexColor
from reportlab.lib.utils import ImageReader, simpleSplit
from reportlab.pdfgen import canvas

ROOT = Path(__file__).resolve().parents[1]
GUIDES = ROOT / "assets" / "guides"
INK, BLUE, WHITE = map(HexColor, ("#153650","#175fb5","#ffffff"))
PACKET_BASE = "2dbcb7610ec23fb97f130544337e6ab0e2e00c5f"

@lru_cache(maxsize=1)
def registry():
    source = """import {stepVisualsFor,finishedVisualFor} from './src/model/step-visuals.js';
const refs=['classroom:quick-draw','classroom:basket-build','classroom:tank-kickoff','year:circ-station-rotation','year:circuit-rescue-build','year:circuit-rescue-test','year:circuit-rescue-share','year:circ-neuro','year:circ-logo-jingle'];
console.log(JSON.stringify(Object.fromEntries(refs.map(ref => [ref,[...stepVisualsFor({ref}),finishedVisualFor({ref})]]))));"""
    return json.loads(subprocess.check_output(["node","--input-type=module","-e",source],cwd=ROOT,encoding="utf8"))

def visual(ref, number):
    return registry()[ref][number-1]

def field(stem, title, caption):
    return {"src":"assets/steps/field-guide/"+stem+".webp", "title":title, "caption":caption}

@lru_cache(maxsize=128)
def encoded(src):
    with Image.open(ROOT/src) as im:
        im = im.convert("RGB")
    buf=io.BytesIO()
    im.save(buf,"JPEG",quality=87,subsampling=0)
    return ImageReader(io.BytesIO(buf.getvalue())), im.width, im.height

def paint(c, item, x, top, width, available):
    image, iw, ih = encoded(item["src"])
    factor=min(width/iw, available/ih)
    size=(iw*factor,ih*factor)
    c.drawImage(image,x+(width-size[0])/2,top-size[1],*size)
    return top-size[1]

def crop_panel(item, columns=1, rows=1, column=0, row=0, scene_fraction=1):
    """A single action close-up sized for the space beside a printable prompt."""
    with Image.open(ROOT/item["src"]) as full:
        w,h=full.size
        left,top=column*w/columns,row*h/rows
        crop=full.crop((round(left),round(top),round(left+w/columns),round(top+h/rows*scene_fraction))).convert("RGB")
    buf=io.BytesIO()
    crop.save(buf,"JPEG",quality=89,subsampling=0)
    return buf.getvalue(),crop.size

def prompt_example(c,item,x,top,width,height,panels=2):
    data,(w,h)=crop_panel(item,panels,scene_fraction=.76)
    scale=min(width/w,height/h)
    c.drawImage(ImageReader(io.BytesIO(data)),x,top-h*scale,w*scale,h*scale)

def pages(c, title, entries):
    """Two worked pictures per page. Text underneath stays selectable on phones."""
    for i in range(0,len(entries),2):
        c.showPage()
        c.setFillColor(BLUE); c.rect(0,742,612,50,fill=1,stroke=0)
        c.setFillColor(WHITE);c.setFont("Helvetica-Bold",14);c.drawString(37,759,"CIRC HQ  |  Picture guide")
        c.setFillColor(INK);c.setFont("Helvetica-Bold",18);c.drawString(37,711,title)
        for j,item in enumerate(entries[i:i+2]):
            top=681-j*313
            c.setFillColor(INK)
            heading=item["title"]
            if heading.isupper():heading=heading.capitalize()
            lines=simpleSplit(heading,"Helvetica-Bold",13,535)
            c.setFont("Helvetica-Bold",13)
            for k,line in enumerate(lines):c.drawString(38,top-k*16,line)
            cap=" ".join(item["caption"].split())
            caplines=simpleSplit(cap,"Helvetica",10,530)
            available=min(228,270-len(caplines)*13-len(lines)*16)
            floor=paint(c,item,37,top-len(lines)*16-4,538,available)
            c.setFont("Helvetica",10)
            for n,line in enumerate(caplines):c.drawString(39,floor-15-n*13,line)
            assert floor-15-len(caplines)*13>44 if j==1 else floor-15-len(caplines)*13>354,(title,heading)
        c.setFillColor(BLUE);c.setFont("Helvetica",9);c.drawString(38,27,"Use the example to check your own work.")

def guide_for(c, ref, title, numbers=None):
    entries=registry()[ref] if numbers is None else [visual(ref,n) for n in numbers]
    pages(c,title,entries)

def original(name):
    """Recover the ordinary blank packet before adding its illustration pages."""
    filename=name+".pdf"
    try:
        return subprocess.check_output(["git","show",f"{PACKET_BASE}:assets/guides/{filename}"],cwd=ROOT,stderr=subprocess.DEVNULL)
    except (OSError,subprocess.CalledProcessError):
        raise RuntimeError("Provide --originals with the preserved unillustrated station/toolkit PDFs.")

def project_examples():
    return [
       field("school-shell","Paint, roof, doors and windows","Take the one job assigned to your group. Keep wet pieces on their tray. For a roof, door or window, measure the actual opening and check the loose piece before attaching it."),
       field("school-details","Four SV emblems, entrance cover and two flags","Choose the teacher-assigned detail. Count each piece, confirm its placement on the school, and use only the materials your teacher chose."),
       field("station-projects","Eddie's cave, a bird nest or E/C letters","Check the cave's opening and stable base. For the nest, move its tray and watch the walls. For letters, measure the size and have a partner read both from the intended location."),
    ]

def packet_sections():
    station="year:circ-station-rotation"
    return {
      "CIRC-Station-Week-Student-Packet":(6,[
        ("Start, take turns and hand off",[visual(station,n) for n in (1,2,9,10)]),
        ("Make and check one school-model part",project_examples()[:2]),
        ("Other build choices and a paper world",project_examples()[2:]+[field("paper-world","Draw a clear path in a top view","The wide route connects the garden and seating. A partner can trace the visitor's path without crossing either feature.")])], [0,1,2,1,2,0]),
      "CIRC-Station-Week-Teacher-Guide":(3,[
        ("Supervise the turn and track what happened",[visual(station,1), field("teacher-demo","Call one group and check one actual turn per learner","Other groups keep working. Mark a practice turn after it happens. Record any turn still owed and arrange a follow-up."),visual(station,9),visual(station,10)]),
        ("Check project dimensions and finished work",project_examples()+[field("paper-world","Check the no-device path","Ask a student to trace the unobstructed route and explain which part of the plan they would change.")])], [0,0,1]),
      "CIRC-Classroom-Toolkit":(5,[
        ("Circuit Rescue | Build the buzzer game",registry()["year:circuit-rescue-build"]),
        ("Circuit Rescue | Run a fair comparison",registry()["year:circuit-rescue-test"]),
        ("Circuit Rescue | Help another player",registry()["year:circuit-rescue-share"]),
        ("Logo to jingle | Use your saved logo",registry()["year:circ-logo-jingle"]),
        ("NeuroArt | Check the existing work",[visual("year:circ-neuro",3),visual("year:circ-neuro",4),visual("year:circ-neuro",7),visual("year:circ-logo-jingle",1)])], [0,1,2,3,4]),
    }

def append_packet(name, nbase, sections, page_map, originals=None):
    data=(originals/(name+".pdf")).read_bytes() if originals else original(name)
    base=fitz.open(stream=data,filetype="pdf")
    if len(base)!=nbase:raise ValueError(f"{name}: expected the {nbase}-page original packet")
    toc=base.get_toc()
    destinations=[]
    for title,items in sections:
        destinations.append(len(base))
        buf=io.BytesIO();c=canvas.Canvas(buf,pagesize=(612,792),invariant=1)
        pages(c,title,items);c.save()
        supplement=fitz.open(stream=buf.getvalue(),filetype="pdf")
        base.insert_pdf(supplement,from_page=1)
        toc.append([1,title,destinations[-1]+1])
    for i,section in enumerate(page_map):
        dest=destinations[section]
        page=base[i]
        if name=="CIRC-Classroom-Toolkit":
            last=max(b[3] for b in page.get_text("blocks") if b[3]<735)
            item=sections[section][1][-1]
            data,size=crop_panel(item)
            page.insert_image(fitz.Rect(45,last+10,567,min(last+181,744)),stream=data,keep_proportion=True)
        else:
            school=project_examples()
            examples=(
               [(visual("year:circ-station-rotation",1),3,2,0,0,.71),(school[0],3,1,2,0,1),(school[2],3,1,0,0,1),
                (field("teacher-demo","",""),2,1,1,0,1),(field("paper-world","",""),1,1,0,0,1),(visual("year:circ-station-rotation",10),2,1,0,0,.71)]
               if "Student" in name else
               [(field("teacher-demo","",""),2,1,0,0,1),(visual("year:circ-station-rotation",2),2,2,0,0,.72),(school[2],3,1,1,0,1)]
            )
            data,size=crop_panel(*examples[i])
            page.insert_image(fitz.Rect(445,10,596,96),stream=data,keep_proportion=True)
        label=f"See illustrated examples on page {dest+1}."
        page.insert_text((39,782),label,fontsize=9,color=(.08,.31,.60))
        page.insert_link({"kind":fitz.LINK_GOTO,"from":fitz.Rect(37,770,222,787),"page":dest,"to":fitz.Point(0,0)})
    base.set_toc(toc)
    base.save(GUIDES/(name+".pdf"),garbage=4,deflate=True,no_new_id=True)

if __name__=="__main__":
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--originals",type=Path,help="Original station packet, teacher guide and toolkit folder")
    options=ap.parse_args()
    for name,(count,sections,mapping) in packet_sections().items():
        append_packet(name,count,sections,mapping,options.originals)
        print(name)
