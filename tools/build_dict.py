"""Genera js/data-dict.js: DAWG binario (validación) + lista de palabras comunes por frecuencia (rivales y pistas).
Uso: python3 build_dict.py palabras.json frecuencias.txt salida.js"""
import json,sys,re,unicodedata,struct,base64
from collections import Counter
AL='abcdefghijklmnñopqrstuvwxyz'
def norm(s):
    s=s.lower().replace('ñ','\0')
    s=''.join(c for c in unicodedata.normalize('NFD',s) if not unicodedata.combining(c))
    return s.replace('\0','ñ')
MIN,MAX=3,10
words=set(norm(x) for x in json.load(open(sys.argv[1])))
freq=[]
seen=set()
for l in open(sys.argv[2],encoding='utf8'):
    w=norm(l.split()[0])
    if w not in seen: seen.add(w); freq.append(w)
extra='selfi selfis wifi tuit tuits dame dime dale dile dice vete vente ponte ponle dila dalo dala haz hazlo hazme oye oyes oid ven venid chuche chuches finde porfa majo maja movida birra birras peli pelis bici bicis moto motos boli bolis cole coles tele teles mola molan molar gambas olivas churro churros porra porras tapeo verbena feria tomate jamon sangria traca petardo'.split()
CL=('melo','mela','telo','tela','selo','sela','noslo','nos','los','las','les','me','te','se','lo','la','le')
clit=set()
for w in freq[:30000]:
    if w in words or not 4<=len(w)<=MAX: continue
    for c in CL:
        st=w[:-len(c)]
        if w.endswith(c) and len(st)>=3 and st in words and (st.endswith(('ar','er','ir','ando','endo','iendo','yendo'))):
            clit.add(w)
BANNED3=set('dix tex ces tup ubi yal sah fio zua upe izo gap api toe oil san jet erg'.split())
ok=lambda w: MIN<=len(w)<=MAX and re.fullmatch('[a-zñ]+',w)
full=sorted((set(w for w in words if ok(w))|set(w for w in extra if ok(w))|clit)-BANNED3, key=lambda w:[AL.index(c) for c in w])
fs=set(full)
bad=re.compile(r'^(put|mierd|cabron|coñ|joder|jodid|jode|jodi|foll|poll|verga|marica|maricon|zorra|culo|teta|tetas|pedo|cag|mear|mead|porno|sexo|sexual|viol|nazi|negr[oa]s?$|semen|pene|vagina|droga|heroina|cocaina|suicid|asesin|matar|muert|gilipoll|imbecil|subnormal|retrasad|guarra|perra|bastard|chocho|picha|pija|orgasm|erot|condon|puñet|matad|mato|mata$|matas$|mate$|maten|pistola|sangr[ea]s?$|cadaver|violen|ahorc|tortur|terror|bomba|pecho|desnud|prostit|ramera|furcia|zorr|idiot|estupid|capull|mam[oa]n|mamad|chup|gay|lesb|judi|moro|mora|sudaca|gitano)')
names=set('pete rose lord lady miss dean hall sexy mister sir bond king john max maria juan jose pedro carlos ana luis paco pepe rosa jorge miguel angel david daniel pablo marta laura sara elena lola lucia andres diego mario sergio raul oscar ivan hugo alex leo max tom sam ben joe jim bob jack john paul mike nick ray roy lee dan ken ted tim kate mary anna ella emma eva ada ava lisa sofia clara carla paula julia julio irene ines nora alba alicia carmen rosario pilar roma paris londres madrid cuba peru chile china japon españa francia italia rusia texas nueva york boston washington smith jones brown frank henry george peter martin simon tony harry charlie eddie danny johnny jimmy bobby billy tommy walter arthur robert richard william james thomas michael nina rita gina tina dora zoe amy ann beth jane jean joan kim lynn meg sue lana mia noa iris olga ema tara maya sonia monica veronica patricia victor hector marcos lucas mateo tomas adan abel noe job saul esther ruth raquel rebeca susana ursula abril the and you for are was not but his her all can had one our out has him how man new now old see two way who boy did its let put say she too use dad mom any end get got here just like love make more some than that them then they this time very when with your what were from have know come back down good into over such take well will would there their about after again could every first found great house large learn never other place plant point right small sound spell still study think three under water where which world write are dios jesus cristo alan dana pam rob ron don ned bill red bus'.split())-set('rosa angel alba pilar rosario carmen clara julio abril leo mateo bus don get iris nueva'.split())
rare_short=set()
common=[w for w in freq if w in fs and not bad.match(w) and w not in names]
# palabras de 3 letras: solo las de verdad conocidas (lista revisada a mano)
OK3=set('año ajo ala alma ama amo ana ara asa asi ave ayo bar bis boa bol buz cal can col con cae cai cal cru dar das del den des dia dio don dos doy dos dan duo eco ego ella eje ella era eso esa ese est fan fax fea feo fin fan fui fue gas gel hay haz hoy hoz hijo ida ido ira iba iré ira ire iza jet las les ley leo lea los luz lio lia mal mar mas mes mil mis miel moño mus mia mio nos non net ojo ola ole oro oso osa oye oir oia ola pan par pase paz pie pin pio plan pon por pro pues que red rey rio rie rio roe ron res sal san sea ser ses sin sol son sus soy sur sed sea sol sor tal tan ten tia tio tos tus tul tic uno una uña uso usa uva van vas ven ver vez vio via voy voz vid veo vea vos yen zas zar zoo ten tez tom til'.split())
common=[w for w in common if len(w)>3 or w in OK3]
common=[w for w in common if 'k' not in w and 'w' not in w][:16000]
# DAWG
class N:
    __slots__=('e','t','id')
    def __init__(s): s.e={}; s.t=False; s.id=None
    def key(s): return (s.t,tuple((c,id(n)) for c,n in s.e.items()))
root=N(); reg={}; un=[]; prev=''
def mini(k):
    global un
    while len(un)>k:
        p,c,n=un.pop(); q=reg.get(n.key())
        if q: p.e[c]=q
        else: reg[n.key()]=n
for w in full:
    k=0
    while k<min(len(w),len(prev)) and w[k]==prev[k]: k+=1
    mini(k)
    n=un[-1][2] if un else root
    for c in w[k:]:
        m=N(); n.e[c]=m; un.append((n,c,m)); n=m
    n.t=True; prev=w
mini(0)
# serializa: cada arista uint32 = destino<<7 | fin_nodo<<6 | palabra<<5 | letra
order=[]; pos=1
st=[root]; root.id=1; pos=1+len(root.e); order.append(root)
i=0
while i<len(order):
    n=order[i]; i+=1
    for m in n.e.values():
        if m.id is None:
            if m.e: m.id=pos; pos+=len(m.e); order.append(m)
            else: m.id=0
arr=[0]*pos
for n in order:
    L=list(n.e.items())
    for j,(c,m) in enumerate(L):
        arr[n.id+j]=m.id<<7|(j==len(L)-1)<<6|m.t<<5|AL.index(c)
# 3 bytes por arista si cabe
assert max(arr)<2**32
b=struct.pack('<%dI'%len(arr),*arr)
# planos de bytes: comprimen mejor
planes=b''.join(b[k::4] for k in range(4))
import zlib
z=zlib.compress(planes,9)
out='// Generado por tools/build_dict.py. No editar a mano.\nwindow.VB=window.VB||{};\nVB.DICT={n:%d,words:%d,z:"%s"};\nVB.COMMON="%s";\n'%(len(arr),len(full),base64.b64encode(z).decode(),' '.join(common))
open(sys.argv[3],'w',encoding='utf8').write(out)
print('palabras',len(full),'aristas',len(arr),'raw',len(b),'zlib',len(z),'comunes',len(common),'js',len(out.encode()))
print('clit',len(clit),list(clit)[:15])
print([w for w in common if len(w)==3]); print([w for w in common if len(w)==4][:400])
