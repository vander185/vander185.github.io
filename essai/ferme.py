# Pourquoi l'appli se referme-t-elle ? python3 ferme.py <dossier>
import sys; sys.argv.append('non')
s = open('essai/maj.py', encoding='utf-8').read(); exec(s[:s.index('try: parcours()')])
def logs(titre, t0):
    print('---', titre); print(sh(f"logcat -d -b events -T '{t0}' | grep -E 'am_kill|am_proc_died|am_proc_start|am_crash|am_low|wm_finish|wm_destroy|am_wtf|killinfo' | tail -25")[-3500:])
    print(sh(f"logcat -d -T '{t0}' | grep -aiE 'chromium|cr_|render process|lowmemorykiller|lmkd|has died|killing|webview|kmsdigitals|libc  :|DEBUG' | grep -v ' V ' | tail -45")[-6500:])
def essai(nom, apk, h=None, seed=True):
    dire('=====', nom); run('adb', 'uninstall', P); dire(run('adb', 'install', '-r', '-g', apk, t=300).decode().strip())
    if h: heure(*h)
    t0 = sh("date '+%m-%d %H:%M:%S.000'").strip(); lancer(14)
    try:
        p = Page(); dire('ouverte :', p.etat().get('v'))
        if seed:
            r = dict(mosque=dict(mode='manual', uuid=U, name='ASSOUNNA - Anderlecht'), mw=None, method=None, asr=1, alerts=dict(fajr=True, sunrise=False, dhuhr=True, asr=True, maghrib=True, isha=True), remind=True, duration=15, sound='carillon')
            p.js("localStorage.setItem('kmsadhan_settings',%s);localStorage.setItem('kmsadhan_loc',%s);setTimeout(function(){location.reload()},50)" % (json.dumps(json.dumps(r)), json.dumps(json.dumps(dict(lat=50.84, lon=4.31, city='Anderlecht', cc='BE', src='manual')))))
        p.w.close()
    except Exception as e: dire('page :', e)
    pid = sh(f'pidof {P}').strip(); mort = None
    for i in range(40):
        q = sh(f'pidof {P}').strip()
        if q != pid: mort = i; break
        time.sleep(1)
    dire(nom, ': pid', pid, '| morte après', mort, 's |', sh('free -m | head -3').strip().replace('\n', ' / ')); ok(mort is None, f'{nom} : l’appli reste ouverte'); photo(re.sub(r'\W+', '_', nom))
    logs(nom, t0)
run('adb', 'root'); time.sleep(5); run('adb', 'wait-for-device'); sh('settings put global auto_time 0; settings put global auto_time_zone 0; setprop persist.sys.timezone Europe/Brussels; am broadcast -a android.intent.action.TIMEZONE_CHANGED --es time-zone Europe/Brussels')
sh('wm size 1080x2340; wm density 450; settings put global package_verifier_enable 0'); dire('Android', sh('getprop ro.build.version.release').strip(), sh("dumpsys webviewupdate | grep -i 'current webview'").strip())
for a in (('ancienne 16h44', 'apk/ancienne.apk', (16, 44)), ('ancienne 15h30', 'apk/ancienne.apk', (15, 30)), ('nouvelle 16h44', 'apk/nouvelle.apk', (16, 44)), ('nouvelle 15h30', 'apk/nouvelle.apk', (15, 30)), ('nouvelle sans mosquée', 'apk/nouvelle.apk', (15, 30), False)):
    try: essai(*a)
    except Exception: traceback.print_exc(file=sys.stdout)
print(f'\n{len(bilan)} contrôles, {len([1 for c, m in bilan if not c])} à revoir'); [print(' ✗', m) for c, m in bilan if not c]
