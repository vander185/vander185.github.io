#!/bin/bash
# usage : widgets.sh <dossier>   (dans le téléphone virtuel)
O=$1; mkdir -p $O; P=com.kmsdigitals.adhan
adb install -r -g apk/app-debug.apk; adb shell appwidget grantbind --package $P --user 0
adb shell wm size 1080x2340; adb shell wm density ${DENS:-450}; sleep 3
adb shell settings put global window_animation_scale 0; adb shell settings put global transition_animation_scale 0; adb shell settings put global animator_duration_scale 0
adb shell cmd statusbar collapse; adb shell settings put secure immersive_mode_confirmations confirmed; adb logcat -c
page() { # nom, liste, options
  n=$1; l=$2; shift 2
  adb shell am force-stop $P; sleep 1
  adb shell "am start -W -n $P/.EssaiWidgets --es liste '$l' --es page_nom $n $*" > /dev/null
  for i in $(seq 1 ${MAX:-160}); do adb logcat -d -s ESSAI | grep -q "FINI $n " && break; sleep 1; done
  sleep 1; adb exec-out screencap -p > $O/$n.png
  echo "== $n"; adb logcat -d -s ESSAI AndroidRuntime | grep -v "beginning of"; adb logcat -c
}
G="WidgetSmall,20,30,168,94;WidgetSmall,196,30,168,94;WidgetSmall,20,136,344,94;WidgetLarge,20,242,344,200;WidgetSmall,20,454,168,200;WidgetCalendar,196,454,168,94;WidgetLogo,196,560,80,90;WidgetSmall,20,666,130,56"
page accueil "$G" --es mosquee "'Mosquée Al Khalil'"
page accueil_clair "$G" --es mosquee "'Mosquée Al Khalil'" --ez clair true
S="WidgetSmall,20,30,168,94;WidgetSmall,196,30,168,94;WidgetLarge,20,136,344,200;WidgetSmall,20,348,344,94;WidgetSmall,20,454,168,200;WidgetSmall,196,454,122,160;WidgetSmall,196,626,130,56;WidgetSmall,20,666,150,70"
D="WidgetLarge,20,30,290,120;WidgetLarge,20,162,344,94;WidgetLarge,20,268,344,130;WidgetLarge,20,410,344,260;WidgetSmall,20,682,250,60"
# il faut une minute ronde : les heures sont en HH:MM
ronde() { s=$(adb shell date +%S | tr -d '\r' | sed 's/^0//'); sleep $(( (62 - s) % 60 )); }
page iqama_avant "$S" --es mosquee "'ASSOUNNA - Anderlecht'" --es iqama 4320,7
page iqama_avant_tailles "$D" --es mosquee "'ASSOUNNA - Anderlecht'" --es iqama 4320,7
page iqama_attente "$S" --es mosquee "'ASSOUNNA - Anderlecht'" --es iqama -180,7
page iqama_attente_tailles "$D" --es mosquee "'ASSOUNNA - Anderlecht'" --es iqama -180,7
page iqama_jumua "$S" --es mosquee "'ASSOUNNA - Anderlecht'" --es iqama 4320,7,12:45 --ez clair true
page iqama_nuit "$S" --es mosquee "'ASSOUNNA - Anderlecht'" --es iqama -10800,7
# passages tout seuls : l'athan arrive (1 min), puis l'iqama (1 min après)
ronde; page passage_athan "$S" --es mosquee "'ASSOUNNA - Anderlecht'" --es iqama 60,1 --ei attente 75000
ronde; page passage_iqama "$S" --es mosquee "'ASSOUNNA - Anderlecht'" --es iqama 60,1 --ei attente 135000
if [ -n "$TOUT" ]; then
page calendrier "WidgetCalendar,20,30,344,420;WidgetQuran,20,464,344,200;WidgetCalendar,20,676,344,94" --es mosquee "'Mosquée Al Khalil'"
page calendrier_clair "WidgetCalendar,20,30,344,420;WidgetQuran,20,464,344,200;WidgetCalendar,20,676,344,94" --ez clair true --ei page 1
page divers "WidgetLarge,20,30,290,120;WidgetLarge,20,162,344,94;WidgetQuran,20,268,344,300;WidgetCalendar,20,580,210,200;WidgetSmall,242,580,122,160" --es mosquee "'Grande Mosquée et centre islamique et culturel de Belgique'"
T="WidgetLarge,20,30,344,200,20,20,480,130;WidgetSmall,20,240,168,94,520,20,250,70;WidgetQuran,20,345,344,200,20,160,480,150;WidgetCalendar,20,556,344,260,520,100,280,230"
page debout "$T" --ei attente 16000 --es mosquee "'Mosquée Al Khalil'"
page couche "$T" --ei attente 16000 --ez couche true --es mosquee "'Mosquée Al Khalil'"
page lourd_couche "WidgetQuran,20,20,344,740,20,20,740,320" --ei attente 16000 --ez couche true
page lourd "WidgetQuran,20,20,344,740,20,20,740,320" --ei attente 16000
page apercu "WidgetCalendar,20,30,344,362;WidgetQuran,20,410,344,163" --ei page 50
page vide "WidgetSmall,20,30,168,94;WidgetLarge,20,136,344,200;WidgetSmall,20,348,168,200" --ez vide true
fi
adb logcat -d | grep -E "FATAL|RemoteViews|AppWidget" | grep -iE "error|fail|exception|memory" | head -20
