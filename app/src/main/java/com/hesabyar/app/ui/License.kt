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

/**
 * وضعیت اشتراک (لایسنس) کاربر.
 * - قانون کلی: فقط لایسنس واقعی (paid و active) باز می‌کند.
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

    /** حالت محدود: پاسخ آمده و اشتراک فعال نیست */
    val restricted: Boolean get() = !(active && paid)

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

    /** دریافت تازه از سرور (حساب بی‌صدا + /api/me) */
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
            known = true
            active = u.optBoolean("active")
            paid = u.optBoolean("paid", false)
            exp = u.optLong("exp", 0L)
            save(ctx)
            true
        } finally {
            checking = false
        }
    }

    /**
     * فعال‌سازی با کد لایسنس.
     * خروجی: ok | bad_code | used_code | offline | relogin
     */
    suspend fun redeem(ctx: Context, rawCode: String): String = withContext(Dispatchers.IO) {
        val code = rawCode.trim().uppercase()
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
