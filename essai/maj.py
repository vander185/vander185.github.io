# KMS Athan : le vrai fichier signé, installé par-dessus la version en ligne. python3 maj.py <dossier> [publiee]
import subprocess, time, re, os, sys, json, html, urllib.request, traceback, datetime as dt
import xml.etree.ElementTree as ET
from PIL import Image
import websocket
O = sys.argv[1] + '/'; PUBLIEE = 'publiee' in sys.argv; os.makedirs(O, exist_ok=True)
P, H = 'com.kmsdigitals.adhan', 'com.kmsdigitals.hote'; U = 'fe4db587-0438-400a-8dbd-82ac26b7b0f9'; bilan = []; n = 0
def run(*a, t=120):
    try: r = subprocess.run(a, capture_output=True, timeout=t); return r.stdout + (b'' if a[1:2] == ('exec-out',) else r.stderr)
    except Exception as e: return ('ERR ' + str(e)[:200]).encode()
def sh(c, t=90): return run('adb', 'shell', c, t=t).decode('utf-8', 'replace')
def dire(*a): print(time.strftime('%H:%M:%S'), *a, flush=True)
def ok(c, m): bilan.append((bool(c), m)); dire('  OK ' if c else '  ✗✗ ', m); return bool(c)
def photo(nom):
    global n
    n += 1; open('/tmp/e.png', 'wb').write(run('adb', 'exec-out', 'screencap', '-p'))
    try: i = Image.open('/tmp/e.png').convert('RGB'); i.thumbnail((760, 1650)); i.save(f'{O}{n:02d}_{nom}.jpg', quality=84); dire('photo', n, nom)
    except Exception as e: dire('photo ratée', e)
def nodes():
    for _ in range(3):
        sh('rm -f /sdcard/u.xml; uiautomator dump /sdcard/u.xml', 40); x = sh('cat /sdcard/u.xml')
        try: return list(ET.fromstring(x[x.index('<?xml'):]).iter('node'))
        except Exception: time.sleep(1)
    return []
def tape(e, w=2):
    b = list(map(int, re.findall(r'\d+', e.get('bounds')))); sh(f'input tap {(b[0]+b[2])//2} {(b[1]+b[3])//2}'); time.sleep(w)
class Page:
    def __init__(s):
        s.n = 0
        for _ in range(30):
            m = re.findall(r'@(webview_devtools_remote_\d+)', sh('cat /proc/net/unix')); pid = sh(f'pidof {P}').strip(); m = [x for x in m if x.endswith('_' + pid)]
            if m:
                run('adb', 'forward', 'tcp:9333', 'localabstract:' + m[-1])
                try:
                    L = [x for x in json.load(urllib.request.urlopen('http://localhost:9333/json', timeout=5)) if x.get('type', 'page') == 'page']
                    if L: s.w = websocket.create_connection(L[0]['webSocketDebuggerUrl'], timeout=40, suppress_origin=True); return
                except Exception as e: dire('attente du navigateur', str(e)[:80])
            time.sleep(1.5)
        raise Exception('navigateur intégré introuvable')
    def js(s, c):
        s.n += 1; i = s.n; s.w.send(json.dumps(dict(id=i, method='Runtime.evaluate', params=dict(expression=c, returnByValue=True, awaitPromise=True))))
        while True:
            r = json.loads(s.w.recv())
            if r.get('id') == i: return r.get('result', {}).get('result', {}).get('value')
    def etat(s): return json.loads(s.js("""JSON.stringify({v:KMSAdhan.version,source:KMSBoot.source,shell:KMSBoot.shell,attente:KMSBoot.pending,mosquee:(KMSAdhan.settings().mosque||{}).name,carte:(document.querySelector('.nx,.next')||{}).innerText,fenetre:(document.querySelector('[role=dialog]')||{}).innerText,code:KMSAdhanNative.versionCode(),iq:[].map.call(document.querySelectorAll('.pr .iq'),function(e){return e.textContent})})""") or '{}')
def lancer(w=12): sh(f'am force-stop {P}'); sh(f'am start -n {P}/.MainActivity'); time.sleep(w)
def journal(): return sh('logcat -d -s ESSAI')
def hote(nom, liste=None, w=6000, reste=False, *opt):
    """pose des widgets neufs (liste) ou relit ceux qui sont déjà posés (reste=True)"""
    sh('logcat -c')
    if not reste: sh(f'am force-stop {H}'); time.sleep(1)
    sh(f"am start -n {H}/.Hote " + (f"--es liste '{liste}' " if liste else '') + f"--es page_nom {nom} --ei attente {w} " + ' '.join(opt))
    for _ in range(120):
        j = journal()
        if f'FINI {nom}' in j: break
        time.sleep(1)
    else: ok(False, f'{nom} : les widgets ne répondent pas'); dire(j[-1500:])
    time.sleep(1); photo(nom); W = re.findall(r'WIDGET (\S+ : .*)', j); C = [c.strip() for c in re.findall(r'COUPE (.*)', j)]
    dire(nom, '|', sh('date').strip()); [print('     ', x.strip()[:260]) for x in W]
    ok(not C, f'{nom} : aucun texte coupé' + (f' → {C[:6]}' if C else '')); return W
S = "WidgetSmall,20,30,168,94;WidgetSmall,196,30,168,94;WidgetLarge,20,136,344,200;WidgetSmall,20,348,344,94;WidgetSmall,20,454,168,200;WidgetSmall,196,454,122,160;WidgetSmall,196,626,130,56;WidgetSmall,20,666,150,70"
D = "WidgetLarge,20,30,290,120;WidgetLarge,20,162,344,94;WidgetLarge,20,268,344,130;WidgetLarge,20,410,344,260;WidgetSmall,20,682,250,60"
G = "WidgetSmall,20,30,168,94;WidgetLarge,20,136,344,200;WidgetSmall,196,30,168,94;WidgetCalendar,20,348,344,200;WidgetQuran,20,560,344,150;WidgetLogo,20,722,80,80"
def heure(h, m, s=0):
    d = dt.datetime(2026, 12, 25, h, m, s) - dt.timedelta(hours=1); sh('date -u ' + d.strftime('%m%d%H%M%Y.%S')); time.sleep(4); dire('heure réglée :', sh('date').strip())
def cfg():
    x = sh(f'cat /data/data/{P}/shared_prefs/kmsadhan.xml'); m = re.search(r'<string name="cfg">(.*?)</string>', x, re.S); return json.loads(html.unescape(m[1])) if m else {}
def version(): return ' '.join(sh(f'dumpsys package {P} | grep -E "versionName|versionCode"').split())
def parcours():
    dire('Android', sh('getprop ro.build.version.release').strip(), sh('getprop ro.build.type').strip()); run('adb', 'root'); time.sleep(5); run('adb', 'wait-for-device'); dire('compte :', sh('id -un').strip())
    sh('settings put global auto_time 0; settings put global auto_time_zone 0; setprop persist.sys.timezone Europe/Brussels; am broadcast -a android.intent.action.TIMEZONE_CHANGED --es time-zone Europe/Brussels')
    sh('settings put global window_animation_scale 0; settings put global transition_animation_scale 0; settings put global animator_duration_scale 0; settings put global package_verifier_enable 0; settings put secure immersive_mode_confirmations confirmed; settings put system screen_off_timeout 1800000')
    sh('wm size 1080x2340; wm density 450'); dire('heure :', sh('date').strip())
    # 1. la version en ligne aujourd'hui, avec la mosquée de l'utilisateur
    dire(run('adb', 'install', '-r', '-g', 'apk/ancienne.apk', t=300).decode().strip()); dire(run('adb', 'install', '-r', 'apk/hote.apk', t=300).decode().strip()); sh(f'appwidget grantbind --package {H} --user 0'); sh(f'appops set {P} REQUEST_INSTALL_PACKAGES allow')
    lancer(14); p = Page(); dire('ancienne :', p.etat())
    r = dict(mosque=dict(mode='manual', uuid=U, name='ASSOUNNA - Anderlecht'), mw=None, method=None, asr=1, alerts=dict(fajr=True, sunrise=False, dhuhr=True, asr=True, maghrib=True, isha=True), remind=True, duration=15, sound='carillon')
    p.js("localStorage.setItem('kmsadhan_settings',%s);localStorage.setItem('kmsadhan_loc',%s);localStorage.removeItem('kmsadhan_mcal');localStorage.removeItem('kmsa_apk_ask');setTimeout(function(){location.reload()},50)" % (json.dumps(json.dumps(r)), json.dumps(json.dumps(dict(lat=50.84, lon=4.31, city='Anderlecht', cc='BE', src='manual'))))); p.w.close(); time.sleep(20)
    p = Page(); e = p.etat(); dire(e); photo('ancienne'); ok(e.get('mosquee') == 'ASSOUNNA - Anderlecht', 'version en ligne : mosquée ASSOUNNA'); ok(e.get('code') == 26, f"version en ligne : code {e.get('code')}")
    if PUBLIEE:  # 2b. la mise à jour depuis l'appli elle-même, avec les vrais fichiers en ligne
        ok('1.9.18' in (e.get('fenetre') or ''), f"l'appli propose la nouvelle version : « {(e.get('fenetre') or '')[:140]} »")
        p.w.close(); hote('avant', S); sh(f'am start -n {P}/.MainActivity'); time.sleep(4); p = Page(); e = p.etat(); dire(e); photo('proposition')
        p.js("document.querySelector('[role=dialog] [data-y]').click()"); fin = time.time() + 240; vu = False
        while time.time() < fin and 'versionName=1.9.18' not in version():
            N = nodes(); T = [x.get('text') for x in N if x.get('text')]; b = next((x for m in ('Update', 'Mettre à jour', 'Install', 'Installer', 'Continue', 'Continuer', 'Install anyway', 'More details') for x in N if (x.get('text') or '').strip().lower() == m.lower()), None)
            if b is not None:
                if not vu: photo('installateur'); vu = True
                dire('installateur :', T[:6]); tape(b, 4)
            time.sleep(2)
        ok('versionName=1.9.18' in version(), 'mise à jour depuis l’appli : ' + version()); time.sleep(4); photo('apres_installateur')
        sh(f'am start -n {H}/.Hote --es page_nom devant --ei attente 100'); time.sleep(8); W = hote('apres', reste=True, w=1500); ok(len(W) == 8 and all('Iqama' in w for w in W if 'WidgetLarge' in w), 'widgets : l’iqama apparaît sans rouvrir l’appli')
    else:
        p.w.close(); dire('réglages natifs :', list(cfg().get('settings', {}))); lancer(12); p = Page(); e = p.etat(); dire(e); ok(e.get('v') == '1.9.17' and e.get('source') == 'remote', f"mise à jour en ligne reçue : {e.get('v')} {e.get('source')}"); p.w.close(); photo('en_ligne')
        c = cfg().get('settings', {}); q = c.get('miq'); ok(bool(q), 'les heures d’iqama sont passées aux widgets')
        hote('avant', S)
        # 2. le fichier signé par-dessus, sans rouvrir l'appli : les widgets déjà posés changent tout seuls
        x = run('adb', 'install', '-r', 'apk/nouvelle.apk', t=300).decode().strip(); dire(x); ok('Success' in x, 'installé par-dessus : ' + version()); time.sleep(12)
        W = hote('apres', reste=True, w=1500); ok(len(W) == 8 and all('Iqama' in w for w in W if 'WidgetLarge' in w), 'widgets : l’iqama apparaît sans rouvrir l’appli')
    # 3. l'appli elle-même
    sh('input keyevent 3'); lancer(12); p = Page(); e = p.etat(); dire(e); photo('nouvelle'); ok(e.get('v') == '1.9.18' and e.get('source') == 'local' and e.get('code') == 27, f"appli : {e.get('v')} {e.get('source')} code {e.get('code')}"); ok(e.get('mosquee') == 'ASSOUNNA - Anderlecht', 'mosquée gardée'); ok(not e.get('fenetre'), 'aucune fenêtre de mise à jour en trop'); p.w.close()
    c = cfg()['settings']; h = c['mcal'][11]['25']; iq = c['miq'][11]['25']; dire('ASSOUNNA 25/12 :', h, iq, c.get('mju')); mg = list(map(int, h[4].split(':'))); dl = int(iq[3]) if str(iq[3]).startswith('+') else 7
    # 4. les widgets à plusieurs heures de la journée
    heure(15, 30); W = hote('aprem_tailles_1', S); ok(any('dans 1:' in w or 'dans 01:' in w or 'dans' in w for w in W) and any('Iqama' in w for w in W), 'après-midi : Maghrib et son iqama'); hote('aprem_tailles_2', D); hote('tous', G, 9000)
    # 5. l'athan arrive : les widgets passent tout seuls à « Iqama dans », puis à la prière suivante
    a = dt.datetime(2026, 12, 25, *mg); x = a - dt.timedelta(seconds=40); heure(x.hour, x.minute, x.second); hote('passage_avant', S, 3000); time.sleep(45); W = hote('passage_athan', reste=True, w=1500)
    ok(all('Iqama dans' in w for w in W if 'WidgetSmall' in w), 'Maghrib arrivé : « Iqama dans » tout seul'); N = sh('dumpsys notification --noredact', 60); dire('notification :', re.findall(r'(?:android\.(?:title|text|bigText))=\w+ \((.*?)\)\r?\n', N)[:8], re.findall(r'Iqama à[^\r\n]{0,40}', N)[:3]); photo('alerte')
    hote('attente_tailles', D); y = a + dt.timedelta(minutes=dl, seconds=-25); heure(y.hour, y.minute, y.second); hote('iqama_avant', S, 3000); time.sleep(35); W = hote('passage_iqama', reste=True, w=1500); ok(all('Isha' in w for w in W if 'WidgetSmall' in w), 'iqama passée : Isha tout seul')
    heure(23, 10); W = hote('nuit', S); ok(any('Fajr' in w for w in W), 'la nuit : Fajr de demain')
try: parcours()
except Exception: traceback.print_exc(file=sys.stdout); ok(False, 'essai interrompu'); photo('interrompu')
c = sh('logcat -d -b crash'); ok(P not in c, "KMS Athan n'a pas planté"); print(c[-3000:] if P in c else '')
print(sh(f'logcat -d | grep -E "RemoteViews|AppWidget" | grep -iE "error|fail|exception" | head -10'))
print(f'\n{len(bilan)} contrôles, {len([1 for c, m in bilan if not c])} à revoir'); [print(' ✗', m) for c, m in bilan if not c]
