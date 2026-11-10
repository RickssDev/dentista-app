package mx.dentissa.consultorio.ui.escaner

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.QrCodeScanner
import androidx.compose.material3.Button
import androidx.compose.material3.Icon
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.tooling.preview.Preview
import mx.dentissa.consultorio.R
import mx.dentissa.consultorio.data.model.CitaResumen
import mx.dentissa.consultorio.data.model.Motivo
import mx.dentissa.consultorio.data.model.ResultadoValidacion
import mx.dentissa.consultorio.ui.theme.ConsultorioTheme
import mx.dentissa.consultorio.ui.theme.Dimens

/** Resultado del escaneo con "Escanear otro" (y "Reintentar" si fue un error de red). */
@Composable
fun ResultadoScreen(estado: EscanerEstado, alEscanearOtro: () -> Unit, alReintentar: () -> Unit) {
    val p = presentacion(estado) ?: return
    Column(
        Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(Dimens.margenPantalla),
        verticalArrangement = Arrangement.spacedBy(Dimens.espacio),
    ) {
        TarjetaResultado(p)
        if (p.tipo == TipoResultado.ERROR) {
            OutlinedButton(onClick = alReintentar, modifier = Modifier.fillMaxWidth().heightIn(min = Dimens.toqueMinimo)) {
                Text(stringResource(R.string.reintentar))
            }
        }
        Button(onClick = alEscanearOtro, modifier = Modifier.fillMaxWidth().heightIn(min = Dimens.toqueMinimo)) {
            Icon(Icons.Outlined.QrCodeScanner, contentDescription = null)
            Spacer(Modifier.width(Dimens.espacioChico))
            Text(stringResource(R.string.resultado_escanear_otro))
        }
    }
}

@Preview(showBackground = true)
@Composable
private fun ResultadoAprobadoPreview() {
    ConsultorioTheme {
        ResultadoScreen(
            EscanerEstado.Listo(ResultadoValidacion(true, null, CitaResumen(2, "C002", "Luis S.", "09:30"))),
            {}, {},
        )
    }
}

@Preview(showBackground = true)
@Composable
private fun ResultadoRechazadoPreview() {
    ConsultorioTheme {
        ResultadoScreen(
            EscanerEstado.Listo(ResultadoValidacion(false, Motivo.FUERA_DE_VENTANA, CitaResumen(5, "C005", "Sandra M.", "11:00"))),
            {}, {},
        )
    }
}
