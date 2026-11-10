package mx.dentissa.consultorio.ui.escaner

import androidx.annotation.StringRes
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.Cancel
import androidx.compose.material.icons.outlined.CheckCircle
import androidx.compose.material.icons.outlined.CloudOff
import androidx.compose.material.icons.outlined.DoorFront
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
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
import mx.dentissa.consultorio.data.model.CitaResumen
import mx.dentissa.consultorio.ui.theme.Dimens
import mx.dentissa.consultorio.ui.theme.Exito
import mx.dentissa.consultorio.ui.theme.Fondo
import mx.dentissa.consultorio.ui.theme.Peligro
import mx.dentissa.consultorio.ui.theme.Texto
import mx.dentissa.consultorio.ui.theme.TextoSecundario
import mx.dentissa.consultorio.util.Formato

enum class TipoResultado { APROBADO, RECHAZADO, ERROR }

/** Lo que muestra la tarjeta, calculado sin Compose para poder probarlo (K2: texto + icono). */
data class PresentacionResultado(
    val tipo: TipoResultado,
    @param:StringRes val titulo: Int,
    @param:StringRes val detalle: Int?,
    val mensajeError: String?,
    val icono: ImageVector,
    val cita: CitaResumen?,
    val mostrarPuerta: Boolean,
)

fun presentacion(estado: EscanerEstado): PresentacionResultado? = when (estado) {
    is EscanerEstado.Listo -> {
        val r = estado.resultado
        if (r.aprobado) {
            PresentacionResultado(TipoResultado.APROBADO, R.string.resultado_aprobado, null, null, Icons.Outlined.CheckCircle, r.cita, true)
        } else {
            val mensaje = MotivoMensaje.de(r.motivo)
            PresentacionResultado(TipoResultado.RECHAZADO, R.string.resultado_rechazado, mensaje.texto, null, mensaje.icono, r.cita, false)
        }
    }
    is EscanerEstado.Error ->
        PresentacionResultado(TipoResultado.ERROR, R.string.error_red, null, estado.mensaje, Icons.Outlined.CloudOff, null, false)
    else -> null
}

/** Tarjeta grande del resultado (design.md → TarjetaResultado): borde e icono de color, texto en `--color-text`. */
@Composable
fun TarjetaResultado(p: PresentacionResultado, modifier: Modifier = Modifier) {
    val color = when (p.tipo) {
        TipoResultado.APROBADO -> Exito
        TipoResultado.RECHAZADO, TipoResultado.ERROR -> Peligro
    }
    Card(
        modifier = modifier
            .fillMaxWidth()
            .semantics(mergeDescendants = true) { liveRegion = LiveRegionMode.Assertive },
        shape = RoundedCornerShape(Dimens.radio),
        colors = CardDefaults.cardColors(containerColor = Fondo, contentColor = Texto),
        border = BorderStroke(Dimens.espacioChico / 2, color),
    ) {
        Column(
            Modifier
                .fillMaxWidth()
                .padding(Dimens.espacioGrande),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.spacedBy(Dimens.espacioChico),
        ) {
            Icon(p.icono, contentDescription = null, tint = color, modifier = Modifier.size(Dimens.toqueMinimo + Dimens.espacioGrande))
            Text(stringResource(p.titulo), style = MaterialTheme.typography.headlineMedium, textAlign = TextAlign.Center)
            p.detalle?.let { Text(stringResource(it), style = MaterialTheme.typography.bodyLarge, textAlign = TextAlign.Center) }
            p.mensajeError?.let { Text(it, style = MaterialTheme.typography.bodyLarge, textAlign = TextAlign.Center) }
            p.cita?.let { cita ->
                Text(
                    stringResource(R.string.resultado_cita, cita.paciente, cita.folio, Formato.hora(cita.hora)),
                    style = MaterialTheme.typography.titleMedium,
                    color = TextoSecundario,
                    textAlign = TextAlign.Center,
                )
            }
            if (p.mostrarPuerta) {
                Icon(Icons.Outlined.DoorFront, contentDescription = null, tint = Texto)
                Text(stringResource(R.string.resultado_puerta), style = MaterialTheme.typography.titleMedium)
            }
        }
    }
}
