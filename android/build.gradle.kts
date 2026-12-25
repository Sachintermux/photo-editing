plugins {
    id("com.android.application") version "8.13.2"
    id("org.jetbrains.kotlin.android") version "2.2.21"
}
val bundleWeb by tasks.registering(Sync::class) {
    from("../dist")
    exclude("assets/ort-*","assets/ort.*","sw.js","_headers")
    into(layout.buildDirectory.dir("web"))
    doFirst { check(file("../dist/index.html").exists()) { "Run npm run build first" } }
}
android {
    namespace = "com.easyphoto.printdesk"
    compileSdk = 35
    defaultConfig {
        applicationId = "com.easyphoto.printdesk"
        minSdk = 26
        targetSdk = 35
        versionCode = 1
        versionName = "1.0.0"
    }
    sourceSets["main"].assets.srcDir(bundleWeb)
}
tasks.named("preBuild") { dependsOn(bundleWeb) }
