# KMS Athan : couleurs au choix (appli, widgets, barres du téléphone) et notifications des dates. python3 couleurs.py <dossier> <tel|tv>
import sys; MODE = sys.argv[2]
s = open('essai/maj.py', encoding='utf-8').read(); exec(s[:s.index('def parcours():')])
from zoneinfo import ZoneInfo
TH = ['turq', 'vif', 'or', 'vert', 'rubis', 'violet', 'noir', 'clair']
def quand(y, mo, d, h, m, s=0):
    t = dt.datetime(y, mo, d, h, m, s, tzinfo=ZoneInfo('Europe/Brussels')).astimezone(dt.timezone.utc); sh('date -u ' + t.strftime('%m%d%H%M%Y.%S')); time.sleep(4); dire('heure réglée :', sh('date').strip())
def poser(nom, liste, *opt):
    sh('logcat -c'); sh(f'am force-stop {P}'); time.sleep(1); sh(f"am start -W -n {P}/.EssaiWidgets --es liste '{liste}' --es page_nom {nom} --es mosquee 'ASSOUNNA - Anderlecht' " + ' '.join(opt))
    for _ in range(90):
        j = journal()
        if f'FINI {nom}' in j: break
        time.sleep(1)
    else: ok(False, nom + ' : les widgets ne répondent pas'); dire(j[-1500:])
    time.sleep(1); photo(nom); C = [c.strip() for c in re.findall(r'COUPE (.*)', j)]; ok(not C, f'{nom} : aucun texte coupé' + (f' → {C[:6]}' if C else ''))
def notifs():
    N = sh('dumpsys notification --noredact', 60); o = []
    for b in N.split('NotificationRecord(')[1:]:
        if P not in b[:200]: continue
        g = lambda k: (re.search(k + r'=\w+ \((.*?)\)\r?\n', b, re.S) or [0, None])[1]; c = re.search(r'channel=(\w+)', b); o.append((c and c[1], g('android.title'), g('android.text')))
    return o
def alarmes():
    x = sh('dumpsys alarm', 60); return re.findall(r'(?:when=|origWhen )(\S+ \S+)', '\n'.join(b[:700] for b in re.split(r'\n\s+(?=RTC)', x) if P + '/.AlarmReceiver' in b[:700] or 'AlarmReceiver' in b[:700]))
def volet(nom): sh('cmd statusbar expand-notifications'); time.sleep(2.5); photo(nom); sh('cmd statusbar collapse'); time.sleep(1)
def theme_natif(): return (re.search(r'name="theme">(\w+)', sh(f'run-as {P} cat shared_prefs/kmsadhan.xml')) or [0, None])[1]
SEED = dict(mosque=dict(mode='manual', uuid=U, name='ASSOUNNA - Anderlecht'), mw=None, method=None, asr=1, alerts=dict(fajr=True, sunrise=False, dhuhr=True, asr=True, maghrib=True, isha=True), remind=True, duration=15, sound='carillon')
def semer(p): p.js("localStorage.setItem('kmsadhan_settings',%s);localStorage.setItem('kmsadhan_loc',%s);setTimeout(function(){location.reload()},50)" % (json.dumps(json.dumps(SEED)), json.dumps(json.dumps(dict(lat=50.84, lon=4.31, city='Anderlecht', cc='BE', src='manual', t=int(time.time()*1000)))))); p.w.close(); time.sleep(9); return Page()
def debut():
    dire('Android', sh('getprop ro.build.version.release').strip()); run('adb', 'root'); time.sleep(5); run('adb', 'wait-for-device')
    sh('settings put global auto_time 0; settings put global auto_time_zone 0; setprop persist.sys.timezone Europe/Brussels; am broadcast -a android.intent.action.TIMEZONE_CHANGED --es time-zone Europe/Brussels')
    sh('settings put global window_animation_scale 0; settings put global transition_animation_scale 0; settings put global animator_duration_scale 0; settings put global package_verifier_enable 0; settings put secure immersive_mode_confirmations confirmed')
    dire(run('adb', 'install', '-r', '-g', 'apk/app-debug.apk', t=300).decode().strip()); sh(f'appwidget grantbind --package {P} --user 0; appops set {P} SYSTEM_ALERT_WINDOW allow')
def tel():
    debut(); sh('wm size 1080x2340; wm density 450'); quand(2026, 12, 25, 15, 28)
    A = "WidgetSmall,20,30,344,94;WidgetLarge,20,136,344,200;WidgetSmall,20,348,168,200;WidgetCalendar,196,348,168,94;WidgetLogo,196,454,80,90;WidgetQuran,20,560,344,180"
    B = "WidgetSmall,20,30,168,94;WidgetSmall,196,30,168,94;WidgetLarge,20,136,344,200;WidgetCalendar,20,348,344,400"
    for t in TH:
        poser('widgets_' + t, A, f'--es couleur {t} --es iqama 4320,7' + (' --ez clair true' if t in ('clair', 'rubis', 'vif') else '')); poser('widgets2_' + t, B, f'--es couleur {t} --es iqama -180,7')
    poser('vide_clair', "WidgetSmall,20,30,168,94;WidgetLarge,20,136,344,200;WidgetSmall,20,348,168,200", '--es couleur clair --ez vide true')
    sh(f'pm clear {P}; pm grant {P} android.permission.POST_NOTIFICATIONS; pm grant {P} android.permission.ACCESS_FINE_LOCATION; pm grant {P} android.permission.ACCESS_COARSE_LOCATION; appops set {P} SYSTEM_ALERT_WINDOW allow')
    lancer(14); p = semer(Page()); dire(p.etat()); photo('appli_depart'); ok(theme_natif() in ('turq', None), 'au départ : couleurs actuelles')
    for t in TH[1:]:
        p.js("document.querySelector('[data-tab=settings]').click();document.querySelector('[data-act=theme]').click();document.querySelector('[data-act=\"t:%s\"]').click()" % t); time.sleep(1.5)
        if t in ('or', 'clair'): photo('choix_' + t)
        p.js("document.querySelector('[data-tab=main]').click()"); time.sleep(1.5); photo('appli_' + t); ok(theme_natif() == t, f'{t} : couleur passée aux widgets ({theme_natif()})')
    p.w.close(); sh(f'am force-stop {P}'); time.sleep(1); sh(f'am start -n {P}/.MainActivity'); time.sleep(.45); photo('demarrage_clair'); time.sleep(9); photo('appli_clair_relancee'); p = Page(); ok(p.js("document.documentElement.getAttribute('data-th')") == 'clair', 'couleur gardée après fermeture')
    # ---------- dates du calendrier ----------
    p.js("document.querySelector('[data-tab=settings]').click()"); time.sleep(1); T = p.js("[...document.querySelectorAll('.item')].map(e=>e.innerText.replace(/\\s+/g,' ')).filter(x=>/Ramadan|exemple/i.test(x)).join(' | ')"); dire('réglages :', T); ok('Ramadan' in (T or ''), 'réglage « Ramadan, Aïd et autres dates » présent')
    p.js("document.querySelector('[data-act=events]').scrollIntoView({block:'center'})"); time.sleep(1); photo('reglage_dates')
    p.js("document.querySelector('[data-act=testev]').click()"); time.sleep(2.5); dire(notifs()); ok(any(x[0] == 'evenements' and 'Exemple' in (x[1] or '') for x in notifs()), 'exemple de date'); photo('exemple'); volet('exemple_volet')
    dire('alarmes :', alarmes()); p.w.close(); sh('input keyevent 3'); time.sleep(2)
    for nom, q, w in (('veille_ramadan', (2027, 2, 7, 18, 59, 40), 'Demain : début du Ramadan'), ('matin_ramadan', (2027, 2, 8, 7, 59, 40), 'Ramadan moubarak !'), ('nuit_qadr', (2027, 3, 5, 18, 59, 40), 'Cette nuit : Laylat al-Qadr'), ('veille_aid', (2027, 3, 8, 18, 59, 40), 'Demain : Aïd al-Fitr'), ('matin_aid', (2027, 3, 9, 7, 59, 40), 'Aïd moubarak !')):
        sh('service call notification 1; logcat -c'); quand(*q); dire('alarmes :', alarmes()[:4]); time.sleep(26); N = notifs(); dire(nom, N); ok(any(x[0] == 'evenements' and x[1] == w for x in N), f'{nom} : « {w} » à l’heure'); volet(nom)
    # réglage coupé
    lancer(9); p = Page(); p.js("document.querySelector('[data-tab=settings]').click();document.querySelector('[data-act=events]').click()"); time.sleep(1); ok(p.js("KMSAdhan.settings().events") is False, 'réglage coupé'); p.w.close(); sh('input keyevent 3'); sh('service call notification 1')
    quand(2027, 5, 15, 18, 59, 40); time.sleep(26); N = notifs(); dire('coupé :', N); ok(not any(x[0] == 'evenements' for x in N), 'réglage coupé : pas de notification la veille de l’Aïd al-Adha')
    # remis, avec un calendrier décalé d'un jour ; et une prière normale
    lancer(9); p = Page(); p.js("document.querySelector('[data-tab=settings]').click();document.querySelector('[data-act=events]').click();document.querySelector('[data-tab=calendar]').click();document.querySelector('[data-k=\"adj-\"]').click()"); time.sleep(1); p.w.close(); sh('input keyevent 3'); time.sleep(4)
    quand(2027, 5, 16, 18, 59, 40); time.sleep(26); N = notifs(); dire('décalé :', N); ok(any(x[1] == 'Demain : Aïd al-Adha' for x in N), 'calendrier décalé d’un jour : la notification suit')
    lancer(9); p = Page(); e = p.js("JSON.stringify(KMSAdhan.events().slice(0,3))"); dire(e); ev = json.loads(e)[0]; p.w.close(); sh('input keyevent 3'); sh('service call notification 1'); x = dt.datetime.fromtimestamp(ev['at']/1000 - 20, ZoneInfo('Europe/Brussels')); quand(x.year, x.month, x.day, x.hour, x.minute, x.second); time.sleep(26); N = notifs(); dire('prière :', N); ok(any(x[0] == 'prieres' for x in N), 'les prières préviennent toujours')
def tv():
    debut(); dire('webview :', sh("dumpsys webviewupdate | grep -iE 'current|valid' | head -5").strip()); sh('input keyevent 3; logcat -c'); dire(sh(f'am start -W -n {P}/.MainActivity')); time.sleep(10); photo('tv_ouverture'); print(sh("logcat -d | grep -iE 'kmsdigitals|AndroidRuntime|ActivityTaskManager|WebView' | tail -60")[-9000:]); dire(sh('dumpsys activity activities | grep -m3 -E "ResumedActivity|topResumed"')); p = semer(Page()); dire(p.etat()); photo('tv_depart')
    for t in ('rubis', 'clair', 'or'):
        p.js("(function(){var s=JSON.parse(localStorage.getItem('kmsadhan_settings'));s.theme='%s';localStorage.setItem('kmsadhan_settings',JSON.stringify(s));setTimeout(function(){location.reload()},50)})()" % t); p.w.close(); time.sleep(8); p = Page(); photo('tv_' + t); ok(theme_natif() == t, f'TV {t} : couleur passée aux bannières')
        p.js("KMSAdhanNative.testEvent()"); time.sleep(2); photo('tv_banniere_date_' + t); time.sleep(16); p.js("KMSAdhanNative.testAlert('now',4)"); time.sleep(2); photo('tv_banniere_priere_' + t); time.sleep(16)
    # avec la télécommande : Réglages → Couleurs → la suivante
    for k in ('22', '22', '22', '22'): sh('input keyevent ' + k); time.sleep(.4)
    p.js("0"); dire(p.js("(document.querySelector('.tvnav .f')||{}).innerText")); 
    while p.js("(document.querySelector('.tvnav .f')||{}).innerText") != 'Réglages' and n < 40: sh('input keyevent 22'); time.sleep(.4)
    sh('input keyevent 23'); time.sleep(1.2); sh('input keyevent 20'); time.sleep(.6); dire(p.js("(document.querySelector('.item.f')||{}).innerText")); photo('tv_reglages'); sh('input keyevent 23'); time.sleep(1.2); photo('tv_couleurs'); sh('input keyevent 19'); time.sleep(.5); sh('input keyevent 23'); time.sleep(1.5); photo('tv_couleurs_apres'); dire('couleur :', theme_natif()); ok(theme_natif() == 'vif', 'télécommande : la couleur au-dessus de « Bleu royal et or » est « Turquoise vif »')
    sh('input keyevent 4'); time.sleep(1); dire(p.js("(document.querySelector('.item.f')||{}).innerText")); ok('Couleurs' in (p.js("(document.querySelector('.item.f')||{}).innerText") or ''), 'Retour : on revient aux réglages'); photo('tv_retour')
try: (tv if MODE == 'tv' else tel)()
except Exception: traceback.print_exc(file=sys.stdout); ok(False, 'essai interrompu'); photo('interrompu')
c = sh('logcat -d -b crash'); ok(P not in c, "KMS Athan n'a pas planté"); print(c[-3000:] if P in c else '')
print(sh(f'logcat -d | grep -E "RemoteViews|AppWidget" | grep -iE "error|fail|exception" | head -10'))
print(f'\n{len(bilan)} contrôles, {len([1 for c, m in bilan if not c])} à revoir'); [print(' ✗', m) for c, m in bilan if not c]
