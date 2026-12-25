# KMS Athan : la mise à jour 1.9.20 faite depuis l'appli elle-même, avec les vrais fichiers en ligne. python3 publie20.py <dossier>
import sys, hashlib
s = open('essai/couleurs20.py', encoding='utf-8').read(); exec(s[:s.index('\ndef parcours():')])
def lire(u): return urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'essai-kms'}), timeout=60).read()
def parcours():
    B = 'https://vander185.github.io/'; attendu = hashlib.sha256(open('apk/nouvelle.apk', 'rb').read()).hexdigest(); t0 = time.time()
    while True:
        m = json.loads(lire(B + f'kms/adhan/manifest.json?t={time.time()}')); h = hashlib.sha256(lire(B + 'adhan.apk')).hexdigest()
        if (m['version'], m['apk']['code'], h) == ('1.9.20', 28, attendu) or time.time() - t0 > 420: break
        time.sleep(15)
    dire('manifeste en ligne :', m, '| attente', round(time.time() - t0), 's'); ok(m['version'] == '1.9.20' and m['apk']['code'] == 28, 'manifeste en ligne 1.9.20'); ok(h == attendu, 'fichier à installer en ligne = fichier essayé ' + h[:12]); b = json.loads(lire(B + 'kms/adhan/' + m['file'])); ok((b['v'], len(b['js']), len(b['css'])) == ('1.9.20', 220079, 40711), f"fichier de mise à jour complet : {b['v']} {len(b['js'])} {len(b['css'])}")
    dire('Android', sh('getprop ro.build.version.release').strip()); run('adb', 'root'); time.sleep(5); run('adb', 'wait-for-device')
    sh('settings put global auto_time_zone 0; setprop persist.sys.timezone Europe/Brussels; am broadcast -a android.intent.action.TIMEZONE_CHANGED --es time-zone Europe/Brussels')
    sh('settings put global window_animation_scale 0; settings put global transition_animation_scale 0; settings put global animator_duration_scale 0; settings put global package_verifier_enable 0; settings put secure immersive_mode_confirmations confirmed; settings put system screen_off_timeout 1800000; wm size 1080x2340; wm density 450')
    dire(run('adb', 'install', '-r', '-g', 'apk/ancienne.apk', t=300).decode().strip(), version()); dire(run('adb', 'install', '-r', 'apk/hote.apk', t=300).decode().strip()); sh(f'appwidget grantbind --package {H} --user 0'); sh(f'appops set {P} REQUEST_INSTALL_PACKAGES allow')
    lancer(16); p = Page(); r = dict(mosque=dict(mode='manual', uuid=U, name='ASSOUNNA - Anderlecht'), mw=None, method=None, asr=1, alerts=dict(fajr=True, sunrise=False, dhuhr=True, asr=True, maghrib=True, isha=True), remind=True, duration=15, sound='carillon')
    p.js("localStorage.setItem('kmsadhan_settings',%s);localStorage.setItem('kmsadhan_loc',%s);localStorage.removeItem('kmsa_apk_ask');setTimeout(function(){location.reload()},50)" % (json.dumps(json.dumps(r)), json.dumps(json.dumps(dict(lat=50.84, lon=4.31, city='Anderlecht', cc='BE', src='manual', t=int(time.time()*1000)))))); p.w.close(); time.sleep(14); lancer(12); p = Page(); e = p.etat(); dire(e); photo('proposition'); ok(e.get('v') == '1.9.20' and e.get('source') == 'remote' and e.get('code') == 27, f"ancienne appli, mise à jour en ligne reçue : {e.get('v')} {e.get('source')} code {e.get('code')}"); dire('fenêtre :', e.get('fenetre'))
    p.js("(function(){var n=document.querySelector('[role=dialog] [data-n]');n&&n.click();document.querySelector('[data-tab=settings]').click();document.querySelector('[data-act=theme]').click();document.querySelector('[data-act=\"t:violet\"]').click();document.querySelector('[data-tab=settings]').click()})()"); time.sleep(2); photo('reglages'); p.w.close(); hote('avant', G2, 8000)
    sh(f'am start -n {P}/.MainActivity'); time.sleep(5); p = Page(); dire('ligne :', p.js("(document.querySelector('[data-act=update]')||{}).innerText")); p.js("document.querySelector('[data-act=update]').click()"); time.sleep(3); photo('telechargement'); fin = time.time() + 240; vu = False
    while time.time() < fin and 'versionName=1.9.20' not in version():
        N = nodes(); T = [x.get('text') for x in N if x.get('text')]; b = next((x for m in ('Update', 'Mettre à jour', 'Install', 'Installer', 'Continue', 'Continuer', 'Install anyway', 'More details') for x in N if (x.get('text') or '').strip().lower() == m.lower() and P not in (x.get('package') or '')), None)
        if b is not None:
            if not vu: photo('installateur'); vu = True
            dire('installateur :', T[:6]); tape(b, 4)
        time.sleep(2)
    ok('versionName=1.9.20' in version() and 'versionCode=28' in version(), 'installée depuis l’appli : ' + version()); time.sleep(6); photo('apres_installateur')
    f = re.search(r'package:(\S+)', sh(f'pm path {P}'))[1]; run('adb', 'pull', f, '/tmp/recu.apk'); ok(hashlib.sha256(open('/tmp/recu.apk', 'rb').read()).hexdigest() == attendu, 'le fichier installé est exactement le bon')
    sh(f'am start -n {H}/.Hote --es page_nom devant --ei attente 100'); time.sleep(8); hote('apres', reste=True, w=1500)
    sh('input keyevent 3'); lancer(12); p = Page(); e = p.etat(); dire(e); photo('nouvelle'); ok(e.get('v') == '1.9.20' and e.get('source') == 'local' and e.get('code') == 28, f"appli : {e.get('v')} {e.get('source')} code {e.get('code')}"); ok('ASSOUNNA' in (e.get('mosquee') or ''), 'mosquée gardée'); ok(p.js("document.documentElement.getAttribute('data-th')") == 'violet', 'couleur gardée'); ok(not e.get('fenetre'), 'aucune fenêtre de mise à jour en trop')
    p.js("document.querySelector('[data-tab=settings]').click()"); time.sleep(1); dire(p.js("(document.querySelector('[data-act=update]')||{}).innerText")); sh('service call notification 1'); p.js("document.querySelector('[data-act=testev]').click()"); time.sleep(2); N = notifs(); dire(N); ok(any(x[0] == 'evenements' for x in N), 'exemple de date'); p.js("document.querySelector('[data-act=events]').scrollIntoView({block:'center'})"); time.sleep(1); photo('reglage_dates')
try: parcours()
except Exception: traceback.print_exc(file=sys.stdout); ok(False, 'essai interrompu'); photo('interrompu')
c = sh('logcat -d -b crash'); ok(P not in c, "KMS Athan n'a pas planté"); print(c[-3000:] if P in c else '')
print(f'\n{len(bilan)} contrôles, {len([1 for c, m in bilan if not c])} à revoir'); [print(' ✗', m) for c, m in bilan if not c]
