import json, os, re, sys, urllib.request
from datetime import datetime, timedelta, timezone

DAYS = {'02-04':'World Cancer Day','03-23':'Pakistan Day','03-24':'World TB Day','04-07':'World Health Day',
 '05-01':'Labour Day','05-31':'World No Tobacco Day','07-28':'World Hepatitis Day','08-14':'Independence Day of Pakistan',
 '09-25':'World Pharmacists Day','09-29':'World Heart Day','11-09':'Iqbal Day','11-14':'World Diabetes Day',
 '12-25':'Quaid-e-Azam Day and Christmas'}

today = datetime.now(timezone(timedelta(hours=5)))  # Pakistan time
occasion = DAYS.get(today.strftime('%m-%d'), 'an ordinary working day')
# The choices are the DAILY list in daily.js, so there is only one list to edit.
with open('daily.js', encoding='utf-8') as f:
    refs = re.findall(r"'(\d+:\d+)'", f.read().split('const DAILY = [')[1].split(']')[0])
try:
    with open('today.json', encoding='utf-8') as f:
        recent = json.load(f).get('recent', [])
except (OSError, ValueError):
    recent = []
choices = [r for r in refs if r not in recent]

prompt = (f"Today is {today:%A %d %B %Y}: {occasion}. Write one short, warm wish for pharmacy staff, "
  "in simple English and in Urdu. No Quran, hadith, dua or religious quotation. No politics, "
  "no medical advice or claims. Under 20 words each. Also pick the Quran ayah reference "
  f"that best suits today, only from this list: {', '.join(choices)}. "
  "Reply as JSON with keys en, ur and ref.")
model = os.environ.get('GEMINI_MODEL') or 'gemini-3.8-flash'
req = urllib.request.Request(
  f'https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent',
  data=json.dumps({'contents':[{'parts':[{'text':prompt}]}],
                   'generationConfig':{'responseMimeType':'application/json'}}).encode(),
  headers={'Content-Type':'application/json','x-goog-api-key':os.environ['GEMINI_API_KEY']})
with urllib.request.urlopen(req, timeout=60) as r:
    reply = json.load(r)
wish = json.loads(reply['candidates'][0]['content']['parts'][0]['text'])
en, ur = wish['en'].strip(), wish['ur'].strip()
if not (0 < len(en) <= 180 and 0 < len(ur) <= 180):
    sys.exit('Unexpected reply; keeping the old file')
ref = wish.get('ref')
if ref not in choices:
    ref = None  # the page then uses its own rotation
recent = (recent + [ref])[-10:] if ref else recent
with open('today.json','w',encoding='utf-8') as f:
    json.dump({'date':today.strftime('%Y-%m-%d'),'en':en,'ur':ur,'ref':ref,'recent':recent}, f, ensure_ascii=False)
