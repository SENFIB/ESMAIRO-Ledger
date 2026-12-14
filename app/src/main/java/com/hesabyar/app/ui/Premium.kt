package com.hesabyar.app.ui

import android.content.Context
import android.provider.Settings
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalClipboardManager
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL
import java.security.MessageDigest
import java.security.SecureRandom
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

// ==================== سرور کلودفلر ====================
// آدرس ورکر جدید — هنگام تحویل با آدرس واقعی پر می‌شود
private const val SERVER = "https://esmairo-admin-ledger.pocof5-2302.workers.dev"

private fun prefs(ctx: Context) = ctx.getSharedPreferences("hesabyar_prefs", Context.MODE_PRIVATE)

private fun hexOf(b: ByteArray): String = b.joinToString("") { "%02x".format(it) }

private fun deviceId(ctx: Context): String {
    val raw = Settings.Secure.getString(ctx.contentResolver, Settings.Secure.ANDROID_ID) ?: "esmairo"
    return hexOf(MessageDigest.getInstance("SHA-256").digest(raw.toByteArray(Charsets.UTF_8)))
}

internal fun post(path: String, body: JSONObject?, token: String?, dev: String? = null): JSONObject? = try {
    val c = URL(SERVER + path).openConnection() as HttpURLConnection
    c.requestMethod = "POST"
    c.connectTimeout = 15000
    c.readTimeout = 25000
    c.doOutput = true
    c.setRequestProperty("Content-Type", "application/json; charset=utf-8")
    if (!token.isNullOrBlank()) c.setRequestProperty("Authorization", "Bearer $token")
    if (!dev.isNullOrBlank()) c.setRequestProperty("x-sen-dev", dev)
    c.outputStream.use { it.write((body ?: JSONObject()).toString().toByteArray(Charsets.UTF_8)) }
    val ok = c.responseCode in 200..299
    val stream = if (ok) c.inputStream else c.errorStream
    val text = stream?.readBytes()?.toString(Charsets.UTF_8) ?: ""
    c.disconnect()
    if (text.isBlank()) JSONObject() else JSONObject(text)
} catch (_: Exception) {
    null
}

internal object Account {
    fun token(ctx: Context): String? = prefs(ctx).getString("led_token", null)
    fun user(ctx: Context): String = prefs(ctx).getString("led_user", "") ?: ""
    fun save(ctx: Context, u: String, t: String) {
        prefs(ctx).edit().putString("led_user", u).putString("led_token", t).apply()
    }

    fun clear(ctx: Context) {
        prefs(ctx).edit().remove("led_user").remove("led_token").apply()
    }

    /** حساب بی‌صدا: اگر نیست می‌سازد، اگر هست وارد می‌شود — توکن برمی‌گرداند یا null */
    fun ensure(ctx: Context): String? {
        token(ctx)?.let { return it }
        val dev = deviceId(ctx)
        val rnd = SecureRandom()
        val u = "es" + hexOf(ByteArray(4).also(rnd::nextBytes))
        val p = hexOf(ByteArray(6).also(rnd::nextBytes))
        val body = JSONObject().put("username", u).put("password", p)
        var r = post("/api/register", body, null, dev)
        if (r == null) return null
        if (r.has("err") && r.optString("err") == "taken") r = post("/api/login", body, null, dev)
        if (r == null || r.optInt("ok") != 1) return null
        val tok = r.optString("token")
        if (tok.isBlank()) return null
        save(ctx, u, tok)
        return tok
    }
}

private data class Plan(val m: Int, val usdt: Double, val days: Int, val irt: Long)

// ==================== پیام‌های خطا/موفقیت (کلیدی — در ترکیب به tr ترجمه می‌شود) ====================

private fun msgOf(key: String, fa: Boolean): String = when (key) {
    "sent" -> if (fa) "ارسال شد ✓ — پس از بررسی، اشتراک فعال می‌شود"
    else "Sent ✓ — your subscription will be activated after review"
    "sent_fb" -> if (fa) "بازخورد ارسال شد ✓" else "Feedback sent ✓"
    "rate_sub" -> if (fa) "هر ۲۴ ساعت فقط یک درخواست خرید می‌توانید بفرستید"
    else "Only one purchase request per 24 hours"
    "rate_fb" -> if (fa) "تعداد درخواست‌ها زیاد بود؛ کمی بعد دوباره تلاش کنید"
    else "Too many requests — try again later"
    "send_fail" -> if (fa) "ارسال ناموفق بود؛ بعداً تلاش کنید" else "Send failed — try again later"
    "bad_email" -> if (fa) "ایمیل معتبر نیست" else "Invalid email address"
    "offline" -> if (fa) "اتصال برقرار نشد" else "No connection"
    "paid" -> if (fa) "پرداخت تأیید شد — اشتراک فعال شد ✓" else "Payment confirmed — subscription active ✓"
    "wait" -> if (fa) "در انتظار پرداخت..." else "Waiting for payment..."
    "order_fail" -> if (fa) "ساخت سفارش ناموفق بود؛ دوباره تلاش کنید" else "Could not create order — retry"
    else -> ""
}

// ==================== صفحه اشتراک ====================

@Composable
fun PremiumPage() {
    val ctx = LocalContext.current
    val fa = currentLang() == "fa"
    var loading by remember { mutableStateOf(true) }
    var active by remember { mutableStateOf(false) }
    var trial by remember { mutableStateOf(false) }
    var expText by remember { mutableStateOf("") }
    var plans by remember { mutableStateOf<List<Plan>>(emptyList()) }
    var usdtAddr by remember { mutableStateOf("") }
    var msgKey by remember { mutableStateOf("") }
    var buyPlan by remember { mutableStateOf<Plan?>(null) }
    val scope = rememberCoroutineScope()

    suspend fun refresh(token: String) {
        val me = withContext(Dispatchers.IO) { post("/api/me", JSONObject(), token) }
        if (me == null) {
            msgKey = "offline"; return
        }
        if (me.optInt("ok") != 1) {
            Account.clear(ctx)
            return
        }
        val u = me.optJSONObject("user") ?: return
        active = u.optBoolean("active")
        trial = u.optBoolean("trial")
        val exp = u.optLong("exp")
        expText = if (exp > 0) SimpleDateFormat("yyyy/MM/dd", Locale.US).format(Date(exp)) else ""
    }

    LaunchedEffect(Unit) {
        val token = withContext(Dispatchers.IO) { Account.ensure(ctx) }
        if (token == null) {
            msgKey = "offline"; loading = false; return@LaunchedEffect
        }
        val pl = withContext(Dispatchers.IO) { post("/api/plans", JSONObject(), null) }
        if (pl == null) {
            msgKey = "offline"; loading = false; return@LaunchedEffect
        }
        val list = mutableListOf<Plan>()
        val arr = pl.optJSONArray("plans")
        if (arr != null) for (i in 0 until arr.length()) {
            val o = arr.optJSONObject(i) ?: continue
            val m = o.optInt("m")
            val irt = pl.optJSONObject("irt")?.let { it.opt(m.toString()) }
            list += Plan(
                m = m,
                usdt = o.optDouble("usdt", 0.0),
                days = o.optInt("days", m * 30),
                irt = (irt as? Number)?.toLong() ?: 0L
            )
        }
        plans = list
        usdtAddr = pl.optString("addr", "")
        withContext(Dispatchers.IO) { refresh(token) }
        loading = false
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState()),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        // ---- وضعیت اشتراک ----
        PCard(tr("وضعیت اشتراک", "Subscription status", "حالة الاشتراك")) {
            when {
                loading -> Text(tr("در حال بررسی...", "Checking...", "...جاري الفحص"))
                active -> Column {
                    Text(
                        tr("اشتراک فعال ✓", "Subscription active ✓", "الاشتراك فعال ✓"),
                        style = MaterialTheme.typography.titleMedium,
                        color = MaterialTheme.colorScheme.primary
                    )
                    if (expText.isNotBlank()) Text(
                        tr("فعال تا: ", "Until: ", "حتى: ") + expText,
                        style = MaterialTheme.typography.bodyMedium
                    )
                    if (trial) Text(
                        tr("دوره آزمایشی", "Trial period", "فترة تجريبية"),
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                }
                else -> Text(
                    tr(
                        "اشتراک منقضی شده است — یک پلن بخرید.",
                        "Subscription expired — choose a plan.",
                        "انتهى الاشتراك — اختر خطة."
                    ),
                    style = MaterialTheme.typography.bodyMedium
                )
            }
            if (msgKey.isNotBlank()) Text(
                msgOf(msgKey, fa),
                style = MaterialTheme.typography.bodySmall,
                color = if (msgKey == "paid" || msgKey == "sent" || msgKey == "sent_fb")
                    MaterialTheme.colorScheme.primary
                else MaterialTheme.colorScheme.error
            )
        }

        // ---- فعال‌سازی با کد لایسنس ----
        PCard(tr("کد لایسنس", "License code", "رمز الترخيص")) {
            Text(
                tr(
                    "اگر کد لایسنس دارید، اینجا وارد کنید.",
                    "Enter your license code here.",
                    "أدخل رمز الترخيص هنا."
                ),
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant
            )
            var licCode by remember { mutableStateOf("") }
            var licMsg by remember { mutableStateOf("") }
            var licBusy by remember { mutableStateOf(false) }
            OutlinedTextField(
                value = licCode,
                onValueChange = {
                    licCode = it.uppercase().filter { c -> c.isLetterOrDigit() || c == '-' }
                    licMsg = ""
                },
                label = { Text(tr("کد لایسنس", "License code", "رمز الترخيص")) },
                singleLine = true,
                modifier = Modifier.fillMaxWidth()
            )
            Button(
                onClick = {
                    if (licBusy || licCode.isBlank()) return@Button
                    licBusy = true
                    licMsg = ""
                    scope.launch {
                        val r = License.redeem(ctx, licCode)
                        licBusy = false
                        if (r == "ok") {
                            licMsg = "ok"
                            val t = Account.token(ctx)
                            if (t != null) refresh(t)
                        } else licMsg = r
                    }
                },
                enabled = !licBusy && licCode.isNotBlank(),
                modifier = Modifier.fillMaxWidth()
            ) {
                Text(
                    if (licBusy) tr("در حال بررسی...", "Checking...", "...جاري الفحص")
                    else tr("فعال‌سازی", "Activate", "تفعيل")
                )
            }
            if (licMsg.isNotBlank()) Text(
                when (licMsg) {
                    "ok" -> tr("لایسنس فعال شد ✓", "License activated ✓", "تم تفعيل الرمز ✓")
                    "bad_code" -> tr("کد نامعتبر است", "Invalid code", "الرمز غير صالح")
                    "used_code" -> tr("این کد قبلاً استفاده شده", "This code was already used", "تم استخدام هذا الرمز سابقاً")
                    else -> tr("اتصال برقرار نشد", "No connection", "لا يوجد اتصال")
                },
                color = if (licMsg == "ok") MaterialTheme.colorScheme.primary
                else MaterialTheme.colorScheme.error,
                style = MaterialTheme.typography.bodySmall
            )
        }

        // ---- پلن‌ها ----
        if (plans.isNotEmpty()) {
            PCard(tr("پلن‌های اشتراک", "Subscription plans", "خطط الاشتراك")) {
                plans.forEach { p ->
                    val price = if (fa) {
                        String.format(Locale.US, "%,d", p.irt) + " " + tr("تومان", "Toman", "تومان")
                    } else {
                        val u = if (p.usdt % 1.0 == 0.0) p.usdt.toLong().toString() else p.usdt.toString()
                        "$u USDT"
                    }
                    val per = if (fa) "${p.m} ماهه" else "${p.m} months"
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Column(modifier = Modifier.weight(1f)) {
                            Text(per, style = MaterialTheme.typography.titleSmall)
                            Text(
                                price,
                                style = MaterialTheme.typography.bodyMedium,
                                color = MaterialTheme.colorScheme.primary,
                                fontWeight = FontWeight.Bold
                            )
                        }
                        Button(onClick = { buyPlan = p }) {
                            Text(tr("خرید", "Buy", "شراء"))
                        }
                    }
                }
                if (!fa) Text(
                    tr(
                        "پرداخت با تتر (USDT — شبکه TRC20) است و پس از پرداخت، اشتراک خودکار فعال می‌شود.",
                        "Pay with USDT (TRC20). Subscription activates automatically after payment.",
                        "الدفع بتتر (TRC20). يُفعَّل الاشتراك تلقائياً بعد الدفع."
                    ),
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
                else Text(
                    tr(
                        "برای فارسی، ابتدا درخواست خرید می‌فرستید و پس از هماهنگی، اشتراک فعال می‌شود.",
                        "For Persian, send a purchase request first; subscription activates after coordination.",
                        "للفارسية، أرسل طلب شراء أولاً يُفعَّل الاشتراك بعد التنسيق."
                    ),
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
            }
        }
    }

    // ---- دیالوگ خرید ----
    buyPlan?.let { p ->
        if (fa) {
            SubscribeMailDialog(plan = p.m, onDone = { if (it.isNotBlank()) msgKey = it; buyPlan = null })
        } else {
            UsdtDialog(
                plan = p,
                addr = usdtAddr,
                onPaid = {
                    msgKey = "paid"
                    scope.launch { Account.token(ctx)?.let { t -> refresh(t) } }
                },
                onDismiss = { buyPlan = null }
            )
        }
    }
}

// ---- کارت ساده ----
@Composable
private fun PCard(title: String, content: @Composable ColumnScope.() -> Unit) {
    Card(modifier = Modifier.fillMaxWidth()) {
        Column(
            modifier = Modifier.padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            Text(title, style = MaterialTheme.typography.titleMedium)
            content()
        }
    }
}

// ---- دیالوگ درخواست خرید با ایمیل (فقط فارسی) ----
@Composable
private fun SubscribeMailDialog(plan: Int, onDone: (String) -> Unit) {
    val ctx = LocalContext.current
    var email by remember { mutableStateOf("") }
    var sending by remember { mutableStateOf(false) }
    var localErr by remember { mutableStateOf("") }

    Dialog(
        onDismissRequest = { if (!sending) onDone("") },
        properties = DialogProperties(usePlatformDefaultWidth = false)
    ) {
        Surface(
            modifier = Modifier.fillMaxSize(),
            color = MaterialTheme.colorScheme.background
        ) {
            Column(
                modifier = Modifier
                    .fillMaxSize()
                    .padding(24.dp),
                verticalArrangement = Arrangement.spacedBy(14.dp),
                horizontalAlignment = Alignment.CenterHorizontally
            ) {
                Text(
                    tr(
                        "درخواست خرید اشتراک",
                        "Subscription request",
                        "طلب شراء الاشتراك"
                    ),
                    style = MaterialTheme.typography.titleLarge,
                    fontWeight = FontWeight.Bold
                )
                Text(
                    tr(
                        "پلن: $plan ماهه — فقط ایمیل خود را وارد کنید. موضوع و متن ایمیل از پیش تعیین شده است.",
                        "Plan: $plan months — just enter your email. Subject and body are predefined.",
                        "الخطة: $plan أشهر — أدخل بريدك فقط. الموضوع والنص محددان مسبقاً."
                    ),
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
                OutlinedTextField(
                    value = email,
                    onValueChange = { email = it; localErr = "" },
                    label = { Text(tr("ایمیل شما", "Your email", "بريدك الإلكتروني")) },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth()
                )
                if (localErr.isNotBlank()) Text(
                    localErr,
                    color = MaterialTheme.colorScheme.error,
                    style = MaterialTheme.typography.bodySmall
                )
                Button(
                    onClick = {
                        if (!android.util.Patterns.EMAIL_ADDRESS.matcher(email.trim()).matches()) {
                            localErr = msgOf("bad_email", true); return@Button
                        }
                        sending = true
                        Thread {
                            val r = post(
                                "/api/subscribe-mail",
                                JSONObject()
                                    .put("email", email.trim())
                                    .put("user", Account.user(ctx))
                                    .put("months", plan),
                                null
                            )
                            val key = when {
                                r == null -> "offline"
                                r.optInt("ok") == 1 -> "sent"
                                r.optString("err") == "rate" -> "rate_sub"
                                r.optString("err") == "send" -> "send_fail"
                                else -> "send_fail"
                            }
                            android.os.Handler(android.os.Looper.getMainLooper()).post {
                                sending = false
                                onDone(key)
                            }
                        }.start()
                    },
                    enabled = !sending,
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Text(if (sending) tr("در حال ارسال...", "Sending...", "...جارٍ الإرسال")
                    else tr("ارسال درخواست", "Send request", "إرسال الطلب"))
                }
                TextButton(onClick = { if (!sending) onDone("") }) {
                    Text(tr("انصراف", "Cancel", "إلغاء"))
                }
            }
        }
    }
}

// ---- دیالوگ پرداخت تتر (عربی/انگلیسی) ----
@Composable
private fun UsdtDialog(
    plan: Plan,
    addr: String,
    onPaid: () -> Unit,
    onDismiss: () -> Unit
) {
    val ctx = LocalContext.current
    val clipboard = LocalClipboardManager.current
    var orderId by remember { mutableStateOf("") }
    var amount by remember { mutableStateOf("") }
    var state by remember { mutableStateOf("wait") } // wait | paid | order_fail | offline
    var checking by remember { mutableStateOf(false) }

    LaunchedEffect(orderId) {
        if (orderId.isBlank()) return@LaunchedEffect
        while (state == "wait") {
            delay(10000)
            val token = Account.token(ctx) ?: break
            val r = withContext(Dispatchers.IO) {
                post("/api/order-check", JSONObject().put("id", orderId), token)
            }
            when {
                r == null -> { /* آفلاین — دوباره تلاش */ }
                r.optInt("paid") == 1 -> { state = "paid"; onPaid(); return@LaunchedEffect }
            }
        }
    }

    LaunchedEffect(Unit) {
        val token = withContext(Dispatchers.IO) { Account.ensure(ctx) }
        if (token == null) { state = "offline"; return@LaunchedEffect }
        val r = withContext(Dispatchers.IO) {
            post(
                "/api/order",
                JSONObject()
                    .put("months", plan.m)
                    .put("days", plan.days)
                    .put("base", plan.usdt),
                token
            )
        }
        when {
            r == null -> state = "offline"
            r.optInt("ok") == 1 -> {
                val o = r.optJSONObject("order")
                orderId = o?.optString("id") ?: ""
                amount = o?.optDouble("amount", plan.usdt)?.toString() ?: plan.usdt.toString()
                state = "wait"
            }
            else -> state = "order_fail"
        }
    }

    Dialog(
        onDismissRequest = onDismiss,
        properties = DialogProperties(usePlatformDefaultWidth = false)
    ) {
        Surface(
            modifier = Modifier.fillMaxSize(),
            color = MaterialTheme.colorScheme.background
        ) {
            Column(
                modifier = Modifier
                    .fillMaxSize()
                    .padding(24.dp),
                verticalArrangement = Arrangement.spacedBy(14.dp),
                horizontalAlignment = Alignment.CenterHorizontally
            ) {
                Text(
                    tr("پرداخت تتر", "USDT payment", "الدفع بتتر"),
                    style = MaterialTheme.typography.titleLarge,
                    fontWeight = FontWeight.Bold
                )
                Text(
                    tr("پلن: ${plan.m} ماهه", "Plan: ${plan.m} months", "الخطة: ${plan.m} أشهر"),
                    style = MaterialTheme.typography.titleMedium
                )
                if (amount.isNotBlank()) Text(
                    tr("مبلغ: $amount USDT", "Amount: $amount USDT", "المبلغ: $amount USDT"),
                    style = MaterialTheme.typography.titleMedium,
                    color = MaterialTheme.colorScheme.primary,
                    fontWeight = FontWeight.Bold
                )
                if (addr.isNotBlank()) {
                    Text(
                        tr("آدرس کیف پول (شبکه TRC20):", "Wallet address (TRC20):", "عنوان المحفظة (TRC20):"),
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                    Text(
                        addr,
                        style = MaterialTheme.typography.bodySmall,
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(8.dp)
                    )
                    OutlinedButton(onClick = {
                        clipboard.setText(AnnotatedString(addr))
                    }) {
                        Text(tr("کپی آدرس", "Copy address", "نسخ العنوان"))
                    }
                }
                Text(
                    when (state) {
                        "paid" -> msgOf("paid", false)
                        "order_fail" -> msgOf("order_fail", false)
                        "offline" -> msgOf("offline", false)
                        else -> msgOf("wait", false)
                    },
                    color = when (state) {
                        "paid" -> MaterialTheme.colorScheme.primary
                        "order_fail", "offline" -> MaterialTheme.colorScheme.error
                        else -> MaterialTheme.colorScheme.onSurfaceVariant
                    },
                    style = MaterialTheme.typography.bodyMedium
                )
                if (state == "wait" && orderId.isNotBlank()) {
                    Text(
                        tr(
                            "هر ۱۰ ثانیه وضعیت پرداخت بررسی می‌شود. پس از تأیید، اشتراک خودکار فعال می‌شود.",
                            "Payment status is checked every 10 seconds. Subscription activates automatically.",
                            "يتم فحص حالة الدفع كل 10 ثوانٍ. يُفعَّل الاشتراك تلقائياً."
                        ),
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                }
                if (state == "paid") {
                    Button(onClick = onDismiss, modifier = Modifier.fillMaxWidth()) {
                        Text(tr("بستن", "Close", "إغلاق"))
                    }
                } else {
                    TextButton(onClick = onDismiss) {
                        Text(tr("انصراف", "Cancel", "إلغاء"))
                    }
                }
            }
        }
    }
}

// ==================== صفحه بازخورد ====================

@Composable
fun FeedbackPage() {
    val ctx = LocalContext.current
    val fa = currentLang() == "fa"
    var email by remember { mutableStateOf("") }
    var text by remember { mutableStateOf("") }
    var sending by remember { mutableStateOf(false) }
    var msgKey by remember { mutableStateOf("") }
    var localErr by remember { mutableStateOf("") }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState()),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        PCard(tr("ارسال بازخورد", "Send feedback", "إرسال ملاحظات")) {
            Text(
                tr(
                    "ایرادات، مشکلات یا پیشنهادهای خود را بنویسید. ایمیل و متن شما برای پشتیبانی ارسال می‌شود.",
                    "Write your bugs, issues or suggestions. Your email and message are sent to support.",
                    "اكتب مشاكلك أو اقتراحاتك. يُرسَل بريدك ورسالتك إلى الدعم."
                ),
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant
            )
            OutlinedTextField(
                value = email,
                onValueChange = { email = it; localErr = ""; msgKey = "" },
                label = { Text(tr("ایمیل شما", "Your email", "بريدك الإلكتروني")) },
                singleLine = true,
                modifier = Modifier.fillMaxWidth()
            )
            OutlinedTextField(
                value = text,
                onValueChange = { text = it; localErr = ""; msgKey = "" },
                label = { Text(tr("متن پیام", "Message", "نص الرسالة")) },
                minLines = 4,
                modifier = Modifier.fillMaxWidth()
            )
            if (localErr.isNotBlank()) Text(
                localErr,
                color = MaterialTheme.colorScheme.error,
                style = MaterialTheme.typography.bodySmall
            )
            if (msgKey.isNotBlank()) Text(
                msgOf(msgKey, fa),
                color = if (msgKey == "sent_fb") MaterialTheme.colorScheme.primary
                else MaterialTheme.colorScheme.error,
                style = MaterialTheme.typography.bodySmall
            )
            Button(
                onClick = {
                    if (!android.util.Patterns.EMAIL_ADDRESS.matcher(email.trim()).matches()) {
                        localErr = msgOf("bad_email", fa); return@Button
                    }
                    if (text.trim().length < 3) {
                        localErr = if (fa) "متن پیام را بنویسید" else "Write a message"
                        return@Button
                    }
                    sending = true
                    msgKey = ""
                    Thread {
                        val r = post(
                            "/api/feedback",
                            JSONObject().put("email", email.trim()).put("msg", text.trim()),
                            null
                        )
                        val key = when {
                            r == null -> "offline"
                            r.optInt("ok") == 1 -> "sent_fb"
                            r.optString("err") == "rate" -> "rate_fb"
                            r.optString("err") == "bad_email" -> "bad_email"
                            else -> "send_fail"
                        }
                        android.os.Handler(android.os.Looper.getMainLooper()).post {
                            sending = false
                            msgKey = key
                            if (key == "sent_fb") text = ""
                        }
                    }.start()
                },
                enabled = !sending,
                modifier = Modifier.fillMaxWidth()
            ) {
                Text(if (sending) tr("در حال ارسال...", "Sending...", "...جارٍ الإرسال")
                else tr("ارسال", "Send", "إرسال"))
            }
        }
    }
}
