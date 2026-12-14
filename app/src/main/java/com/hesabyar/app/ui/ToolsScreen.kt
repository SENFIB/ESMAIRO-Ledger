package com.hesabyar.app.ui

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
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
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp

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
