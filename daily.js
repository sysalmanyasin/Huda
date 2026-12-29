// Change after each moon announcement. -1 means Pakistan is one day behind Saudi (Umm al-Qura).
const MOON_OFFSET = -1;

// Only references are stored. The text is loaded from alquran.cloud, never typed or AI-written.
const DAILY = ['2:201','2:286','3:8','20:25','20:114','94:5','13:28','2:153','65:3','25:74',
 '14:40','17:24','28:24','21:87','3:173','23:118','27:19','46:15','59:10','2:250',
 '7:23','18:10','17:80','3:16','21:83','14:41','2:127','26:83','23:97','66:8'];

// "month-day" in the Islamic calendar
const SPECIAL = {
 '1-1':['Islamic New Year','10:5'], '1-10':['Ashura','2:153'],
 '3-12':['12 Rabi al-Awwal','21:107'], '7-27':['27 Rajab','17:1'],
 '8-15':['15 Shaban','39:53'], '9-1':['First of Ramadan','2:183'],
 '9-27':['27th of Ramadan','97:3'], '10-1':['Eid Mubarak (Eid al-Fitr)','2:185'],
 '12-9':['Day of Arafah','5:3'], '12-10':['Eid Mubarak (Eid al-Adha)','22:37']
};

const WISHES = ['May you have patience with every person you meet.','May your work be easy and your heart light.',
 'May your effort bring someone relief today.','May there be barakah in your earnings.',
 'May your family be safe while you are at work.','May you end the day content.','May kindness come easily to you today.'];

function pickFor(date) {
  const shifted = new Date(date.getFullYear(), date.getMonth(), date.getDate() + MOON_OFFSET, 12);
  const parts = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', {day:'numeric', month:'numeric', year:'numeric'}).formatToParts(shifted);
  const get = t => parseInt(parts.find(p => p.type === t).value, 10);
  const m = get('month'), d = get('day');
  const n = Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 864e5);
  let [title, ref] = SPECIAL[`${m}-${d}`] || ['Today’s ayah', DAILY[n % DAILY.length]];
  if (!SPECIAL[`${m}-${d}`]) {
    if (m === 9) [title, ref] = [`Ramadan, day ${d}`, d > 20 ? '97:1' : '2:186'];
    else if (date.getDay() === 5) [title, ref] = ['Jumma Mubarak', '62:9'];
  }
  return {title, ref, wish: WISHES[n % WISHES.length]};
}

async function showToday() {
  const preview = new URLSearchParams(location.search).get('date');
  let {title, ref, wish} = pickFor(preview ? new Date(preview + 'T12:00') : new Date());
  const set = (id, text) => document.getElementById(id).textContent = text;
  set('d-title', title); set('d-wish', wish); set('d-ref', 'Quran ' + ref);
  document.getElementById('d-ref').href = 'https://quran.com/' + ref.replace(':', '/');
  if (!preview) await fetch('today.json', {cache: 'no-store'}).then(r => r.json()).then(w => {
    const now = new Date(), pad = n => String(n).padStart(2, '0');
    if (w.date === `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`) {
      set('d-wish', w.en);
      set('d-wish-ur', w.ur);
      // Gemini's choice applies only on ordinary days, and only from our own list.
      if (title === 'Today’s ayah' && DAILY.includes(w.ref)) {
        ref = w.ref;
        set('d-ref', 'Quran ' + ref);
        document.getElementById('d-ref').href = 'https://quran.com/' + ref.replace(':', '/');
      }
    }
  }).catch(() => {});
  try {
    const res = await fetch(`https://api.alquran.cloud/v1/ayah/${ref}/editions/quran-uthmani,ur.jalandhry,en.pickthall`);
    if (!res.ok) throw new Error(res.status);
    const {data} = await res.json();
    ['d-ar','d-ur','d-en'].forEach((id, i) => set(id, data[i].text));
  } catch {
    set('d-en', 'The ayah could not load. Tap the reference to read it.');
  }
}
if (typeof document !== 'undefined') showToday();
if (typeof module !== 'undefined') module.exports = {pickFor};
