-keepattributes JavascriptInterface
# Readable code lines in crash reports (the Crashlytics plugin uploads the mapping file)
-keepattributes SourceFile,LineNumberTable
-keepclassmembers class in.divyajyoti.panchang.MainActivity$* {
    @android.webkit.JavascriptInterface <methods>;
}
