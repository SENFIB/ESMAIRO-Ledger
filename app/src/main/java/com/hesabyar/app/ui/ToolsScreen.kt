package com.hesabyar.app.ui

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.ArrowBack
import androidx.compose.material.icons.filled.ArrowForward
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kotlinx.coroutines.delay
import com.hesabyar.app.R

/** سیگنال: کاربر دوباره روی تب «ابزار» زده → بازگشت به شبکه ابزارها */
internal val toolsResetSignal = androidx.compose.runtime.mutableStateOf(0)

/**
 * تب «ابزار»: آب‌وهوا، مرورگر، دانلودها و یادداشت‌ها
 * در ابتدا به صورت باکس‌هایی نمایش داده می‌شوند که کاربر یکی را انتخاب می‌کند.
 */
private class ToolBox(
    val key: String,
    val glyph: String,
    val title: String,
    val subtitle: String
)

@Composable
private fun toolBoxes(): List<ToolBox> = listOf(
    ToolBox(
        "weather", "⛅",
        tr("آب‌وهوا", "Weather", "الطقس"),
        tr("هوا، دما و پیش‌بینی", "Temperature and forecast", "الحرارة والتنبؤ")
    ),
    ToolBox(
        "notes", "🔔",
        tr("یادداشت‌ها", "Notes", "الملاحظات"),
        tr("یادآور و هشدار", "Reminders and alerts", "التذكير والتنبيه")
    ),
    ToolBox(
        "browser", "🌐",
        tr("مرورگر", "Browser", "المتصفح"),
        tr("گشت‌وگذار در وب", "Browse the web", "تصفح الإنترنت")
    ),
    ToolBox(
        "downloads", "⬇",
        tr("دانلودها", "Downloads", "التنزيلات"),
        tr("فایل‌های دریافتی", "Downloaded files", "الملفات المُنزلة")
    ),
    ToolBox(
        "calc", "\ud83e\uddee",
        tr("ماشین حساب", "Calculator", "الآلة الحاسبة"),
        tr("حساب سریع روزمره", "Quick everyday math", "حساب سريع يومي")
    ),
    ToolBox(
        "percent", "٪",
        tr("درصد و تخفیف", "Percent & discount", "النسبة والخصم"),
        tr("مالیات، تخفیف، کمیسیون", "VAT, discount, commission", "الضريبة والخصم")
    ),
    ToolBox(
        "dateconv", "\ud83d\udcc5",
        tr("تبدیل تاریخ", "Date converter", "تحويل التاريخ"),
        tr("شمسی، میلادی، قمری", "Persian, Gregorian, Hijri", "شمسي وميلادي وهجري")
    ),
    ToolBox(
        "currency", "\ud83d\udcb0",
        tr("تبدیل ارز", "Currency converter", "تحويل العملات"),
        tr("نرخ دستی، بدون اینترنت", "Manual rate, offline", "سعر يدوي بدون إنترنت")
    )
,
    ToolBox("stopwatch", "\u23f1", tr("کرنومتر و تایمر", "Stopwatch & timer", "الساعة والإؤقت"),
        tr("زمان‌سنج کار", "Time tracking", "قياس الوقت")),
    ToolBox("units", "\ud83d\udcd0", tr("تبدیل واحد", "Unit converter", "تحويل الوحدات"),
        tr("طول، وزن، حجم", "Length, weight, volume", "الطول والوزن والحجم")),
    ToolBox("datediff", "\ud83d\udcc5", tr("فاصله دو تاریخ", "Days between dates", "الفصل بين تاريخين"),
        tr("سررسید و مهلت", "Deadlines", "المواعيد النهائية")),
    ToolBox("interest", "\ud83d\udcb9", tr("سود و بهره", "Interest calculator", "حاسبة الفائدة"),
        tr("ساده و مرکب", "Simple & compound", "بسيطة ومركبة")),
    ToolBox("sumlist", "\ud83e\uddee", tr("جمع لیست اعداد", "Number list sum", "جمع قائمة أرقام"),
        tr("جمع و میانگین", "Sum and average", "المجموع والمتوسط")),
    ToolBox("money", "\ud83d\udcb5", tr("تبدیل مبلغ", "Money units", "تحويل المبالغ"),
        tr("هزار، میلیون، میلیارد", "Thousand, million, billion", "ألف ومليار")),
    ToolBox("unitprice", "\ud83c\udff7", tr("قیمت هر واحد", "Unit price", "سعر الوحدة"),
        tr("مبلغ تقسیم بر تعداد", "Total divided by qty", "الإقساط على الكمية")),
    ToolBox("margin", "\ud83d\udcc8", tr("حاشیه سود", "Profit margin", "هامش الربح"),
        tr("سود و درصد فروش", "Profit and margin", "الربح والنسبة")),
    ToolBox("password", "\ud83d\udd10", tr("تولید رمز عبور", "Password generator", "مولّد كلمة المرور"),
        tr("قوی و تصادفی", "Strong and random", "قوي وعشوائي")),
    ToolBox("scientific", "\ud83e\uddea", tr("ماشین حساب علمی", "Scientific calculator", "حاسبة علمية"),
        tr("مثلثات، لگاریتم، توان", "Trig, log, power", "مثلثات ولوغاريتم")),
    ToolBox("temp", "\ud83c\udf21", tr("تبدیل دما", "Temperature", "تحويل الحرارة"),
        tr("سلسیوس، فارنهایت، کلوین", "Celsius, Fahrenheit, Kelvin", "سلسيوس وفارنهایت")),
    ToolBox("worktime", "\ud83d\udc55", tr("کارکرد و دستمزد", "Hours & wages", "ساعات العمل والأجر"),
        tr("ساعت کار × نرخ", "Hours × rate", "الساعات × السعر"))
)

@Composable
fun ToolsScreen(vm: MainViewModel, regionType: CalendarType, licenseRestricted: Boolean = false) {
    var selected by rememberSaveable { mutableStateOf("") }
    val boxes = toolBoxes()
    val current = boxes.firstOrNull { it.key == selected }

    // زدن دوباره تب «ابزار» از پایین → بازگشت به صفحه اصلی ابزارها
    LaunchedEffect(toolsResetSignal.value) {
        if (toolsResetSignal.value > 0) selected = ""
    }

    // بدون لایسنس: از هر زیرابزاری به شبکه ابزارها برمی‌گردیم
    LaunchedEffect(licenseRestricted) {
        if (licenseRestricted) selected = ""
    }

    BackHandler(enabled = current != null) { selected = "" }

    if (current == null) {
        ToolsGrid(boxes = boxes, restricted = licenseRestricted, onPick = { selected = it })
    } else {
        Column(modifier = Modifier.fillMaxSize()) {
            // نوار بالا: دکمه بازگشت + نام ابزار انتخاب‌شده
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 8.dp, vertical = 6.dp),
                verticalAlignment = Alignment.CenterVertically
            ) {
                IconButton(onClick = { selected = "" }) {
                    Icon(toolBackIcon(), contentDescription = null)
                }
                Text(
                    text = current.title,
                    style = MaterialTheme.typography.titleLarge,
                    fontWeight = FontWeight.Bold
                )
            }
            Box(modifier = Modifier.weight(1f).fillMaxWidth()) {
                when (current.key) {
                    "weather" -> WeatherScreen(vm, regionType)
                    "browser" -> BrowserScreen()
                    "downloads" -> DownloadsScreen()
                    "calc" -> CalculatorScreen()
                    "percent" -> PercentScreen()
                    "dateconv" -> DateConvScreen()
                    "currency" -> CurrencyScreen()
                    "stopwatch" -> StopwatchScreen()
                    "units" -> UnitsScreen()
                    "datediff" -> DateDiffScreen()
                    "interest" -> InterestScreen()
                    "sumlist" -> SumListScreen()
                    "money" -> MoneyScreen()
                    "unitprice" -> UnitPriceScreen()
                    "margin" -> MarginScreen()
                    "password" -> PasswordScreen()
                    "scientific" -> ScientificScreen()
                    "temp" -> TempScreen()
                    "worktime" -> WorkTimeScreen()
                    else -> RemindersScreen(regionType)
                }
            }
        }
    }
}

// فلش «برگشت»: در زبان راست‌به‌چین به راست و در انگلیسی به چپ
@Composable
private fun toolBackIcon(): ImageVector =
    if (isRtlLang(currentLang())) Icons.Filled.ArrowForward else Icons.Filled.ArrowBack

@Composable
private fun ToolsGrid(boxes: List<ToolBox>, restricted: Boolean, onPick: (String) -> Unit) {
    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(12.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        Text(
            text = tr("ابزار", "Tools", "الأدوات"),
            style = MaterialTheme.typography.titleLarge,
            fontWeight = FontWeight.Bold
        )
        Text(
            text = tr(
                "برای باز کردن هر ابزار، روی باکس آن بزنید.",
                "Tap a box to open a tool.",
                "اضغط على الصندوق لفتح الأداة."
            ),
            style = MaterialTheme.typography.bodySmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant
        )
        boxes.chunked(2).forEach { rowItems ->
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                rowItems.forEach { tool ->
                    ToolCard(
                        tool = tool,
                        locked = restricted,
                        modifier = Modifier.weight(1f),
                        onClick = {
                            if (restricted) licenseGateSignal.value++ else onPick(tool.key)
                        }
                    )
                }
                // اگر ردیف تک‌تک بود، جای خالی پر نشود
                repeat(2 - rowItems.size) { Spacer(modifier = Modifier.weight(1f)) }
            }
        }
    }
}

@Composable
private fun ToolCard(tool: ToolBox, locked: Boolean, modifier: Modifier = Modifier, onClick: () -> Unit) {
    Card(
        modifier = modifier.clickable { onClick() },
        shape = RoundedCornerShape(18.dp)
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(vertical = 20.dp, horizontal = 10.dp)
                .alpha(if (locked) 0.45f else 1f),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.spacedBy(6.dp)
        ) {
            Text(
                text = tool.glyph,
                style = MaterialTheme.typography.headlineMedium,
                textAlign = TextAlign.Center
            )
            Text(
                text = if (locked) tool.title + " \ud83d\udd12" else tool.title,
                style = MaterialTheme.typography.titleMedium,
                fontWeight = FontWeight.Bold,
                textAlign = TextAlign.Center,
                maxLines = 1
            )
            Text(
                text = tool.subtitle,
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
                textAlign = TextAlign.Center,
                maxLines = 2
            )
        }
    }
}


// ================= ابزار: ماشین حساب =================

private fun calcFormat(v: Double): String {
    if (v.isNaN() || v.isInfinite()) return "\u2014"
    if (Math.abs(v) >= 1e15) return v.toString()
    val r = Math.round(v * 1e10) / 1e10
    val neg = r < 0
    val a = Math.abs(r)
    val num = if (a == Math.floor(a)) String.format(java.util.Locale.US, "%.0f", a)
    else java.math.BigDecimal(a).stripTrailingZeros().toPlainString()
    val parts = num.split(".", limit = 2)
    val grouped = parts[0].reversed().chunked(3).joinToString(",").reversed()
    val out = if (parts.size > 1) grouped + "." + parts[1] else grouped
    return if (neg) "-" + out else out
}

@Composable
private fun CalculatorScreen() {
    var display by rememberSaveable { mutableStateOf("0") }
    var acc by remember { mutableStateOf<Double?>(null) }
    var op by remember { mutableStateOf<Char?>(null) }
    var typing by remember { mutableStateOf(true) }

    fun apply(a: Double, b: Double, o: Char): Double = when (o) {
        '+' -> a + b
        '-' -> a - b
        '*' -> a * b
        '/' -> if (b == 0.0) Double.NaN else a / b
        else -> b
    }

    fun onKey(k: String) {
        when {
            k == "C" -> {
                display = "0"; acc = null; op = null; typing = true
            }
            k == "\u232b" -> {
                display = if (display.length > 1) display.dropLast(1) else "0"
                if (display == "-") display = "0"
            }
            k == "=" -> {
                val b = display.toDoubleOrNull()
                if (acc != null && b != null && op != null) {
                    display = calcFormat(apply(acc!!, b, op!!))
                    acc = null; op = null; typing = true
                }
            }
            k == "\u00b1" -> {
                display = if (display.startsWith("-")) display.drop(1)
                else if (display != "0") "-$display" else display
            }
            k == "%" -> {
                val v = display.toDoubleOrNull()
                if (v != null) {
                    display = calcFormat(v / 100.0); typing = true
                }
            }
            k == "+" || k == "-" || k == "\u00d7" || k == "\u00f7" -> {
                val o = when (k) {
                    "+" -> '+'
                    "-" -> '-'
                    "\u00d7" -> '*'
                    else -> '/'
                }
                val b = display.toDoubleOrNull()
                if (acc != null && b != null && op != null && typing) {
                    val r = apply(acc!!, b, op!!)
                    acc = r; display = calcFormat(r)
                } else if (b != null) acc = b
                op = o; typing = false
            }
            else -> {
                if (typing) {
                    if (k == ".") {
                        if (!display.contains(".")) display += "."
                    } else {
                        display = if (display == "0") k else display + k
                    }
                } else {
                    display = if (k == ".") "0." else k
                    typing = true
                }
            }
        }
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(12.dp),
        verticalArrangement = Arrangement.spacedBy(10.dp)
    ) {
        Card(modifier = Modifier.fillMaxWidth()) {
            Text(
                text = display,
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 16.dp, vertical = 24.dp),
                fontSize = 40.sp,
                fontWeight = FontWeight.Bold,
                textAlign = TextAlign.End,
                maxLines = 1
            )
        }
        listOf(
            listOf("C", "\u232b", "%", "\u00f7"),
            listOf("7", "8", "9", "\u00d7"),
            listOf("4", "5", "6", "-"),
            listOf("1", "2", "3", "+"),
            listOf("\u00b1", "0", ".", "=")
        ).forEach { row ->
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                row.forEach { k ->
                    Button(
                        onClick = { onKey(k) },
                        modifier = Modifier
                            .weight(1f)
                            .height(54.dp)
                    ) {
                        Text(k, fontSize = 20.sp, fontWeight = FontWeight.Bold)
                    }
                }
            }
        }
    }
}

// ================= ابزار: درصد و تخفیف =================

@Composable
private fun PercentScreen() {
    var mode by rememberSaveable { mutableStateOf(0) }
    var xText by rememberSaveable { mutableStateOf("") }
    var yText by rememberSaveable { mutableStateOf("") }

    val ctx = LocalContext.current
    val taxPct = Rates.tax(ctx)
    val modes = listOf(
        tr("X + Y\u066a", "X + Y%", "س + ي٪"),
        tr("تخفیف Y\u066a از X", "Y% off X", "خصم ي٪ من س"),
        tr("Y چند درصد X؟", "Y is what % of X", "نسبة ي إلى س"),
        tr("مالیات " + numStr(taxPct) + "\u066a بر X",
            "VAT " + numStr(taxPct) + "% on X",
            "ضريبة " + numStr(taxPct) + "٪ على س")
    )
    val x = asciiDigits(xText).toDoubleOrNull()
    val y = asciiDigits(yText).toDoubleOrNull()
    val result = when (mode) {
        0 -> if (x != null && y != null) calcFormat(x * (1 + y / 100)) else null
        1 -> if (x != null && y != null) calcFormat(x * (1 - y / 100)) else null
        2 -> if (x != null && y != null && x != 0.0) calcFormat(y / x * 100) + "%" else null
        else -> if (x != null) calcFormat(x * (1 + taxPct / 100.0)) else null
    }
    val xLabel = if (mode == 2) tr("کل (X)", "Total (X)", "الإجمالي (س)")
    else tr("مبلغ (X)", "Amount (X)", "المبلغ (س)")
    val yLabel = if (mode == 2) tr("بخش (Y)", "Part (Y)", "الجزء (ي)")
    else tr("درصد (Y)", "Percent (Y)", "النسبة (ي)")

    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(12.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        Text(
            text = tr("درصد و تخفیف", "Percent & discount", "النسبة والخصم"),
            style = MaterialTheme.typography.titleLarge,
            fontWeight = FontWeight.Bold
        )
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .horizontalScroll(rememberScrollState()),
            horizontalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            modes.forEachIndexed { i, m ->
                FilterChip(
                    selected = mode == i,
                    onClick = { mode = i },
                    label = { Text(m) }
                )
            }
        }
        OutlinedTextField(
            value = xText,
            onValueChange = { xText = it },
            label = { Text(xLabel) },
            singleLine = true,
            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal),
            modifier = Modifier.fillMaxWidth()
        )
        if (mode != 3) {
            OutlinedTextField(
                value = yText,
                onValueChange = { yText = it },
                label = { Text(yLabel) },
                singleLine = true,
                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal),
                modifier = Modifier.fillMaxWidth()
            )
        }
        if (result != null) {
            Card(modifier = Modifier.fillMaxWidth()) {
                Column(modifier = Modifier.padding(16.dp)) {
                    Text(
                        text = tr("نتیجه", "Result", "النتيجة"),
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                    Text(
                        text = result,
                        style = MaterialTheme.typography.headlineSmall,
                        fontWeight = FontWeight.Bold,
                        color = MaterialTheme.colorScheme.primary
                    )
                }
            }
        }
    }
}

// ================= ابزار: تبدیل تاریخ =================

@Composable
private fun DateConvScreen() {
    var srcIdx by rememberSaveable { mutableStateOf(0) }
    var text by rememberSaveable { mutableStateOf("") }
    val types = listOf(CalendarType.PERSIAN, CalendarType.GREGORIAN, CalendarType.HIJRI)
    val labels = listOf(
        tr("شمسی", "Persian", "شمسي"),
        tr("میلادی", "Gregorian", "ميلادي"),
        tr("قمری", "Hijri", "هجري")
    )
    val src = types[srcIdx]
    val millis = remember(text, srcIdx) { parseDayIn(text, src) }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(12.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        Text(
            text = tr("تبدیل تاریخ", "Date converter", "تحويل التاريخ"),
            style = MaterialTheme.typography.titleLarge,
            fontWeight = FontWeight.Bold
        )
        Text(
            text = tr(
                "تاریخ را در تقویم انتخابی بنویسید؛ بقیه تقویم‌ها خودکار محاسبه می‌شود.",
                "Write a date in the chosen calendar; the rest are computed.",
                "اكتب التاريخ بالتقويم المختار وستُحسب البقية تلقائياً."
            ),
            style = MaterialTheme.typography.bodySmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant
        )
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .horizontalScroll(rememberScrollState()),
            horizontalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            labels.forEachIndexed { i, l ->
                FilterChip(
                    selected = srcIdx == i,
                    onClick = { srcIdx = i },
                    label = { Text(l) }
                )
            }
        }
        OutlinedTextField(
            value = text,
            onValueChange = { text = it },
            label = { Text(tr("تاریخ", "Date", "التاريخ")) },
            placeholder = { Text(todayExample(src)) },
            singleLine = true,
            modifier = Modifier.fillMaxWidth()
        )
        if (text.isBlank()) {
            Text(
                text = tr("مثال: ", "Example: ", "مثال: ") + todayExample(src),
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant
            )
        } else if (millis == null && text.length >= 8) {
            Text(
                text = tr(
                    "تاریخ معتبر نیست — مثل ",
                    "Invalid date — like ",
                    "التاريخ غير صالح — مثل "
                ) + todayExample(src),
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.error
            )
        } else if (millis != null) {
            types.forEachIndexed { i, t ->
                if (i != srcIdx) {
                    Card(modifier = Modifier.fillMaxWidth()) {
                        Column(modifier = Modifier.padding(16.dp)) {
                            Text(
                                text = labels[i],
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                            Text(
                                text = formatWith(millis, "yyyy/MM/dd", t.locale, t.timeZone),
                                style = MaterialTheme.typography.headlineSmall,
                                fontWeight = FontWeight.Bold
                            )
                        }
                    }
                }
            }
        }
    }
}

// ================= ابزار: تبدیل ارز =================

@Composable
private fun CurrencyScreen() {
    val ctx = LocalContext.current
    var amountText by rememberSaveable { mutableStateOf("") }
    var rateText by rememberSaveable { mutableStateOf(Rates.fx(ctx)) }
    val amount = asciiDigits(amountText).toDoubleOrNull()
    val rate = asciiDigits(rateText).toDoubleOrNull()
    val result = if (amount != null && rate != null) amount * rate else null
    val currency = stringResource(R.string.currency)

    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(12.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        Text(
            text = tr("تبدیل ارز و نرخ", "Currency conversion", "تحويل العملات"),
            style = MaterialTheme.typography.titleLarge,
            fontWeight = FontWeight.Bold
        )
        Text(
            text = tr(
                "نرخ را خودتان وارد کنید — بدون اینترنت.",
                "Enter the rate yourself — offline.",
                "أدخل السعر بنفسك — بدون إنترنت."
            ),
            style = MaterialTheme.typography.bodySmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant
        )
        OutlinedTextField(
            value = amountText,
            onValueChange = { amountText = it },
            label = { Text(tr("مبلغ", "Amount", "المبلغ")) },
            singleLine = true,
            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal),
            modifier = Modifier.fillMaxWidth()
        )
        OutlinedTextField(
            value = rateText,
            onValueChange = { rateText = it; Rates.setFx(ctx, it) },
            label = { Text(tr("نرخ هر واحد", "Rate per unit", "سعر الوحدة")) },
            singleLine = true,
            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal),
            modifier = Modifier.fillMaxWidth()
        )
        if (result != null) {
            Card(modifier = Modifier.fillMaxWidth()) {
                Column(modifier = Modifier.padding(16.dp)) {
                    Text(
                        text = tr("نتیجه", "Result", "النتيجة"),
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                    Text(
                        text = formatMoney(result.toLong()) + " " + currency,
                        style = MaterialTheme.typography.headlineSmall,
                        fontWeight = FontWeight.Bold,
                        color = MaterialTheme.colorScheme.primary
                    )
                }
            }
        } else {
            Text(
                text = tr(
                    "نتیجه اینجا نمایش داده می‌شود.",
                    "The result appears here.",
                    "تظهر النتيجة هنا."
                ),
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant
            )
        }
    }
}


// ================= ابزار: کرنومتر و تایمر =================

private fun fmtClock(ms: Long, withTenth: Boolean): String {
    val totalCs = (ms.coerceAtLeast(0)) / 100
    val cs = totalCs % 10
    val totalS = totalCs / 10
    val h = totalS / 3600
    val m = (totalS / 60) % 60
    val sec = totalS % 60
    val base = if (h > 0) String.format(java.util.Locale.US, "%d:%02d:%02d", h, m, sec)
    else String.format(java.util.Locale.US, "%02d:%02d", m, sec)
    return if (withTenth) base + "." + cs else base
}

@Composable
private fun StopwatchScreen() {
    var mode by rememberSaveable { mutableStateOf(0) } // 0 کرنومتر، 1 تایمر
    var running by remember { mutableStateOf(false) }
    var accMs by remember { mutableStateOf(0L) }
    var startMs by remember { mutableStateOf(0L) }
    var nowMs by remember { mutableStateOf(0L) }
    var minutes by rememberSaveable { mutableStateOf("5") }
    var endAt by remember { mutableStateOf(0L) }
    var timerOn by remember { mutableStateOf(false) }

    LaunchedEffect(running, timerOn) {
        while (running || timerOn) {
            nowMs = System.currentTimeMillis()
            if (timerOn && nowMs >= endAt) {
                timerOn = false
                nowMs = endAt
            }
            delay(100)
        }
        nowMs = System.currentTimeMillis()
    }

    val elapsed = accMs + if (running) (nowMs - startMs).coerceAtLeast(0) else 0
    val remain = (endAt - nowMs).coerceAtLeast(0)

    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(12.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
        horizontalAlignment = Alignment.CenterHorizontally
    ) {
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            FilterChip(selected = mode == 0, onClick = { mode = 0 }, label = { Text(tr("کرنومتر", "Stopwatch", "الساعة")) })
            FilterChip(selected = mode == 1, onClick = { mode = 1 }, label = { Text(tr("تایمر", "Timer", "المؤقت")) })
        }
        Card(modifier = Modifier.fillMaxWidth()) {
            Text(
                text = if (mode == 0) fmtClock(elapsed, true) else fmtClock(remain, false),
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(vertical = 28.dp),
                fontSize = 48.sp,
                fontWeight = FontWeight.Bold,
                textAlign = TextAlign.Center
            )
        }
        if (mode == 0) {
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                Button(onClick = {
                    if (running) {
                        accMs += System.currentTimeMillis() - startMs
                        running = false
                    } else {
                        startMs = System.currentTimeMillis()
                        nowMs = startMs
                        running = true
                    }
                }) { Text(if (running) tr("توقف", "Stop", "إيقاف") else tr("شروع", "Start", "ابدأ")) }
                OutlinedButton(onClick = { running = false; accMs = 0 }) {
                    Text(tr("ریست", "Reset", "تصفير"))
                }
            }
        } else {
            OutlinedTextField(
                value = minutes,
                onValueChange = { minutes = it.filter { c -> c.isDigit() }.take(4) },
                label = { Text(tr("دقیقه", "Minutes", "الدقائق")) },
                singleLine = true,
                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                modifier = Modifier.fillMaxWidth()
            )
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                Button(onClick = {
                    val m = minutes.toIntOrNull() ?: 0
                    if (m > 0) {
                        endAt = System.currentTimeMillis() + m * 60_000L
                        nowMs = System.currentTimeMillis()
                        timerOn = true
                    }
                }) { Text(if (timerOn) tr("در حال شمارش", "Running", "قيد التشغيل") else tr("شروع تایمر", "Start timer", "ابدأ المؤقت")) }
                OutlinedButton(onClick = { timerOn = false; endAt = 0 }) {
                    Text(tr("لغو", "Cancel", "إلغاء"))
                }
            }
        }
    }
}

// ================= ابزار: تبدیل واحد =================

@Composable
private fun UnitsScreen() {
    var cat by rememberSaveable { mutableStateOf(0) }
    var fromIdx by rememberSaveable { mutableStateOf(0) }
    var toIdx by rememberSaveable { mutableStateOf(1) }
    var text by rememberSaveable { mutableStateOf("") }

    val catNames = listOf(tr("طول", "Length", "الطول"), tr("وزن", "Weight", "الوزن"), tr("حجم", "Volume", "الحجم"))
    val length = listOf(
        tr("متر", "Meter", "متر") to 1.0,
        tr("سانتی‌متر", "cm", "سم") to 0.01,
        tr("میلی‌متر", "mm", "مم") to 0.001,
        tr("کیلومتر", "km", "كم") to 1000.0,
        tr("اینچ", "inch", "بوصة") to 0.0254,
        tr("فوت", "foot", "قدم") to 0.3048
    )
    val weight = listOf(
        tr("کیلوگرم", "kg", "كغ") to 1.0,
        tr("گرم", "g", "غ") to 0.001,
        tr("میلی‌گرم", "mg", "مغ") to 0.000001,
        tr("تن", "ton", "طن") to 1000.0,
        tr("پوند", "lb", "رطل") to 0.453592
    )
    val volume = listOf(
        tr("لیتر", "Liter", "لتر") to 1.0,
        tr("میلی‌لیتر", "ml", "مل") to 0.001,
        tr("مترمکعب", "m³", "م³") to 1000.0,
        tr("گالون", "gallon", "غالون") to 3.78541
    )
    val units = when (cat) { 0 -> length; 1 -> weight; else -> volume }
    val fi = fromIdx.coerceIn(0, units.lastIndex)
    val ti = toIdx.coerceIn(0, units.lastIndex)
    val v = asciiDigits(text).toDoubleOrNull()
    val result = if (v != null) calcFormat(v * units[fi].second / units[ti].second) else null

    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(12.dp),
        verticalArrangement = Arrangement.spacedBy(10.dp)
    ) {
        Text(tr("تبدیل واحد", "Unit converter", "تحويل الوحدات"),
            style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold)
        Row(modifier = Modifier.fillMaxWidth().horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            catNames.forEachIndexed { i, n ->
                FilterChip(selected = cat == i, onClick = { cat = i; fromIdx = 0; toIdx = 1 }, label = { Text(n) })
            }
        }
        Text(tr("از", "From", "من"), style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
        Row(modifier = Modifier.fillMaxWidth().horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            units.forEachIndexed { i, u ->
                FilterChip(selected = fi == i, onClick = { fromIdx = i }, label = { Text(u.first) })
            }
        }
        Text(tr("به", "To", "إلى"), style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
        Row(modifier = Modifier.fillMaxWidth().horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            units.forEachIndexed { i, u ->
                FilterChip(selected = ti == i, onClick = { toIdx = i }, label = { Text(u.first) })
            }
        }
        OutlinedTextField(
            value = text,
            onValueChange = { text = it },
            label = { Text(tr("مقدار", "Value", "القيمة")) },
            singleLine = true,
            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal),
            modifier = Modifier.fillMaxWidth()
        )
        if (result != null) Card(modifier = Modifier.fillMaxWidth()) {
            Column(Modifier.padding(16.dp)) {
                Text(tr("نتیجه", "Result", "النتيجة"), style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                Text(result + " " + units[ti].first, style = MaterialTheme.typography.headlineSmall, fontWeight = FontWeight.Bold, color = MaterialTheme.colorScheme.primary)
            }
        }
    }
}

// ================= ابزار: فاصله دو تاریخ =================

@Composable
private fun DateDiffScreen() {
    val calType = CalendarType.forLanguage(currentLang())
    var aText by rememberSaveable { mutableStateOf("") }
    var bText by rememberSaveable { mutableStateOf("") }
    val a = remember(aText) { parseDayIn(aText, calType) }
    val b = remember(bText) { parseDayIn(bText, calType) }
    val days = if (a != null && b != null) Math.round((b - a) / 86400000.0) else null

    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(12.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        Text(tr("فاصله دو تاریخ", "Days between dates", "الفصل بين تاريخين"),
            style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold)
        OutlinedTextField(
            value = aText, onValueChange = { aText = it },
            label = { Text(tr("تاریخ اول", "First date", "التاريخ الأول")) },
            placeholder = { Text(todayExample(calType)) },
            singleLine = true, modifier = Modifier.fillMaxWidth()
        )
        OutlinedTextField(
            value = bText, onValueChange = { bText = it },
            label = { Text(tr("تاریخ دوم", "Second date", "التاريخ الثاني")) },
            placeholder = { Text(todayExample(calType)) },
            singleLine = true, modifier = Modifier.fillMaxWidth()
        )
        if (days == null) {
            Text(tr("تاریخ‌ها را مثل " + todayExample(calType) + " بنویسید.", "Write dates like " + todayExample(calType) + ".", "اكتب التاريخ مثل " + todayExample(calType) + "."),
                style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
        } else {
            Card(modifier = Modifier.fillMaxWidth()) {
                Column(Modifier.padding(16.dp)) {
                    Text(tr("نتیجه", "Result", "النتيجة"), style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    val d = kotlin.math.abs(days)
                    Text(
                        text = tr("$d روز", "$d days", "$d يوم"),
                        style = MaterialTheme.typography.headlineSmall, fontWeight = FontWeight.Bold, color = MaterialTheme.colorScheme.primary
                    )
                    if (days != 0L) Text(
                        text = if (days > 0) tr("تا تاریخ دوم", "Until the second date", "حتى التاريخ الثاني")
                        else tr("از تاریخ دوم", "Since the second date", "منذ التاريخ الثاني"),
                        style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                }
            }
        }
    }
}

// ================= ابزار: سود و بهره =================

@Composable
private fun InterestScreen() {
    val ctx = LocalContext.current
    var pText by rememberSaveable { mutableStateOf("") }
    var rText by rememberSaveable {
        mutableStateOf(Rates.interest(ctx)?.let { numStr(it) } ?: "")
    }
    var tText by rememberSaveable { mutableStateOf("") }
    val p = asciiDigits(pText).toDoubleOrNull()
    val r = asciiDigits(rText).toDoubleOrNull()
    val t = asciiDigits(tText).toDoubleOrNull()
    val simple = if (p != null && r != null && t != null) p * r * t / 100.0 else null
    val compound = if (p != null && r != null && t != null) p * (Math.pow(1 + r / 100.0, t) - 1) else null

    Column(
        modifier = Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(12.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        Text(tr("سود و بهره", "Interest calculator", "حاسبة الفائدة"),
            style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold)
        OutlinedTextField(pText, { pText = it }, label = { Text(tr("سرمایه اولیه", "Principal", "رأس المال")) },
            singleLine = true, keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal), modifier = Modifier.fillMaxWidth())
        OutlinedTextField(rText, { rText = it }, label = { Text(tr("نرخ سالانه (٪)", "Annual rate (%)", "النسبة السنوية (%)")) },
            singleLine = true, keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal), modifier = Modifier.fillMaxWidth())
        OutlinedTextField(tText, { tText = it }, label = { Text(tr("مدت (سال)", "Years", "المدة (سنوات)")) },
            singleLine = true, keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal), modifier = Modifier.fillMaxWidth())
        if (simple != null && compound != null) {
            Card(modifier = Modifier.fillMaxWidth()) {
                Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    Text(tr("بهره ساده", "Simple interest", "فائدة بسيطة"), style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    Text(calcFormat(simple), style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold, color = MaterialTheme.colorScheme.primary)
                    Text(tr("بهره مرکب", "Compound interest", "فائدة مركبة"), style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    Text(calcFormat(compound), style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold, color = MaterialTheme.colorScheme.primary)
                }
            }
        }
    }
}

// ================= ابزار: جمع لیست اعداد =================

@Composable
private fun SumListScreen() {
    var text by rememberSaveable { mutableStateOf("") }
    val nums = remember(text) {
        asciiDigits(text).split(Regex("[\\s,;،]+")).mapNotNull { it.toDoubleOrNull() }
    }
    val sum = nums.sum()
    val avg = if (nums.isNotEmpty()) sum / nums.size else 0.0

    Column(
        modifier = Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(12.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        Text(tr("جمع لیست اعداد", "Number list sum", "جمع قائمة أرقام"),
            style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold)
        Text(tr("هر عدد را در خط جدا یا با ویرگول بنویسید.", "One number per line or comma-separated.", "كل رقم في سطر أو بفاصلة."),
            style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
        OutlinedTextField(
            value = text, onValueChange = { text = it },
            label = { Text(tr("اعداد", "Numbers", "الأرقام")) },
            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
            modifier = Modifier.fillMaxWidth()
        )
        if (nums.isNotEmpty()) Card(modifier = Modifier.fillMaxWidth()) {
            Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                Text(tr("جمع", "Sum", "المجموع"), style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                Text(calcFormat(sum), style = MaterialTheme.typography.headlineSmall, fontWeight = FontWeight.Bold, color = MaterialTheme.colorScheme.primary)
                Text(tr("میانگین", "Average", "المتوسط") + ": " + calcFormat(avg), style = MaterialTheme.typography.bodyMedium)
                Text(tr("تعداد", "Count", "العدد") + ": " + nums.size, style = MaterialTheme.typography.bodyMedium)
            }
        }
    }
}

// ================= ابزار: تبدیل مبلغ =================

@Composable
private fun MoneyScreen() {
    var unitIdx by rememberSaveable { mutableStateOf(0) }
    var text by rememberSaveable { mutableStateOf("") }
    val units = listOf(
        tr("تومان", "Toman", "تومان") to 1.0,
        tr("ریال", "Rial", "ريال") to 0.1,
        tr("هزار تومان", "Thousand toman", "ألف تومان") to 1000.0,
        tr("میلیون تومان", "Million toman", "مليون تومان") to 1_000_000.0,
        tr("میلیارد تومان", "Billion toman", "مليار تومان") to 1_000_000_000.0
    )
    val v = asciiDigits(text).toDoubleOrNull()
    val toman = if (v != null) v * units[unitIdx].second else null

    Column(
        modifier = Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(12.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        Text(tr("تبدیل مبلغ", "Money units", "تحويل المبالغ"),
            style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold)
        Row(modifier = Modifier.fillMaxWidth().horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            units.forEachIndexed { i, u ->
                FilterChip(selected = unitIdx == i, onClick = { unitIdx = i }, label = { Text(u.first) })
            }
        }
        OutlinedTextField(
            value = text, onValueChange = { text = it },
            label = { Text(tr("مقدار", "Value", "القيمة")) },
            singleLine = true,
            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal),
            modifier = Modifier.fillMaxWidth()
        )
        if (toman != null) Card(modifier = Modifier.fillMaxWidth()) {
            Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                Text(tr("معادل تومان", "In toman", "بالتومان"), style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                Text(formatMoney(toman.toLong()) + " " + tr("تومان", "Toman", "تومان"),
                    style = MaterialTheme.typography.headlineSmall, fontWeight = FontWeight.Bold, color = MaterialTheme.colorScheme.primary)
                Text(tr("معادل ریال", "In rial", "بالريال") + ": " + formatMoney((toman * 10).toLong()),
                    style = MaterialTheme.typography.bodyMedium)
            }
        }
    }
}


// ================= ابزار: قیمت هر واحد =================

@Composable
private fun UnitPriceScreen() {
    var totalText by rememberSaveable { mutableStateOf("") }
    var qtyText by rememberSaveable { mutableStateOf("") }
    val total = asciiDigits(totalText).toDoubleOrNull()
    val qty = asciiDigits(qtyText).toDoubleOrNull()
    val unit = if (total != null && qty != null && qty != 0.0) total / qty else null

    Column(
        modifier = Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(12.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        Text(tr("قیمت هر واحد", "Unit price", "سعر الوحدة"),
            style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold)
        OutlinedTextField(totalText, { totalText = it }, label = { Text(tr("مبلغ کل", "Total", "المبلغ الإجمالي")) },
            singleLine = true, keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal), modifier = Modifier.fillMaxWidth())
        OutlinedTextField(qtyText, { qtyText = it }, label = { Text(tr("تعداد", "Quantity", "الكمية")) },
            singleLine = true, keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal), modifier = Modifier.fillMaxWidth())
        if (unit != null) Card(modifier = Modifier.fillMaxWidth()) {
            Column(Modifier.padding(16.dp)) {
                Text(tr("قیمت هر واحد", "Per unit", "للوحدة"), style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                Text(calcFormat(unit), style = MaterialTheme.typography.headlineSmall, fontWeight = FontWeight.Bold, color = MaterialTheme.colorScheme.primary)
            }
        }
    }
}

// ================= ابزار: حاشیه سود =================

@Composable
private fun MarginScreen() {
    var costText by rememberSaveable { mutableStateOf("") }
    var sellText by rememberSaveable { mutableStateOf("") }
    val cost = asciiDigits(costText).toDoubleOrNull()
    val sell = asciiDigits(sellText).toDoubleOrNull()
    val profit = if (cost != null && sell != null) sell - cost else null
    val margin = if (profit != null && sell != null && sell != 0.0) profit / sell * 100.0 else null
    val markup = if (profit != null && cost != null && cost != 0.0) profit / cost * 100.0 else null

    Column(
        modifier = Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(12.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        Text(tr("حاشیه سود", "Profit margin", "هامش الربح"),
            style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold)
        OutlinedTextField(costText, { costText = it }, label = { Text(tr("بهای تمام‌شده", "Cost", "التكلفة")) },
            singleLine = true, keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal), modifier = Modifier.fillMaxWidth())
        OutlinedTextField(sellText, { sellText = it }, label = { Text(tr("قیمت فروش", "Sale price", "سعر البيع")) },
            singleLine = true, keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal), modifier = Modifier.fillMaxWidth())
        if (profit != null && margin != null && markup != null) Card(modifier = Modifier.fillMaxWidth()) {
            Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                Text(tr("سود", "Profit", "الربح"), style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                Text(calcFormat(profit), style = MaterialTheme.typography.headlineSmall, fontWeight = FontWeight.Bold,
                    color = if (profit >= 0) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.error)
                Text(tr("حاشیه سود (از فروش)", "Margin (of sales)", "الهامش (من البيع)") + ": " + calcFormat(margin) + "%",
                    style = MaterialTheme.typography.bodyMedium)
                MarkupLine(markup)
            }
        }
    }
}

@Composable
private fun MarkupLine(markup: Double) {
    Text(tr("سود بر بهای تمام‌شده", "Markup on cost", "الربح على التكلفة") + ": " + calcFormat(markup) + "%",
        style = MaterialTheme.typography.bodyMedium)
}

// ================= ابزار: تولید رمز عبور =================

private fun genPassword(len: Int): String {
    val chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%^&*()-_=+"
    val rnd = java.security.SecureRandom()
    return (1..len).map { chars[rnd.nextInt(chars.length)] }.joinToString("")
}

@Composable
private fun PasswordScreen() {
    var lenIdx by rememberSaveable { mutableStateOf(1) }
    var pw by remember { mutableStateOf(genPassword(16)) }
    val lengths = listOf(8, 12, 16, 20, 24)
    val clipboard = androidx.compose.ui.platform.LocalClipboardManager.current

    Column(
        modifier = Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(12.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        Text(tr("تولید رمز عبور", "Password generator", "مولّد كلمة المرور"),
            style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold)
        Row(modifier = Modifier.fillMaxWidth().horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            lengths.forEachIndexed { i, n ->
                FilterChip(selected = lenIdx == i, onClick = { lenIdx = i; pw = genPassword(n) }, label = { Text("$n") })
            }
        }
        Card(modifier = Modifier.fillMaxWidth()) {
            Text(
                text = pw,
                modifier = Modifier.fillMaxWidth().padding(16.dp),
                style = MaterialTheme.typography.titleLarge,
                fontWeight = FontWeight.Bold,
                textAlign = TextAlign.Center
            )
        }
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            Button(onClick = { pw = genPassword(lengths[lenIdx]) }) { Text(tr("جدید", "New", "جديد")) }
            OutlinedButton(onClick = { clipboard.setText(androidx.compose.ui.text.AnnotatedString(pw)) }) {
                Text(tr("کپی", "Copy", "نسخ"))
            }
        }
    }
}

// ================= ابزار: ماشین حساب علمی =================

@Composable
private fun ScientificScreen() {
    var display by rememberSaveable { mutableStateOf("0") }
    var acc by remember { mutableStateOf<Double?>(null) }
    var op by remember { mutableStateOf<Char?>(null) }
    var typing by remember { mutableStateOf(true) }

    fun apply(a: Double, b: Double, o: Char): Double = when (o) {
        '+' -> a + b
        '-' -> a - b
        '*' -> a * b
        '/' -> if (b == 0.0) Double.NaN else a / b
        '^' -> Math.pow(a, b)
        else -> b
    }

    fun setDisplay(v: Double) {
        display = calcFormat(v)
        typing = false
    }

    fun onKey(k: String) {
        when (k) {
            "C" -> { display = "0"; acc = null; op = null; typing = true }
            "\u232b" -> {
                display = if (display.length > 1) display.dropLast(1) else "0"
                if (display == "-") display = "0"
            }
            "=" -> {
                val b = display.toDoubleOrNull()
                if (acc != null && b != null && op != null) {
                    display = calcFormat(apply(acc!!, b, op!!))
                    acc = null; op = null; typing = true
                }
            }
            "+", "-", "\u00d7", "\u00f7", "^" -> {
                val o = when (k) {
                    "+" -> '+'; "-" -> '-'; "\u00d7" -> '*'; "\u00f7" -> '/'; else -> '^'
                }
                val b = display.toDoubleOrNull()
                if (acc != null && b != null && op != null && typing) {
                    val r = apply(acc!!, b, op!!)
                    acc = r; display = calcFormat(r)
                } else if (b != null) acc = b
                op = o; typing = false
            }
            else -> {
                val v = display.toDoubleOrNull() ?: 0.0
                when (k) {
                    "sin" -> setDisplay(Math.sin(Math.toRadians(v)))
                    "cos" -> setDisplay(Math.cos(Math.toRadians(v)))
                    "tan" -> setDisplay(Math.tan(Math.toRadians(v)))
                    "ln" -> setDisplay(Math.log(v))
                    "log" -> setDisplay(Math.log10(v))
                    "\u221a" -> setDisplay(Math.sqrt(v))
                    "x\u00b2" -> setDisplay(v * v)
                    "1/x" -> setDisplay(if (v == 0.0) Double.NaN else 1.0 / v)
                    "\u03c0" -> { display = calcFormat(Math.PI); typing = false }
                    else -> {
                        if (typing) {
                            if (k == ".") {
                                if (!display.contains(".")) display += "."
                            } else display = if (display == "0") k else display + k
                        } else {
                            display = if (k == ".") "0." else k
                            typing = true
                        }
                    }
                }
            }
        }
    }

    Column(
        modifier = Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(12.dp),
        verticalArrangement = Arrangement.spacedBy(8.dp)
    ) {
        Card(modifier = Modifier.fillMaxWidth()) {
            Text(
                text = display,
                modifier = Modifier.fillMaxWidth().padding(horizontal = 16.dp, vertical = 20.dp),
                fontSize = 36.sp, fontWeight = FontWeight.Bold, textAlign = TextAlign.End, maxLines = 1
            )
        }
        Row(
            modifier = Modifier.fillMaxWidth().horizontalScroll(rememberScrollState()),
            horizontalArrangement = Arrangement.spacedBy(6.dp)
        ) {
            listOf("sin", "cos", "tan", "ln", "log", "\u221a", "x\u00b2", "1/x", "\u03c0", "^").forEach { f ->
                OutlinedButton(onClick = { onKey(f) }, modifier = Modifier.height(44.dp)) {
                    Text(f, fontSize = 14.sp)
                }
            }
        }
        listOf(
            listOf("C", "\u232b", "%", "\u00f7"),
            listOf("7", "8", "9", "\u00d7"),
            listOf("4", "5", "6", "-"),
            listOf("1", "2", "3", "+"),
            listOf("\u00b1", "0", ".", "=")
        ).forEach { row ->
            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                row.forEach { k ->
                    Button(onClick = { onKey(k) }, modifier = Modifier.weight(1f).height(52.dp)) {
                        Text(k, fontSize = 18.sp, fontWeight = FontWeight.Bold)
                    }
                }
            }
        }
    }
}

// ================= ابزار: تبدیل دما =================

@Composable
private fun TempScreen() {
    var unitIdx by rememberSaveable { mutableStateOf(0) }
    var text by rememberSaveable { mutableStateOf("") }
    val units = listOf("C", "F", "K")
    val unitNames = listOf(
        tr("سلسیوس", "Celsius", "سلسيوس"),
        tr("فارنهایت", "Fahrenheit", "فارنهایت"),
        tr("کلوین", "Kelvin", "كلفن")
    )
    val v = asciiDigits(text).toDoubleOrNull()
    val c = when {
        v == null -> null
        unitIdx == 0 -> v
        unitIdx == 1 -> (v - 32.0) * 5.0 / 9.0
        else -> v - 273.15
    }
    val outs = if (c != null) listOf(
        unitNames[0] to calcFormat(c),
        unitNames[1] to calcFormat(c * 9.0 / 5.0 + 32.0),
        unitNames[2] to calcFormat(c + 273.15)
    ) else null

    Column(
        modifier = Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(12.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        Text(tr("تبدیل دما", "Temperature", "تحويل الحرارة"),
            style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold)
        Row(modifier = Modifier.fillMaxWidth().horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            unitNames.forEachIndexed { i, n ->
                FilterChip(selected = unitIdx == i, onClick = { unitIdx = i }, label = { Text(n) })
            }
        }
        OutlinedTextField(
            value = text, onValueChange = { text = it },
            label = { Text(tr("مقدار", "Value", "القيمة")) },
            singleLine = true,
            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal),
            modifier = Modifier.fillMaxWidth()
        )
        if (outs != null) Card(modifier = Modifier.fillMaxWidth()) {
            Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                outs.forEach { (name, valStr) ->
                    Text(name + ": " + valStr, style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
                }
            }
        }
    }
}

// ================= ابزار: کارکرد و دستمزد =================

private fun parseHm(s: String): Int? {
    val parts = asciiDigits(s).trim().split(':')
    if (parts.size != 2) return null
    val h = parts[0].toIntOrNull() ?: return null
    val m = parts[1].toIntOrNull() ?: return null
    if (h !in 0..23 || m !in 0..59) return null
    return h * 60 + m
}

@Composable
private fun WorkTimeScreen() {
    var startText by rememberSaveable { mutableStateOf("08:00") }
    var endText by rememberSaveable { mutableStateOf("17:00") }
    var rateText by rememberSaveable { mutableStateOf("") }
    val sm = parseHm(startText)
    val em = parseHm(endText)
    val rate = asciiDigits(rateText).toDoubleOrNull()
    val minutes = if (sm != null && em != null) ((em - sm + 1440) % 1440) else null
    val hours = minutes?.let { it / 60.0 }
    val wage = if (hours != null && rate != null) hours * rate else null

    Column(
        modifier = Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(12.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        Text(tr("کارکرد و دستمزد ساعتی", "Hours & wages", "ساعات العمل والأجر"),
            style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold)
        OutlinedTextField(startText, { startText = it }, label = { Text(tr("ساعت شروع", "Start", "البداية")) },
            placeholder = { Text("08:00") }, singleLine = true, modifier = Modifier.fillMaxWidth())
        OutlinedTextField(endText, { endText = it }, label = { Text(tr("ساعت پایان", "End", "النهاية")) },
            placeholder = { Text("17:00") }, singleLine = true, modifier = Modifier.fillMaxWidth())
        OutlinedTextField(rateText, { rateText = it }, label = { Text(tr("نرخ هر ساعت", "Rate per hour", "أجر الساعة")) },
            singleLine = true, keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal), modifier = Modifier.fillMaxWidth())
        if (minutes != null) Card(modifier = Modifier.fillMaxWidth()) {
            Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                Text(tr("کارکرد", "Hours worked", "ساعات العمل") + ": " +
                        String.format(java.util.Locale.US, "%d:%02d", minutes / 60, minutes % 60) +
                        tr(" ساعت", " h", " س"),
                    style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold, color = MaterialTheme.colorScheme.primary)
                if (wage != null) Text(tr("دستمزد", "Wages", "الأجر") + ": " + formatMoney(wage.toLong()),
                    style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
            }
        }
    }
}
