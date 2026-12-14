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
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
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
)

@Composable
fun ToolsScreen(vm: MainViewModel, regionType: CalendarType) {
    var selected by rememberSaveable { mutableStateOf("") }
    val boxes = toolBoxes()
    val current = boxes.firstOrNull { it.key == selected }

    // زدن دوباره تب «ابزار» از پایین → بازگشت به صفحه اصلی ابزارها
    LaunchedEffect(toolsResetSignal.value) {
        if (toolsResetSignal.value > 0) selected = ""
    }

    BackHandler(enabled = current != null) { selected = "" }

    if (current == null) {
        ToolsGrid(boxes = boxes, onPick = { selected = it })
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
private fun ToolsGrid(boxes: List<ToolBox>, onPick: (String) -> Unit) {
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
                        modifier = Modifier.weight(1f),
                        onClick = { onPick(tool.key) }
                    )
                }
                // اگر ردیف تک‌تک بود، جای خالی پر نشود
                repeat(2 - rowItems.size) { Spacer(modifier = Modifier.weight(1f)) }
            }
        }
    }
}

@Composable
private fun ToolCard(tool: ToolBox, modifier: Modifier = Modifier, onClick: () -> Unit) {
    Card(
        modifier = modifier.clickable { onClick() },
        shape = RoundedCornerShape(18.dp)
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(vertical = 20.dp, horizontal = 10.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.spacedBy(6.dp)
        ) {
            Text(
                text = tool.glyph,
                style = MaterialTheme.typography.headlineMedium,
                textAlign = TextAlign.Center
            )
            Text(
                text = tool.title,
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
    return if (r == Math.floor(r)) String.format(java.util.Locale.US, "%.0f", r)
    else java.math.BigDecimal(r).stripTrailingZeros().toPlainString()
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

    val modes = listOf(
        tr("X + Y\u066a", "X + Y%", "س + ي٪"),
        tr("تخفیف Y\u066a از X", "Y% off X", "خصم ي٪ من س"),
        tr("Y چند درصد X؟", "Y is what % of X", "نسبة ي إلى س"),
        tr("مالیات ۹\u066a بر X", "VAT 9% on X", "ضريبة ٩٪ على س")
    )
    val x = asciiDigits(xText).toDoubleOrNull()
    val y = asciiDigits(yText).toDoubleOrNull()
    val result = when (mode) {
        0 -> if (x != null && y != null) calcFormat(x * (1 + y / 100)) else null
        1 -> if (x != null && y != null) calcFormat(x * (1 - y / 100)) else null
        2 -> if (x != null && y != null && x != 0.0) calcFormat(y / x * 100) + "%" else null
        else -> if (x != null) calcFormat(x * 1.09) else null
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
    var amountText by rememberSaveable { mutableStateOf("") }
    var rateText by rememberSaveable { mutableStateOf("") }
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
            onValueChange = { rateText = it },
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
