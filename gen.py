# -*- coding: utf-8 -*-
import math, os, re, html
BASE=os.path.dirname(os.path.abspath(__file__))
def rd(p): return open(os.path.join(BASE,p),encoding='utf-8').read()

CX = 260.0
R  = 363.0
GAP = 1.8
# right -> left, 6 per side: (name, key, width, height, kind)
SPEC = [
  ("الضرس الأول الأيمن","e",52,62,"m"),
  ("الضاحك الثاني الأيمن","f",40,64,"p"),
  ("الضاحك الأول الأيمن","f",40,64,"p"),
  ("الناب الأيمن","v",40,80,"c"),
  ("الرباعية اليمنى","v",38,68,"i"),
  ("الثنية اليمنى","v",46,76,"i"),
  ("الثنية اليسرى","v",46,76,"i"),
  ("الرباعية اليسرى","v",38,68,"i"),
  ("الناب الأيسر","v",40,80,"c"),
  ("الضاحك الأول الأيسر","f",40,64,"p"),
  ("الضاحك الثاني الأيسر","f",40,64,"p"),
  ("الضرس الأول الأيسر","e",52,62,"m"),
]
total = sum(t[2] for t in SPEC) + GAP*(len(SPEC)-1)
span  = total / R
start = span/2.0
CY    = 160.0 - R          # centre of the arc, so the middle tooth sits at y=160
a = start
teeth=[]
for name,key,w,h,kind in SPEC:
    half=(w/2.0)/R
    th=a-half
    x=CX+R*math.sin(th); y=CY+R*math.cos(th)
    teeth.append((name,key,w,h,kind,math.degrees(th),x,y))
    a = th - half - (GAP/R)

def tooth_path(w,h,kind):
    tw = w*0.88 if kind!="m" else w*0.94     # root slightly narrower than crown
    r1 = w*0.26; r2 = w*0.14
    x=w/2; t=tw/2; y=h/2
    head = (f"M {-t+r2:.2f} {-y:.2f} L {t-r2:.2f} {-y:.2f} "
            f"Q {t:.2f} {-y:.2f} {t:.2f} {-y+r2:.2f} "
            f"L {x:.2f} {-y+ (h*0.30):.2f} ")
    if kind=="c":
        body = (f"L {x*0.90:.2f} {y-14:.2f} Q {x*0.62:.2f} {y+9:.2f} 0 {y+2:.2f} "
                f"Q {-x*0.62:.2f} {y+9:.2f} {-x*0.90:.2f} {y-14:.2f} ")
    elif kind in ("p","m"):
        body = (f"L {x:.2f} {y-r1:.2f} Q {x:.2f} {y:.2f} {x-r1:.2f} {y:.2f} "
                f"Q {x*0.50:.2f} {y+4.5:.2f} 0 {y-2.5:.2f} "
                f"Q {-x*0.50:.2f} {y+4.5:.2f} {-x+r1:.2f} {y:.2f} "
                f"Q {-x:.2f} {y:.2f} {-x:.2f} {y-r1:.2f} ")
    else:
        body = (f"L {x:.2f} {y-r1:.2f} Q {x:.2f} {y:.2f} {x-r1:.2f} {y:.2f} "
                f"Q 0 {y+3.2:.2f} {-x+r1:.2f} {y:.2f} "
                f"Q {-x:.2f} {y:.2f} {-x:.2f} {y-r1:.2f} ")
    tail = (f"L {-x:.2f} {-y+(h*0.30):.2f} L {-t:.2f} {-y+r2:.2f} "
            f"Q {-t:.2f} {-y:.2f} {-t+r2:.2f} {-y:.2f} Z")
    return head+body+tail

def edge_path(w,h,kind):
    x=w/2; y=h/2
    if kind=="c":
        return f"M {-x*0.62:.1f} {y-13:.1f} Q 0 {y-3:.1f} {x*0.62:.1f} {y-13:.1f}"
    return f"M {-x*0.72:.1f} {y-9:.1f} Q 0 {y-4.5:.1f} {x*0.72:.1f} {y-9:.1f}"

parts=[]
parts.append('<svg id="archsvg" viewBox="0 0 520 250" role="group" aria-label="خريطة أسنان الفك العلوي" data-par data-k="6">')
parts.append('<defs><linearGradient id="tg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FDFBF4"/><stop offset=".62" stop-color="#F7F2E6"/><stop offset="1" stop-color="#EDE4D0"/></linearGradient></defs>')
parts.append('<g id="archg">')
# root line behind the teeth — a hairline chart baseline, no gum band
gr = R-38
pts=[]
N=48
for i in range(N+1):
    th = start - (2*start)*i/N
    pts.append((CX+gr*math.sin(th), CY+gr*math.cos(th)))
gp = "M " + " L ".join(f"{px:.1f} {py:.1f}" for px,py in pts)
parts.append(f'<path d="{gp}" fill="none" stroke="rgba(27,33,28,.16)" stroke-width="1" stroke-linecap="round"/>')
for name,key,w,h,kind,deg,x,y in teeth:
    d=tooth_path(w,h,kind)
    e=edge_path(w,h,kind)
    hit_h=h+46
    parts.append(
      f'<g class="t" tabindex="0" role="button" aria-pressed="false" data-key="{key}" data-k="pick" '
      f'data-label="{html.escape(name)}" aria-label="{html.escape(name)}" '
      f'transform="translate({x:.2f} {y:.2f}) rotate({deg:.2f})">'
      f'<rect class="hit" x="{-w/2-0.9:.1f}" y="{-h/2-4:.1f}" width="{w+1.8:.1f}" height="{hit_h:.1f}" rx="4"/>'
      f'<path class="shade" d="{d}" transform="translate(0 2.4)"/>'
      f'<path class="tooth" d="{d}"/>'
      f'<path class="edge" d="{e}"/>'
      f'</g>')
parts.append('</g></svg>')
ARCH="\n".join(parts)

body = rd('src/body.html').replace('<!--ARCH-->', ARCH)
css  = rd('src/style.css')
js   = rd('src/app.js')

HEAD = '''<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>مركز د. أرساني عطا الله — تجميل وزراعة الأسنان</title>
<meta name="description" content="خريطة فم تفاعلية توصل كل سن بالخدمة اللي بتعالجه، وثمان خدمات للمركز، وحجز على واتساب. صفحة تجريبية غير رسمية.">
<meta name="robots" content="noindex,nofollow">
<meta name="theme-color" content="#F5F1E8">
<meta property="og:title" content="مركز د. أرساني عطا الله — تجميل وزراعة الأسنان">
<meta property="og:description" content="اضغط على السن اللي بيشغلك، وهتلاقي الخدمة المرتبطة بيه.">
<meta property="og:type" content="website">
<script>
(function(){var d=document.documentElement,n=navigator.connection||null,et=(n&&n.effectiveType)||'',sv=!!(n&&n.saveData);
var slow=sv||/slow-2g|(^|-)2g/.test(et);
if(slow){d.setAttribute('data-net','slow');}
else{['assets/fonts/reem.woff2','assets/fonts/alm.woff2'].forEach(function(h){
var l=document.createElement('link');l.rel='preload';l.as='font';l.type='font/woff2';l.crossOrigin='';l.href=h;document.head.appendChild(l);});}
if(((navigator.language||'ar').toLowerCase().indexOf('ar'))!==0)d.setAttribute('data-lang','en');})();
</script>
<style>
'''
TAIL = '''
</style>
</head>
<body>
'''
out = HEAD + css + TAIL + body + '\n<script>\n' + js + '\n</script>\n</body>\n</html>\n'
open(os.path.join(BASE,'index.html'),'w',encoding='utf-8').write(out)
print('index.html bytes', len(out.encode('utf-8')))
print('teeth', len(teeth), 'span deg', round(math.degrees(span),1))
