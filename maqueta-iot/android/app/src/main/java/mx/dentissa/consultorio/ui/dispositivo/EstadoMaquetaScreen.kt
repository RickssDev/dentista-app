package mx.dentissa.consultorio.ui.dispositivo

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.Wifi
import androidx.compose.material.icons.outlined.WifiOff
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.tooling.preview.Preview
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import mx.dentissa.consultorio.R
import mx.dentissa.consultorio.data.model.EstadoDispositivo
import mx.dentissa.consultorio.ui.comun.Cargando
import mx.dentissa.consultorio.ui.comun.ErrorConReintento
import mx.dentissa.consultorio.ui.theme.ConsultorioTheme
import mx.dentissa.consultorio.ui.theme.Dimens
import mx.dentissa.consultorio.ui.theme.Exito
import mx.dentissa.consultorio.ui.theme.Fondo
import mx.dentissa.consultorio.ui.theme.Peligro
import mx.dentissa.consultorio.ui.theme.Texto
import mx.dentissa.consultorio.ui.theme.TextoSecundario
import mx.dentissa.consultorio.util.Formato

@Composable
fun EstadoMaquetaScreen(viewModel: EstadoMaquetaViewModel) {
    val estado by viewModel.estado.collectAsStateWithLifecycle()
    when (val e = estado) {
        EstadoMaquetaUi.Cargando -> Cargando()
        is EstadoMaquetaUi.Error -> ErrorConReintento(e.mensaje, viewModel::refrescar)
        is EstadoMaquetaUi.Listo -> EstadoMaquetaContenido(e.dispositivo)
    }
}

@Composable
private fun EstadoMaquetaContenido(d: EstadoDispositivo) {
    val color = if (d.enLinea) Exito else Peligro
    Column(
        Modifier
            .fillMaxSize()
            .padding(Dimens.margenPantalla),
        verticalArrangement = Arrangement.spacedBy(Dimens.espacio),
    ) {
        Card(
            modifier = Modifier.semantics(mergeDescendants = true) { liveRegion = LiveRegionMode.Polite },
            shape = RoundedCornerShape(Dimens.radio),
            colors = CardDefaults.cardColors(containerColor = Fondo, contentColor = Texto),
            border = BorderStroke(Dimens.espacioChico / 4, color),
        ) {
            Row(Modifier.fillMaxWidth().padding(Dimens.margenPantalla), verticalAlignment = Alignment.CenterVertically) {
                Icon(if (d.enLinea) Icons.Outlined.Wifi else Icons.Outlined.WifiOff, contentDescription = null, tint = color, modifier = Modifier.size(Dimens.toqueMinimo))
                Spacer(Modifier.width(Dimens.espacio))
                Column {
                    Text(
                        stringResource(if (d.enLinea) R.string.maqueta_en_linea else R.string.maqueta_sin_conexion),
                        style = MaterialTheme.typography.headlineSmall,
                    )
                    Text(
                        stringResource(R.string.maqueta_ultimo_latido, Formato.horaDeInstante(d.ultimoLatido)),
                        style = MaterialTheme.typography.bodyLarge,
                    )
                }
            }
        }
        Text(stringResource(R.string.maqueta_comandos, d.comandosPendientes), style = MaterialTheme.typography.titleMedium)
        Text(stringResource(R.string.maqueta_ayuda), style = MaterialTheme.typography.bodyMedium, color = TextoSecundario)
    }
}

@Preview(showBackground = true)
@Composable
private fun EstadoMaquetaPreview() {
    ConsultorioTheme { EstadoMaquetaContenido(EstadoDispositivo(false, "2026-02-10T08:57:00-06:00", 1)) }
}
