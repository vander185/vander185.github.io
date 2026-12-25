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
  adb shell "am start -W -n $P/.EssaiWidgets --es liste '$l' $*" > /dev/null
  for i in $(seq 1 30); do adb logcat -d -s ESSAI | grep -q FINI && break; sleep 1; done
  sleep 1; adb exec-out screencap -p > $O/$n.png
  echo "== $n"; adb logcat -d -s ESSAI AndroidRuntime | grep -v "beginning of"; adb logcat -c
}
G="WidgetSmall,20,30,168,94;WidgetSmall,196,30,168,94;WidgetSmall,20,136,344,94;WidgetLarge,20,242,344,200;WidgetSmall,20,454,168,200;WidgetCalendar,196,454,168,94;WidgetLogo,196,560,80,90;WidgetSmall,20,666,130,56"
page accueil "$G" --es mosquee "'Mosquée Al Khalil'"
page accueil_clair "$G" --es mosquee "'Mosquée Al Khalil'" --ez clair true
page calendrier "WidgetCalendar,20,30,344,420;WidgetQuran,20,464,344,200;WidgetCalendar,20,676,344,94" --es mosquee "'Mosquée Al Khalil'"
page calendrier_clair "WidgetCalendar,20,30,344,420;WidgetQuran,20,464,344,200;WidgetCalendar,20,676,344,94" --ez clair true --ei page 1
page divers "WidgetLarge,20,30,290,120;WidgetLarge,20,162,344,94;WidgetQuran,20,268,344,300;WidgetCalendar,20,580,210,200;WidgetSmall,242,580,122,160" --es mosquee "'Grande Mosquée et centre islamique et culturel de Belgique'"
T="WidgetLarge,20,30,344,200,20,20,480,130;WidgetSmall,20,240,168,94,520,20,250,70;WidgetQuran,20,345,344,200,20,160,480,150;WidgetCalendar,20,556,344,260,520,100,280,230"
page debout "$T" --es mosquee "'Mosquée Al Khalil'"
adb shell settings put system accelerometer_rotation 0; adb shell settings put system user_rotation 1; sleep 4
page couche "$T" --es mosquee "'Mosquée Al Khalil'"
page lourd_couche "WidgetQuran,20,20,344,740,20,20,740,320"
adb shell settings put system user_rotation 0; sleep 4
page lourd "WidgetQuran,20,20,344,740,20,20,740,320"
page apercu "WidgetCalendar,20,30,344,362;WidgetQuran,20,410,344,163" --ei page 50
page vide "WidgetSmall,20,30,168,94;WidgetLarge,20,136,344,200;WidgetSmall,20,348,168,200" --ez vide true
adb logcat -d | grep -E "FATAL|RemoteViews|AppWidget" | grep -iE "error|fail|exception|memory" | head -20
