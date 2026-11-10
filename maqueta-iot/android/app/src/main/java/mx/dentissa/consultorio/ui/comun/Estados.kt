package mx.dentissa.consultorio.ui.comun

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.ErrorOutline
import androidx.compose.material.icons.outlined.Inbox
import androidx.compose.material.icons.outlined.Info
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.style.TextAlign
import mx.dentissa.consultorio.R
import mx.dentissa.consultorio.ui.theme.Dimens
import mx.dentissa.consultorio.ui.theme.Peligro
import mx.dentissa.consultorio.ui.theme.RosaMuyClaro
import mx.dentissa.consultorio.ui.theme.Texto
import mx.dentissa.consultorio.ui.theme.TextoSecundario

/** Estado de carga a pantalla completa, anunciado a lectores de pantalla. */
@Composable
fun Cargando(modifier: Modifier = Modifier) {
    val texto = stringResource(R.string.cargando)
    Box(
        modifier
            .fillMaxSize()
            .semantics { liveRegion = LiveRegionMode.Polite },
        contentAlignment = Alignment.Center,
    ) {
        Column(horizontalAlignment = Alignment.CenterHorizontally) {
            CircularProgressIndicator()
            Spacer(Modifier.size(Dimens.espacio))
            Text(texto, style = MaterialTheme.typography.bodyMedium, color = TextoSecundario)
        }
    }
}

/** Error con qué pasó y botón para reintentar (P16: texto + icono, aviso para lectores de pantalla). */
@Composable
fun ErrorConReintento(mensaje: String, alReintentar: () -> Unit, modifier: Modifier = Modifier) {
    Column(
        modifier
            .fillMaxSize()
            .padding(Dimens.margenPantalla)
            .semantics { liveRegion = LiveRegionMode.Assertive },
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.Center,
    ) {
        Icon(Icons.Outlined.ErrorOutline, contentDescription = null, tint = Peligro, modifier = Modifier.size(Dimens.toqueMinimo - Dimens.espacioChico))
        Spacer(Modifier.size(Dimens.espacio))
        Text(mensaje, style = MaterialTheme.typography.bodyLarge, color = Texto, textAlign = TextAlign.Center)
        Spacer(Modifier.size(Dimens.espacio))
        OutlinedButton(onClick = alReintentar, modifier = Modifier.heightIn(min = Dimens.toqueMinimo)) {
            Text(stringResource(R.string.reintentar))
        }
    }
}

/** Estado vacío con icono y texto. */
@Composable
fun Vacio(texto: String, modifier: Modifier = Modifier, icono: ImageVector = Icons.Outlined.Inbox) {
    Column(
        modifier
            .fillMaxWidth()
            .padding(vertical = Dimens.espacioGrande),
        horizontalAlignment = Alignment.CenterHorizontally,
    ) {
        Icon(icono, contentDescription = null, tint = TextoSecundario, modifier = Modifier.size(Dimens.toqueMinimo - Dimens.espacioChico))
        Spacer(Modifier.size(Dimens.espacioChico))
        Text(texto, style = MaterialTheme.typography.bodyLarge, color = TextoSecundario, textAlign = TextAlign.Center)
    }
}

/** Banda de aviso (p. ej. "Maqueta sin conexión"), anunciada a lectores de pantalla. */
@Composable
fun Aviso(texto: String, modifier: Modifier = Modifier, icono: ImageVector = Icons.Outlined.Info) {
    Row(
        modifier
            .fillMaxWidth()
            .background(RosaMuyClaro, RoundedCornerShape(Dimens.radio))
            .padding(Dimens.espacio)
            .semantics { liveRegion = LiveRegionMode.Polite },
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Icon(icono, contentDescription = null, tint = Texto)
        Spacer(Modifier.width(Dimens.espacioChico))
        Text(texto, style = MaterialTheme.typography.bodyMedium, color = Texto)
    }
}

