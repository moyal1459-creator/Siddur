mkdir -p screens
P=com.siddur.edothamizrach
again() { for i in 1 2 3 4 5 6; do timeout 60 "$@" && return 0; sleep 5; done; return 1; }
shot() { timeout 25 adb shell screencap -p /sdcard/s.png && timeout 25 adb pull /sdcard/s.png screens/$1.png || echo "no picture $1"; }
timeout 20 adb shell settings put global hide_error_dialogs 1
sleep 30
again adb install -r android/app/build/outputs/apk/debug/app-debug.apk
again adb shell pm grant $P android.permission.POST_NOTIFICATIONS
again adb shell am start -W -n $P/.MainActivity
sleep 25; shot 1-open
PID=$(again adb shell pidof $P | tr -d '\r'); echo "pid $PID"
again adb forward tcp:9222 localabstract:webview_devtools_remote_$PID
npm i --no-save --silent ws@8.18.0
R=0; timeout 200 node android/check.js || R=1
timeout 20 adb shell cmd statusbar expand-notifications; sleep 4; shot 2-reminders; timeout 20 adb shell cmd statusbar collapse
again adb shell am start -W -n $P/.MainActivity --es go moon; sleep 6; shot 3-moon
# the siddur with no internet
timeout 20 adb shell am force-stop $P; timeout 20 adb shell cmd connectivity airplane-mode enable; sleep 4
again adb shell am start -W -n $P/.MainActivity; sleep 15; shot 4-offline
again adb install -r android/app/build/outputs/apk/debug/app-debug.apk; sleep 5
timeout 20 adb logcat -d | grep -E "AndroidRuntime|Uncaught" | tail -20
exit $R
