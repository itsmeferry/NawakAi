package com.nawakai.fsw.components

import android.graphics.BitmapFactory
import android.util.LruCache
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import com.nawakai.fsw.state.NawakExpression
import com.nawakai.fsw.theme.NawakLauncherPalette
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

private object NawakExpressionBitmapCache {
    private val cache = LruCache<String, ImageBitmap>(56)
    fun get(key: String): ImageBitmap? = cache.get(key)
    fun put(key: String, bmp: ImageBitmap) {
        cache.put(key, bmp)
    }
}

@Composable
fun NawakMascotAvatar(
    size: Dp,
    palette: NawakLauncherPalette = NawakLauncherPalette.AURORA_SIGNATURE,
    expression: NawakExpression = NawakExpression.HOPEFUL,
    framed: Boolean = false,
    frameSize: Dp = size + 12.dp,
    frameCorner: Dp = 18.dp,
    modifier: Modifier = Modifier
) {
    val context = LocalContext.current
    val cacheKey = "${palette.assetKey}/${expression.id}"
    var exprBitmap by remember(cacheKey) {
        mutableStateOf(
            if (expression == NawakExpression.DEFAULT) null else NawakExpressionBitmapCache.get(cacheKey)
        )
    }

    LaunchedEffect(cacheKey) {
        if (expression != NawakExpression.DEFAULT && exprBitmap == null) {
            val loaded = withContext(Dispatchers.IO) {
                runCatching {
                    context.assets.open("expressions/${palette.assetKey}/${expression.id}.webp").use { stream ->
                        BitmapFactory.decodeStream(stream)?.asImageBitmap()
                    }
                }.getOrNull()
            }
            if (loaded != null) {
                NawakExpressionBitmapCache.put(cacheKey, loaded)
                exprBitmap = loaded
            }
        }
    }

    val content: @Composable () -> Unit = {
        val bmp = exprBitmap
        if (bmp != null) {
            Image(
                bitmap = bmp,
                contentDescription = "NawakAi Mascot (${expression.label})",
                contentScale = ContentScale.Fit,
                modifier = Modifier.size(size)
            )
        } else {
            Image(
                painter = painterResource(id = palette.mascotDrawableRes),
                contentDescription = "NawakAi Mascot",
                contentScale = ContentScale.Fit,
                modifier = Modifier.size(size)
            )
        }
    }

    if (framed) {
        Box(
            contentAlignment = Alignment.Center,
            modifier = modifier
                .size(frameSize)
                .clip(RoundedCornerShape(frameCorner))
                .background(Color.White)
                .border(1.dp, Color.Black.copy(alpha = 0.08f), RoundedCornerShape(frameCorner))
        ) {
            content()
        }
    } else {
        Box(contentAlignment = Alignment.Center, modifier = modifier.size(size)) {
            content()
        }
    }
}
