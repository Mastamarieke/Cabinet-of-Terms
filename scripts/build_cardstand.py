"""Builds quartz/static/kaartenstandaard/cards.js from the Cabinet entries (the card stand).
Run after a definition, drawing or address of one of these terms changes. Order = Praatkaarten Zwolle V1."""
import re, json, os, sys
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
V=R+'/content/Cabinet of Digital Terms/'
# order of the printed set, Praatkaarten Zwolle V1
FILES=["Gender & Identity/Tradwife/index.md","Consequences of Digital Behaviour/FOMO.md","Platform Mechanisms & Economics/Attention Harvesting.md","Platform Mechanisms & Economics/Biometric Surveillance.md","Consequences of Digital Behaviour/Cyberchondria.md","Platform Mechanisms & Economics/Dark Patterns.md","Consequences of Digital Behaviour/Digital Overload.md","Consequences of Digital Behaviour/Digital Amnesia.md","Counter-Movements/Digital Detox.md","Consequences of Digital Behaviour/Digital Hoarding.md","Behaviour & Relationships/Doomscrolling.md","Society and Power/Dual-Use Technology.md","Society and Power/Flood the Zone.md","New Digital Professions/Ghost Work.md","Counter-Movements/IRL (In Real Life).md","Platform Mechanisms & Economics/Ludic Loop.md","Consequences of Digital Behaviour/Nomophobia.md","Gender & Identity/Top 1% Man/index.md","Consequences of Digital Behaviour/Wexting.md","Society and Power/Panopticon.md","Behaviour & Relationships/Phantom Vibration Syndrome.md","Behaviour & Relationships/Phubbing.md","Gender & Identity/Sigma Male/index.md","AI-Specific Terms/Sycophancy (AI).md","Consequences of Digital Behaviour/Tech Neck.md","Society and Power/Technofeudalism.md","Consequences of Digital Behaviour/Technostress.md","Platform Mechanisms & Economics/AI as a Utility.md","Gender & Identity/Looksmaxxing/index.md","SF as Ideology/Digital Frankenstein.md","Parents & Children/Predatory Design/index.md","Consequences of Digital Behaviour/Text Claw.md","Counter-Movements/JOMO.md","AI-Specific Terms/AI Dependency.md","Platform Mechanisms & Economics/Gamification Creep.md","Gender & Identity/Provider/index.md","Gender & Identity/Rizz/index.md","Gender & Identity/Alpha Male/index.md","Platform Mechanisms & Economics/Nudging.md"]
# cards not yet in the printed expo set get a NEW! sticker; empty this list after a reprint
NEW={'Provider','Rizz','Alpha Male','Nudging'}
def slug(s): return s.replace('&','-and-').replace('%','-percent').replace(' ','-')
def clean(t):
    t=re.sub(r'\[\[[^\]|]*\|([^\]]*)\]\]',r'\1',t); t=re.sub(r'\[\[([^\]]*)\]\]',r'\1',t)
    t=re.sub(r'\[([^\]]*)\]\([^)]*\)',r'\1',t); t=re.sub(r'\[\^[^\]]*\]','',t)
    return t.replace('==','').replace('**','').replace('*','').strip()
cards=[];bad=0
for f in FILES:
    src=open(V+f,encoding='utf-8').read()
    fm=src.split('---',2)[1]; body=src.split('---',2)[2]
    g=lambda k:(re.search(r'^'+k+r':\s*"?(.*?)"?\s*$',fm,re.M) or [None,None])[1]
    folder=f.endswith('/index.md')
    name=os.path.basename(os.path.dirname(f)) if folder else os.path.basename(f)[:-3]
    title=g('title') or name
    q=re.search(r'^> (?!\[!)(.+)$',body,re.M); d=clean(q.group(1)) if q else ''
    img=g('entry_image') or re.search(r'!\[\]\(([^)]+)\)',body).group(1)
    small=os.path.splitext(os.path.basename(img))[0]+'.png'
    if not os.path.exists(R+'/quartz/static/drawings-small/'+small): print('NO SMALL',small); bad+=1
    cluster=f.split('/')[0]
    cm=re.search(r'^entry_image_caption:\s*"?(.*?)"?\s*$',fm,re.M) or re.search(r'<small>\*?([^<*]*Narrative Typographer[^<*]*)',body)
    who=re.sub(r'^By (the )?Narrative Typographers? ','',cm.group(1).strip()) if cm else ''
    path='Cabinet-of-Digital-Terms/'+slug(cluster)+'/'+slug(name)
    built=R+'/public/'+path+('/index.html' if folder else '.html')
    if not os.path.exists(built): print('NO PAGE',built); bad+=1
    cards.append({'id':slug(name).lower(),'title':title,'definition':d,'cluster':cluster,'maker':who,'front':'../drawings-small/'+small,'url':'https://cabinet.digitale-alertheid.nl/'+path+('/' if folder else '')})
    if name in NEW: cards[-1]['new']=True
out=sys.argv[1] if len(sys.argv)>1 else R+'/quartz/static/kaartenstandaard/cards.js'
open(out,'w',encoding='utf-8').write('/* Generated from the Cabinet entries by build_cards.py: title, definition (the first quote), cluster, maker of the drawing, drawing, address, new. Do not edit by hand. */\nwindow.CABINET_CARDS='+json.dumps(cards,ensure_ascii=False,indent=1)+';\n')
print(len(cards),'cards, problems:',bad)
for c in cards: print('-',c['title'],'|',c['definition'][:70])
