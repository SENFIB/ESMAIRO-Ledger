package com.hesabyar.app.ui

import android.content.Context
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import org.json.JSONObject

/** سیگنال: زدن آیتم قفل‌شده → دیالوگ لایسنس دوباره باز شود */
internal val licenseGateSignal = androidx.compose.runtime.mutableStateOf(0)

/** کلید عمومی ECDSA P-256 لایسنس‌های ESMA2 — همان کلید ویندوز/سرور (عمومی است) */
private const val LIC_PUB = "MFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAEDLnuoDJ2EybC9alkxlQ4oZmGhl/w+SnLSqspRSA8vGyHOaieeiMyZRkKwrLUDs2UJ9XYyNQtTdDLQu5xCCMXjg=="

/**
 * وضعیت اشتراک (لایسنس) کاربر.
 * - قانون کلی: فقط لایسنس واقعی (paid و active و منقضی‌نشده) باز می‌کند.
 * - نصب تازه و نامشخص: از همان لحظه اول قفل است تا سرور لایسنس را تأیید کند.
 */
object License {
    /** آیا اولین پاسخ سرور دریافت شده؟ */
    var known by mutableStateOf(false)
    /** آیا اشتراک فعال است؟ */
    var active by mutableStateOf(false)
    /** لایسنس پرداخت/اعطا‌شده — فقط paid=1 یعنی مجوز واقعی */
    var paid by mutableStateOf(false)
    var checking by mutableStateOf(false)
    /** تاریخ انقضا (میلی‌ثانیه epoch) */
    var exp by mutableStateOf(0L)

    /** حالت محدود: پاسخ آمده و اشتراک فعال نیست یا تاریخ انقضا گذشته */
    val restricted: Boolean
        get() = !(active && paid) || (exp > 0L && exp < System.currentTimeMillis())

    private fun prefs(ctx: Context) = ctx.getSharedPreferences("hesabyar_prefs", Context.MODE_PRIVATE)

    /** خواندن وضعیت ذخیره‌شده (سریع، هنگام باز شدن) */
    fun load(ctx: Context) {
        val p = prefs(ctx)
        known = p.getBoolean("led_lic_known", false)
        active = p.getBoolean("led_lic_active", false)
        paid = p.getBoolean("led_lic_paid", false)
        exp = p.getLong("led_lic_exp", 0L)
    }

    private fun save(ctx: Context) {
        prefs(ctx).edit()
            .putBoolean("led_lic_known", known)
            .putBoolean("led_lic_active", active)
            .putBoolean("led_lic_paid", paid)
            .putLong("led_lic_exp", exp)
            .apply()
    }

    /**
     * بررسی محلی کد ESMA2 (ECDSA P-256) — کاملاً آفلاین، بدون شبکه و بدون حساب.
     * خروجی: null یعنی فرمت کد ما نیست (کد قدیمی)؛ وگرنه Pair(status, expMs)
     * status: ok | expired | bad_code
     */
    private fun esma2Local(raw: String): Pair<String, Long>? {
        val code = raw.trim()
        if (!code.startsWith("ESMA2-")) return null
        val m = Regex("ESMA2-([A-Za-z0-9_-]+)\\.([A-Za-z0-9_-]+)").matchEntire(code)
            ?: return "bad_code" to 0L
        return try {
            fun b64(s: String): ByteArray {
                val t = s.replace('-', '+').replace('_', '/')
                val p = t + "=".repeat((4 - t.length % 4) % 4)
                return android.util.Base64.decode(p, android.util.Base64.DEFAULT)
            }
            val kf = java.security.KeyFactory.getInstance("EC")
            val pub = kf.generatePublic(java.security.spec.X509EncodedKeySpec(b64(LIC_PUB)))
            val sg = java.security.Signature.getInstance("SHA256withECDSA")
            sg.initVerify(pub)
            val payload = b64(m.groupValues[1])
            sg.update(payload)
            if (!sg.verify(b64(m.groupValues[2]))) return "bad_code" to 0L
            val expStr = JSONObject(String(payload, Charsets.UTF_8)).optString("exp")
            if (expStr.isBlank()) return "bad_code" to 0L
            // پایان همان روز به وقت دستگاه — تا تاریخ نمایش‌داده‌شده درست بماند
            val midnight = java.text.SimpleDateFormat("yyyy-MM-dd", java.util.Locale.US).parse(expStr)
                ?: return "bad_code" to 0L
            val endMs = midnight.time + 86_399_999L
            if (endMs < System.currentTimeMillis()) "expired" to endMs else "ok" to endMs
        } catch (_: Exception) {
            "bad_code" to 0L
        }
    }

    /** دریافت تازه از سرور (حساب بی‌صدا + /api/me) — محلی معتبر هرگز پایین‌تر نمی‌آید */
    suspend fun refresh(ctx: Context): Boolean = withContext(Dispatchers.IO) {
        checking = true
        try {
            val token = Account.ensure(ctx) ?: return@withContext false
            val me = post("/api/me", JSONObject(), token) ?: return@withContext false
            if (me.optInt("ok") != 1) {
                Account.clear(ctx)
                return@withContext false
            }
            val u = me.optJSONObject("user") ?: return@withContext false
            val sActive = u.optBoolean("active")
            val sPaid = u.optBoolean("paid", false)
            val sExp = u.optLong("exp", 0L)
            val localValid = active && paid && (exp <= 0L || exp > System.currentTimeMillis())
            known = true
            if (localValid) {
                // لایسنس محلی معتبر است: فقط با سرور بزرگ‌تر می‌شود، هرگز حذف نمی‌شود
                if (sActive && sPaid) {
                    active = true
                    paid = true
                    exp = maxOf(exp, sExp)
                }
            } else {
                active = sActive
                paid = sPaid
                exp = sExp
            }
            save(ctx)
            true
        } finally {
            checking = false
        }
    }

    /**
     * فعال‌سازی با کد لایسنس.
     * ESMA2 → کاملاً محلی (آفلاین)؛ کد قدیمی → سرور.
     * خروجی: ok | expired | bad_code | used_code | offline | relogin
     */
    suspend fun redeem(ctx: Context, rawCode: String): String = withContext(Dispatchers.IO) {
        val raw = rawCode.trim()
        // ESMA2: بدون حرف بزرگ کردن (امضای base64url حساس به حرف است) و بدون شبکه
        val e = esma2Local(raw)
        if (e != null) {
            if (e.first == "ok") {
                known = true
                active = true
                paid = true
                exp = e.second
                save(ctx)
                return@withContext "ok"
            }
            return@withContext e.first // expired | bad_code
        }
        val code = raw.uppercase()
        if (code.length < 8) return@withContext "bad_code"
        val token = Account.ensure(ctx) ?: return@withContext "offline"
        val r = post("/api/redeem", JSONObject().put("code", code), token)
            ?: return@withContext "offline"
        when {
            r.optInt("ok") == 1 -> {
                val u = r.optJSONObject("user")
                known = true
                active = u?.optBoolean("active") ?: true
                paid = u?.optBoolean("paid") ?: true
                exp = u?.optLong("exp") ?: 0L
                save(ctx)
                "ok"
            }
            r.optString("err") == "bad_code" -> "bad_code"
            r.optString("err") == "used_code" -> "used_code"
            r.optString("err") == "relogin" -> {
                Account.clear(ctx)
                "relogin"
            }
            else -> "offline"
        }
    }
}
