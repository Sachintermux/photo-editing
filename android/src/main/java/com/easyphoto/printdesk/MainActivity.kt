package com.easyphoto.printdesk

import android.Manifest
import android.app.*
import android.content.*
import android.content.pm.PackageManager
import android.net.Uri
import android.os.*
import android.print.*
import android.util.Base64
import android.view.WindowManager
import android.webkit.*
import android.widget.Toast
import java.io.*

private const val ORIGIN = "https://appassets.androidplatform.net"
private const val OPEN = 1
private const val SAVE = 2
private const val CAMERA = 3

@Suppress("DEPRECATION")
class MainActivity : Activity() {
    private lateinit var web: WebView
    private var picker: ValueCallback<Array<Uri>>? = null
    private var pending: ByteArray? = null
    private var pendingMime = "application/pdf"
    private var camera: PermissionRequest? = null

    private fun notice(s: String) = runOnUiThread {
        Toast.makeText(this,s,Toast.LENGTH_LONG).show()
    }

    override fun onCreate(state: Bundle?) {
        super.onCreate(state)
        window.addFlags(WindowManager.LayoutParams.FLAG_SECURE)
        web = WebView(this)
        setContentView(web)
        if (Build.VERSION.SDK_INT>=35) {
            web.setOnApplyWindowInsetsListener { view, insets ->
                val safe=insets.getInsets(android.view.WindowInsets.Type.systemBars() or android.view.WindowInsets.Type.displayCutout())
                view.setPadding(safe.left,safe.top,safe.right,safe.bottom)
                insets
            }
        }
        web.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            allowFileAccess = false
            allowContentAccess = false
            mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW
            setSupportMultipleWindows(false)
        }
        web.webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(view: WebView, req: WebResourceRequest) =
                req.url.toString() != "$ORIGIN/"

            override fun shouldInterceptRequest(view: WebView, req: WebResourceRequest): WebResourceResponse {
                fun reject() = WebResourceResponse("text/plain","UTF-8",404,"Missing",emptyMap(),ByteArrayInputStream(byteArrayOf()))
                if (!req.url.toString().startsWith("$ORIGIN/") || req.method != "GET") return reject()
                val file = req.url.path.orEmpty().removePrefix("/").ifEmpty { "index.html" }
                if (".." in file || '\\' in file || file.startsWith('/')) return reject()
                val mime = when(file.substringAfterLast('.')) {
                    "js","mjs" -> "application/javascript"
                    "css" -> "text/css"
                    "html" -> "text/html"
                    "wasm" -> "application/wasm"
                    "png" -> "image/png"
                    "webmanifest" -> "application/manifest+json"
                    else -> "application/octet-stream"
                }
                val headers = mapOf("Content-Security-Policy" to "default-src 'self'; connect-src 'self' blob:; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; script-src 'self' 'wasm-unsafe-eval'; worker-src 'self' blob:; frame-src 'none'; object-src 'none'; base-uri 'none'")
                return try { WebResourceResponse(mime,null,200,"OK",headers,assets.open(file)) }
                catch (_: IOException) { reject() }
            }
        }
        web.webChromeClient = object : WebChromeClient() {
            override fun onPermissionRequest(r: PermissionRequest) {
                if (r.origin.toString().trimEnd('/') != ORIGIN || r.resources.singleOrNull() != PermissionRequest.RESOURCE_VIDEO_CAPTURE || camera != null) {
                    r.deny()
                } else if (checkSelfPermission(Manifest.permission.CAMERA)==PackageManager.PERMISSION_GRANTED) {
                    r.grant(arrayOf(PermissionRequest.RESOURCE_VIDEO_CAPTURE))
                } else {
                    camera = r
                    requestPermissions(arrayOf(Manifest.permission.CAMERA),CAMERA)
                }
            }
            override fun onPermissionRequestCanceled(r:PermissionRequest) {
                if (camera===r) camera=null
            }
            override fun onShowFileChooser(view: WebView, result: ValueCallback<Array<Uri>>, params: FileChooserParams): Boolean {
                picker?.onReceiveValue(null)
                picker = result
                val types = params.acceptTypes.flatMap { it.split(",") }.map { it.trim() }.filter { it.startsWith("image/") || it=="application/pdf" }
                val intent = Intent(Intent.ACTION_OPEN_DOCUMENT).apply {
                    addCategory(Intent.CATEGORY_OPENABLE)
                    type = if ("application/pdf" in types) "*/*" else "image/*"
                    if (types.isNotEmpty()) putExtra(Intent.EXTRA_MIME_TYPES,types.toTypedArray())
                    putExtra(Intent.EXTRA_ALLOW_MULTIPLE,params.mode==FileChooserParams.MODE_OPEN_MULTIPLE)
                }
                try { startActivityForResult(intent,OPEN) }
                catch (_: ActivityNotFoundException) { picker=null; result.onReceiveValue(null); notice("File picker unavailable") }
                return true
            }
        }
        web.addJavascriptInterface(Bridge(),"ShopAndroid")
        web.loadUrl("$ORIGIN/")
    }

    override fun onRequestPermissionsResult(code:Int, permissions:Array<out String>, results:IntArray) {
        super.onRequestPermissionsResult(code,permissions,results)
        if(code==CAMERA){
            if(results.firstOrNull()==PackageManager.PERMISSION_GRANTED) camera?.grant(arrayOf(PermissionRequest.RESOURCE_VIDEO_CAPTURE))
            else camera?.deny()
            camera=null
        }
    }

    inner class Bridge {
        @JavascriptInterface fun exitApp() = runOnUiThread { finish() }
        @JavascriptInterface fun save(raw:String, encoded:String, print:Boolean) {
            if(encoded.length>32000000) { notice("Choose fewer pages"); return }
            val bytes = try { Base64.decode(encoded,Base64.DEFAULT) } catch(_:IllegalArgumentException){ notice("Invalid export"); return }
            val name = raw.substringAfterLast('/').replace(Regex("[^a-zA-Z0-9_. -]"),"_")
            val mime = when(name.substringAfterLast('.').lowercase()){
                "pdf" -> "application/pdf"
                "png" -> "image/png"
                "jpg","jpeg" -> "image/jpeg"
                "webp" -> "image/webp"
                else -> return
            }
            runOnUiThread {
                if (isFinishing || isDestroyed) return@runOnUiThread
                if(print && mime=="application/pdf"){
                    val service = getSystemService(PrintManager::class.java)
                    try { service.print(name,ReadyPdf(name,bytes),null) }
                    catch (_:Exception) { notice("Print service unavailable. Save a PDF instead.") }
                } else if(pending==null){
                    pending=bytes
                    pendingMime=mime
                    val intent=Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType(mime).putExtra(Intent.EXTRA_TITLE,name)
                    try { startActivityForResult(intent,SAVE) }
                    catch (_:ActivityNotFoundException){ pending=null; notice("File picker unavailable") }
                }
            }
        }
    }
    override fun onActivityResult(code:Int,status:Int,data:Intent?) {
        super.onActivityResult(code,status,data)
        val result = data.takeIf { status==RESULT_OK }
        if(code==OPEN) {
            val items = result?.clipData
            val uris = if(items!=null) (0 until items.itemCount).mapNotNull { items.getItemAt(it).uri } else listOfNotNull(result?.data)
            picker?.onReceiveValue(uris.filter { it.scheme=="content" }.takeIf { it.isNotEmpty() }?.toTypedArray())
            picker=null
        }
        if(code==SAVE){
            val bytes=pending
            pending=null
            val uri=result?.data
            val mime=pendingMime
            if(uri!=null && uri.scheme=="content" && bytes!=null) Thread {
                try { requireNotNull(contentResolver.openOutputStream(uri,"w")).use { it.write(bytes) }
                    runOnUiThread {
                        if(!isDestroyed && !isFinishing) {
                            AlertDialog.Builder(this).setTitle("File saved")
                                .setMessage("This copy stays in the selected folder after you clear the job.")
                                .setNegativeButton("Done",null)
                                .setPositiveButton("Share") { _,_ ->
                                    val send=Intent(Intent.ACTION_SEND).setType(mime)
                                        .putExtra(Intent.EXTRA_STREAM,uri)
                                        .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
                                    try { startActivity(Intent.createChooser(send,"Share this copy")) }
                                    catch (_:Exception){ notice("Share unavailable") }
                                }.show()
                        }
                    } }
                catch (_:Exception){ notice("Could not save. Try another folder.") }
            }.start()
        }
    }
    override fun onBackPressed() { web.evaluateJavascript("window.dispatchEvent(new Event('shopback'))",null) }
    override fun onDestroy(){
        picker?.onReceiveValue(null)
        web.removeJavascriptInterface("ShopAndroid")
        web.destroy()
        super.onDestroy()
    }
}

// The renderer already paginates the requested range. Keep the exact PDF dimensions.
private class ReadyPdf(val name:String,val bytes:ByteArray):PrintDocumentAdapter(){
    override fun onLayout(old:PrintAttributes?,new:PrintAttributes,signal:CancellationSignal,cb:LayoutResultCallback,extras:Bundle?) {
        if(signal.isCanceled) cb.onLayoutCancelled()
        else cb.onLayoutFinished(PrintDocumentInfo.Builder(name).setContentType(PrintDocumentInfo.CONTENT_TYPE_DOCUMENT).setPageCount(PrintDocumentInfo.PAGE_COUNT_UNKNOWN).build(),false)
    }
    override fun onWrite(pages:Array<out PageRange>,out:ParcelFileDescriptor,signal:CancellationSignal,cb:WriteResultCallback) {
        Thread {
            try {
                ParcelFileDescriptor.AutoCloseOutputStream(out).use { if(!signal.isCanceled)it.write(bytes) }
                if(signal.isCanceled)cb.onWriteCancelled() else cb.onWriteFinished(arrayOf(PageRange.ALL_PAGES))
            }catch (_:IOException){cb.onWriteFailed("Unable to print PDF")}
        }.start()
    }
}
