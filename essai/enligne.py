# L'appli publiée (1.9.18) reçoit-elle les couleurs depuis le vrai site ? python3 enligne.py <dossier> <tel|tv>
import sys, urllib.request; MODE = sys.argv[2]
s = open('essai/couleurs.py', encoding='utf-8').read(); i = s.index('def debut():'); exec(s[:i])
urllib.request.urlretrieve('https://vander185.github.io/adhan.apk', '/tmp/ligne.apk'); m = json.load(urllib.request.urlopen('https://vander185.github.io/kms/adhan/manifest.json')); dire('manifeste en ligne :', m)
b = json.load(urllib.request.urlopen('https://vander185.github.io/kms/adhan/' + m['file'])); ok(b['v'] == '1.9.19' and len(b['js']) == 220079 and len(b['css']) == 40711, f"fichier en ligne complet : {b['v']} {len(b['js'])} {len(b['css'])}")
def th(): return p.js("document.documentElement.getAttribute('data-th')")
try:
    dire('Android', sh('getprop ro.build.version.release').strip()); run('adb', 'root'); time.sleep(5); run('adb', 'wait-for-device'); sh('setprop persist.sys.timezone Europe/Brussels; am broadcast -a android.intent.action.TIMEZONE_CHANGED --es time-zone Europe/Brussels; settings put global window_animation_scale 0; settings put global transition_animation_scale 0; settings put secure immersive_mode_confirmations confirmed')
    if MODE == 'tel': sh('wm size 1080x2340; wm density 450')
    dire(run('adb', 'install', '-r', '-g', '/tmp/ligne.apk', t=300).decode().strip(), version()); sh(f'appops set {P} SYSTEM_ALERT_WINDOW allow; input keyevent 3'); time.sleep(20)
    lancer(14); p = semer(Page()); e = p.etat(); dire(e); ok(e.get('v') in ('1.9.18', '1.9.19') and e.get('code') == 27, f"appli installée : {e.get('v')} {e.get('source')} code {e.get('code')}"); photo('avant')
    for _ in range(40):
        e = p.etat()
        if e.get('attente') == '1.9.19' or e.get('v') == '1.9.19': break
        time.sleep(1.5)
    dire(e); p.w.close(); lancer(12); p = Page(); e = p.etat(); dire(e); ok(e.get('v') == '1.9.19' and e.get('source') == 'remote', f"mise à jour reçue : {e.get('v')} {e.get('source')}"); ok('ASSOUNNA' in (e.get('mosquee') or ''), 'mosquée gardée : ' + str(e.get('mosquee'))); photo('recue')
    p.js("(document.querySelector('[data-act=settings]')||document.querySelector('[data-tab=settings]')).click()"); time.sleep(1); photo('reglages'); p.js("document.querySelector('[data-act=theme]').click()"); time.sleep(1); photo('couleurs')
    for t in ('or', 'rubis', 'vif'):
        p.js("document.querySelector('[data-act=\"t:%s\"]').click()" % t); time.sleep(1); ok(th() == t, f'couleur {t}')
        if MODE == 'tel': p.js("document.querySelector('[data-tab=main]').click()"); time.sleep(1.2); photo('appli_' + t); p.js("document.querySelector('[data-tab=settings]').click();document.querySelector('[data-act=theme]').click()"); time.sleep(.6)
    p.w.close(); lancer(10); p = Page(); ok(th() == 'vif', 'couleur gardée après fermeture'); photo('rouverte')
except Exception: traceback.print_exc(file=sys.stdout); ok(False, 'essai interrompu'); photo('interrompu')
c = sh('logcat -d -b crash'); ok(P not in c, "KMS Athan n'a pas planté")
print(f'\n{len(bilan)} contrôles, {len([1 for c, m in bilan if not c])} à revoir'); [print(' ✗', m) for c, m in bilan if not c]
