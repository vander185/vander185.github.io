# L'appli reste-t-elle ouverte sur une TV Android 14 virtuelle ? version en ligne (1.9.18) puis nouvelle
import sys, urllib.request
s = open('essai/maj.py', encoding='utf-8').read(); exec(s[:s.index('def parcours():')])
urllib.request.urlretrieve('https://vander185.github.io/adhan.apk', '/tmp/ligne.apk')
def devant(): return P in sh("dumpsys activity activities | grep -m2 -E 'ResumedActivity|topResumed'")
for tour in (1, 2):
    for nom, apk in (('en ligne', '/tmp/ligne.apk'), ('nouvelle', 'apk/app-debug.apk')):
        run('adb', 'uninstall', P); dire(nom, run('adb', 'install', '-r', '-g', apk, t=300).decode().strip()[-20:], version()); sh(f'appops set {P} SYSTEM_ALERT_WINDOW allow; input keyevent 3; logcat -c'); sh(f'am start -W -n {P}/.MainActivity')
        mort = None
        for i in range(25):
            if not devant(): mort = i; break
            time.sleep(1)
        photo(f'{nom}_{tour}'.replace(' ', '_')); dire('tour', tour, nom, ': reste ouverte' if mort is None else f': partie après {mort} s')
        print(sh("logcat -d -b crash | tail -25")[-1500:]); print(sh("logcat -d -b events | grep -E 'am_proc_died|am_kill|am_crash|wm_finish' | grep -i kms | tail -5")[-800:]); print(sh("logcat -d | grep -iE 'Fatal signal|libc    :|tombstone|beginning of crash|SIGSEGV|GpuProcess|gpu' | tail -12")[-2500:])
