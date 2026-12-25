# KMS Athan 1.9.20 signé, installé par-dessus la version en ligne : couleurs des widgets, réglages gardés, notifications. python3 couleurs20.py <dossier>
import sys
s = open('essai/maj.py', encoding='utf-8').read(); exec(s[:s.index('def parcours():')])
from zoneinfo import ZoneInfo
def quand(y, mo, d, h, m, s=0):
    t = dt.datetime(y, mo, d, h, m, s, tzinfo=ZoneInfo('Europe/Brussels')).astimezone(dt.timezone.utc); sh('date -u ' + t.strftime('%m%d%H%M%Y.%S')); time.sleep(4); dire('heure réglée :', sh('date').strip())
def notifs():
    o = []
    for b in sh('dumpsys notification --noredact', 60).split('NotificationRecord(')[1:]:
        if P not in b[:200]: continue
        g = lambda k: (re.search(k + r'=\w+ \((.*?)\)\r?\n', b, re.S) or [0, None])[1]; c = re.search(r'channel=(\w+)', b); o.append((c and c[1], g('android.title'), g('android.text')))
    return o
def rouge(f):  # part de l'image où le rouge domine nettement (widgets « Rouge rubis »)
    i = Image.open(f).convert('RGB').resize((120, 260)); d = list(i.getdata()); return round(sum(1 for r, g, b in d if r > 60 and r > 2.2 * g and r > 1.6 * b) / len(d), 3)
import glob
def derniere(): return sorted(glob.glob(O + '*.jpg'))[-1]
G2 = "WidgetSmall,20,30,344,94;WidgetLarge,20,136,344,200;WidgetCalendar,20,348,344,250;WidgetQuran,20,610,344,150"
def parcours():
    dire('Android', sh('getprop ro.build.version.release').strip()); run('adb', 'root'); time.sleep(5); run('adb', 'wait-for-device')
    sh('settings put global auto_time 0; settings put global auto_time_zone 0; setprop persist.sys.timezone Europe/Brussels; am broadcast -a android.intent.action.TIMEZONE_CHANGED --es time-zone Europe/Brussels')
    sh('settings put global window_animation_scale 0; settings put global transition_animation_scale 0; settings put global animator_duration_scale 0; settings put global package_verifier_enable 0; settings put secure immersive_mode_confirmations confirmed; wm size 1080x2340; wm density 450')
    quand(2026, 12, 25, 15, 28); dire(run('adb', 'install', '-r', '-g', 'apk/ancienne.apk', t=300).decode().strip(), version()); dire(run('adb', 'install', '-r', 'apk/hote.apk', t=300).decode().strip()); sh(f'appwidget grantbind --package {H} --user 0')
    lancer(16); p = Page(); r = dict(mosque=dict(mode='manual', uuid=U, name='ASSOUNNA - Anderlecht'), mw=None, method=None, asr=1, alerts=dict(fajr=True, sunrise=False, dhuhr=True, asr=True, maghrib=True, isha=True), remind=True, duration=15, sound='carillon')
    p.js("localStorage.setItem('kmsadhan_settings',%s);localStorage.setItem('kmsadhan_loc',%s);setTimeout(function(){location.reload()},50)" % (json.dumps(json.dumps(r)), json.dumps(json.dumps(dict(lat=50.84, lon=4.31, city='Anderlecht', cc='BE', src='manual', t=int(time.time()*1000)))))); p.w.close(); time.sleep(12); lancer(10); p = Page(); e = p.etat(); dire(e); ok(e.get('v') == '1.9.19' and e.get('code') == 27, f"version en ligne avec les couleurs : {e.get('v')} code {e.get('code')}")
    p.js("document.querySelector('[data-tab=settings]').click();document.querySelector('[data-act=theme]').click();document.querySelector('[data-act=\"t:rubis\"]').click();document.querySelector('[data-tab=main]').click()"); time.sleep(2); photo('ancienne_rubis'); p.w.close()
    hote('avant', G2, 8000); a = rouge(derniere()); dire('part de rouge avant :', a)
    x = run('adb', 'install', '-r', 'apk/nouvelle.apk', t=300).decode().strip(); ok('Success' in x and 'versionCode=28' in version() and '1.9.20' in version(), 'installée par-dessus : ' + version()); time.sleep(14)
    hote('apres_sans_ouvrir', reste=True, w=1500); b = rouge(derniere()); dire('part de rouge après :', b); ok(b > a + .15, f'widgets en rouge rubis sans rouvrir l’appli ({a} → {b})')
    sh('input keyevent 3'); lancer(12); p = Page(); e = p.etat(); dire(e); ok(e.get('v') == '1.9.20' and e.get('source') == 'local' and e.get('code') == 28, f"appli : {e.get('v')} {e.get('source')} code {e.get('code')}"); ok('ASSOUNNA' in (e.get('mosquee') or ''), 'mosquée gardée'); ok(p.js("document.documentElement.getAttribute('data-th')") == 'rubis', 'couleur gardée'); photo('nouvelle')
    p.js("document.querySelector('[data-tab=settings]').click()"); time.sleep(1); T = p.js("[...document.querySelectorAll('.item')].map(e=>e.innerText.replace(/\\s+/g,' ')).filter(x=>/Ramadan|exemple|Mettre/i.test(x)).join(' | ')"); dire(T); ok('Ramadan' in T and '1.9.20' in T, 'réglage des dates présent, version 1.9.20 affichée'); p.js("document.querySelector('[data-act=testev]').click()"); time.sleep(2); N = notifs(); dire(N); ok(any(x[0] == 'evenements' for x in N), 'exemple de date')
    p.js("document.querySelector('[data-act=theme]').click();document.querySelector('[data-act=\"t:or\"]').click()"); time.sleep(3); p.w.close(); hote('bleu_or', reste=True, w=2500); ok(rouge(derniere()) < .05, 'widgets passés en bleu royal et or')
    sh('input keyevent 3; service call notification 1'); quand(2026, 12, 25, 16, 42, 40); time.sleep(27); N = notifs(); dire('Maghrib :', N); ok(any(x[0] == 'prieres' and 'Maghrib' in (x[1] or '') for x in N), 'notification de Maghrib à l’heure')
    sh('service call notification 1'); quand(2027, 2, 7, 18, 59, 40); time.sleep(27); N = notifs(); dire('veille :', N); ok(any(x[1] == 'Demain : début du Ramadan' for x in N), 'veille du Ramadan à 19 h'); sh('cmd statusbar expand-notifications'); time.sleep(2.5); photo('veille'); sh('cmd statusbar collapse')
    sh('service call notification 1'); quand(2027, 2, 8, 7, 59, 40); time.sleep(27); N = notifs(); dire('matin :', N); ok(any(x[1] == 'Ramadan moubarak !' for x in N), 'premier matin du Ramadan à 8 h')
try: parcours()
except Exception: traceback.print_exc(file=sys.stdout); ok(False, 'essai interrompu'); photo('interrompu')
c = sh('logcat -d -b crash'); ok(P not in c, "KMS Athan n'a pas planté"); print(c[-3000:] if P in c else '')
print(f'\n{len(bilan)} contrôles, {len([1 for c, m in bilan if not c])} à revoir'); [print(' ✗', m) for c, m in bilan if not c]
