package mx.dentissa.consultorio.ui.comun

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.KeyboardArrowRight
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.unit.dp
import mx.dentissa.consultorio.ui.theme.Borde
import mx.dentissa.consultorio.ui.theme.Dimens
import mx.dentissa.consultorio.ui.theme.Primario
import mx.dentissa.consultorio.ui.theme.Superficie
import mx.dentissa.consultorio.ui.theme.Texto
import mx.dentissa.consultorio.ui.theme.TextoSecundario

/** Tarjeta grande de acción (design.md: superficie, borde, icono + título, ≥ 72 dp). */
@Composable
fun TarjetaAccion(
    titulo: String,
    descripcion: String,
    icono: ImageVector,
    alPulsar: () -> Unit,
    modifier: Modifier = Modifier,
) {
    Card(
        onClick = alPulsar,
        modifier = modifier
            .fillMaxWidth()
            .heightIn(min = maxOf(Dimens.toqueMinimo, Dimens.tarjetaAccionAlto)),
        shape = RoundedCornerShape(Dimens.radio),
        colors = CardDefaults.cardColors(containerColor = Superficie, contentColor = Texto),
        border = BorderStroke(1.dp, Borde),
    ) {
        Row(
            Modifier
                .fillMaxWidth()
                .padding(Dimens.margenPantalla),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Icon(icono, contentDescription = null, tint = Primario)
            Spacer(Modifier.width(Dimens.espacio))
            Column(Modifier.weight(1f)) {
                Text(titulo, style = MaterialTheme.typography.titleMedium, color = Texto)
                Text(descripcion, style = MaterialTheme.typography.bodySmall, color = TextoSecundario)
            }
            Icon(Icons.AutoMirrored.Outlined.KeyboardArrowRight, contentDescription = null, tint = TextoSecundario)
        }
    }
}

