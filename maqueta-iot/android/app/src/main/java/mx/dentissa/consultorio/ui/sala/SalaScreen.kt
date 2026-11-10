package mx.dentissa.consultorio.ui.sala

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.Air
import androidx.compose.material.icons.outlined.Lightbulb
import androidx.compose.material.icons.outlined.LightbulbCircle
import androidx.compose.material.icons.outlined.SensorsOff
import androidx.compose.material.icons.outlined.WifiOff
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.tooling.preview.Preview
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import mx.dentissa.consultorio.R
import mx.dentissa.consultorio.data.model.Asiento
import mx.dentissa.consultorio.data.model.CitaResumen
import mx.dentissa.consultorio.data.model.EstadoDispositivo
import mx.dentissa.consultorio.data.model.Sala
import mx.dentissa.consultorio.data.model.Ventilador
import mx.dentissa.consultorio.ui.comun.Aviso
import mx.dentissa.consultorio.ui.comun.Cargando
import mx.dentissa.consultorio.ui.comun.ErrorConReintento
import mx.dentissa.consultorio.ui.comun.Vacio
import mx.dentissa.consultorio.ui.theme.Borde
import mx.dentissa.consultorio.ui.theme.ConsultorioTheme
import mx.dentissa.consultorio.ui.theme.Dimens
import mx.dentissa.consultorio.ui.theme.Fondo
import mx.dentissa.consultorio.ui.theme.RosaClaro
import mx.dentissa.consultorio.ui.theme.Superficie
import mx.dentissa.consultorio.ui.theme.Texto
import mx.dentissa.consultorio.ui.theme.TextoSecundario
import mx.dentissa.consultorio.util.Formato

@Composable
fun SalaScreen(viewModel: SalaViewModel) {
    val estado by viewModel.estado.collectAsStateWithLifecycle()
    when {
        estado.cargando -> Cargando()
        estado.sala == null -> ErrorConReintento(estado.error ?: stringResource(R.string.error_red), viewModel::refrescar)
        else -> SalaContenido(estado.sala!!, estado.desactualizada)
    }
}

@Composable
private fun SalaContenido(sala: Sala, desactualizada: Boolean) {
    Column(
        Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(Dimens.margenPantalla),
        verticalArrangement = Arrangement.spacedBy(Dimens.espacio),
    ) {
        if (!sala.dispositivo.enLinea) {
            Aviso(
                stringResource(R.string.sala_sin_conexion, Formato.horaDeInstante(sala.dispositivo.ultimoLatido)),
                icono = Icons.Outlined.WifiOff,
            )
        }
        if (desactualizada) Aviso(stringResource(R.string.sala_desactualizada), icono = Icons.Outlined.WifiOff)

        Text(
            stringResource(R.string.sala_ocupacion, sala.ocupacion, sala.capacidad),
            style = MaterialTheme.typography.titleLarge,
        )
        cuadricula(sala).forEach { fila ->
            Row(horizontalArrangement = Arrangement.spacedBy(Dimens.espacioChico)) {
                fila.forEach { asiento ->
                    if (asiento != null) CeldaAsiento(asiento, Modifier.weight(1f)) else Spacer(Modifier.weight(1f))
                }
            }
        }

        Text(stringResource(R.string.sala_en_espera), style = MaterialTheme.typography.titleMedium)
        if (sala.enEspera.isEmpty()) {
            Vacio(stringResource(R.string.sala_vacia))
        } else {
            sala.enEspera.forEach { FilaEspera(it) }
        }
    }
}

/** Celda de un asiento (design.md → CeldaAsiento): estado con texto e iconos, nunca solo color. */
@Composable
private fun CeldaAsiento(asiento: Asiento, modifier: Modifier = Modifier) {
    val estadoTexto = when {
        !asiento.habilitado -> stringResource(R.string.sala_sin_sensor)
        asiento.ocupado -> stringResource(R.string.sala_asiento_ocupado)
        else -> stringResource(R.string.sala_asiento_libre)
    }
    val luzTexto = stringResource(if (asiento.ocupado) R.string.sala_luz_encendida else R.string.sala_luz_apagada)
    val ventiladorTexto = asiento.ventilador?.let {
        stringResource(if (it.encendido) R.string.sala_ventilador_encendido else R.string.sala_ventilador_apagado, it.codigo)
    }
    val fondo = if (asiento.ocupado && asiento.habilitado) RosaClaro else Fondo
    val borde = if (asiento.habilitado) TextoSecundario else Borde
    val descripcion = listOfNotNull(asiento.codigo, estadoTexto, luzTexto.takeIf { asiento.habilitado }, ventiladorTexto).joinToString(", ")
    Card(
        modifier = modifier
            .heightIn(min = Dimens.tarjetaAccionAlto)
            .semantics(mergeDescendants = true) { contentDescription = descripcion },
        shape = RoundedCornerShape(Dimens.radio),
        colors = CardDefaults.cardColors(containerColor = fondo, contentColor = Texto),
        border = BorderStroke(1.dp, borde),
    ) {
        Column(Modifier.padding(Dimens.espacioChico)) {
            Text(asiento.codigo, style = MaterialTheme.typography.titleMedium)
            // Texto secundario nunca sobre --primary-100 (design.md): en celdas ocupadas todo va en --color-text
            Text(
                estadoTexto,
                style = MaterialTheme.typography.labelMedium,
                color = if (asiento.ocupado) Texto else TextoSecundario,
            )
            if (asiento.habilitado) {
                Row {
                    Icon(
                        if (asiento.ocupado) Icons.Outlined.Lightbulb else Icons.Outlined.LightbulbCircle,
                        contentDescription = null,
                        modifier = Modifier.size(Dimens.espacioGrande),
                    )
                    if (asiento.ventilador != null) {
                        Spacer(Modifier.width(Dimens.espacioChico / 2))
                        Icon(Icons.Outlined.Air, contentDescription = null, modifier = Modifier.size(Dimens.espacioGrande))
                    }
                }
                ventiladorTexto?.let { Text(it, style = MaterialTheme.typography.labelSmall, color = Texto) }
            } else {
                Icon(Icons.Outlined.SensorsOff, contentDescription = null, modifier = Modifier.size(Dimens.espacioGrande), tint = TextoSecundario)
            }
        }
    }
}

@Composable
private fun FilaEspera(cita: CitaResumen) {
    Card(
        shape = RoundedCornerShape(Dimens.radio),
        colors = CardDefaults.cardColors(containerColor = Superficie, contentColor = Texto),
    ) {
        Row(Modifier.fillMaxWidth().padding(Dimens.espacio)) {
            Text(Formato.hora(cita.hora), style = MaterialTheme.typography.titleSmall, modifier = Modifier.width(Dimens.toqueMinimo + Dimens.espacioChico))
            Text(cita.paciente, style = MaterialTheme.typography.bodyLarge, modifier = Modifier.weight(1f))
            Text(cita.folio, style = MaterialTheme.typography.bodySmall, color = TextoSecundario)
        }
    }
}

@Preview(showBackground = true)
@Composable
private fun SalaPreview() {
    ConsultorioTheme {
        SalaContenido(
            Sala(
                "C1", 6, 2,
                listOf(
                    Asiento("A1", true, true, Ventilador("V1", true)), Asiento("A2", true, false, null),
                    Asiento("A3", true, true, Ventilador("V3", true)), Asiento("A4", true, false, null),
                    Asiento("A5", false, false, null), Asiento("A6", false, false, null),
                ),
                listOf(CitaResumen(1, "C001", "Juan P.", "09:00"), CitaResumen(5, "C005", "Sandra M.", "11:00")),
                null,
                EstadoDispositivo(false, "2026-02-10T08:59:00-06:00", 1),
            ),
            desactualizada = false,
        )
    }
}
