package mx.dentissa.consultorio.ui.citas

import androidx.annotation.StringRes
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.Block
import androidx.compose.material.icons.outlined.CheckCircle
import androidx.compose.material.icons.outlined.MedicalServices
import androidx.compose.material.icons.outlined.QrCodeScanner
import androidx.compose.material.icons.outlined.Schedule
import androidx.compose.material.icons.outlined.Weekend
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.ExtendedFloatingActionButton
import androidx.compose.material3.FilterChip
import androidx.compose.material3.FilterChipDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.tooling.preview.Preview
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import mx.dentissa.consultorio.R
import mx.dentissa.consultorio.data.model.CitaResumen
import mx.dentissa.consultorio.data.model.Etapa
import mx.dentissa.consultorio.ui.comun.Cargando
import mx.dentissa.consultorio.ui.comun.ErrorConReintento
import mx.dentissa.consultorio.ui.comun.Vacio
import mx.dentissa.consultorio.util.Formato
import mx.dentissa.consultorio.ui.theme.Borde
import mx.dentissa.consultorio.ui.theme.ConsultorioTheme
import mx.dentissa.consultorio.ui.theme.Dimens
import mx.dentissa.consultorio.ui.theme.Fondo
import mx.dentissa.consultorio.ui.theme.RosaClaro
import mx.dentissa.consultorio.ui.theme.Texto
import mx.dentissa.consultorio.ui.theme.TextoSecundario

/** Texto e icono de cada etapa: el estado nunca depende solo del color (P16). */
data class EtapaUi(@param:StringRes val texto: Int, val icono: ImageVector)

fun etapaUi(etapa: Etapa?): EtapaUi = when (etapa) {
    Etapa.PROGRAMADA, null -> EtapaUi(R.string.etapa_programada, Icons.Outlined.Schedule)
    Etapa.EN_SALA -> EtapaUi(R.string.etapa_en_sala, Icons.Outlined.Weekend)
    Etapa.EN_CONSULTA -> EtapaUi(R.string.etapa_en_consulta, Icons.Outlined.MedicalServices)
    Etapa.ATENDIDA -> EtapaUi(R.string.etapa_atendida, Icons.Outlined.CheckCircle)
    Etapa.CANCELADA -> EtapaUi(R.string.etapa_cancelada, Icons.Outlined.Block)
}

@Composable
fun CitasHoyScreen(viewModel: CitasHoyViewModel, alAbrirCita: (Int) -> Unit, alEscanear: () -> Unit) {
    val estado by viewModel.estado.collectAsStateWithLifecycle()
    CitasHoyContenido(estado, viewModel::filtrar, viewModel::cargar, alAbrirCita, alEscanear)
}

@Composable
private fun CitasHoyContenido(
    estado: CitasHoyEstado,
    alFiltrar: (Etapa?) -> Unit,
    alReintentar: () -> Unit,
    alAbrirCita: (Int) -> Unit,
    alEscanear: () -> Unit,
) {
    Box(Modifier.fillMaxSize()) {
        Column(Modifier.fillMaxSize()) {
            Row(
                Modifier
                    .horizontalScroll(rememberScrollState())
                    .padding(horizontal = Dimens.margenPantalla, vertical = Dimens.espacioChico),
                horizontalArrangement = Arrangement.spacedBy(Dimens.espacioChico),
            ) {
                (listOf<Etapa?>(null) + Etapa.entries).forEach { etapa ->
                    FilterChip(
                        selected = estado.filtro == etapa,
                        onClick = { alFiltrar(etapa) },
                        label = { Text(stringResource(etapa?.let { etapaUi(it).texto } ?: R.string.etapa_todas)) },
                        leadingIcon = etapa?.let { { Icon(etapaUi(it).icono, contentDescription = null, Modifier.size(Dimens.espacioGrande)) } },
                        colors = FilterChipDefaults.filterChipColors(selectedContainerColor = RosaClaro, selectedLabelColor = Texto),
                        modifier = Modifier.heightIn(min = Dimens.toqueMinimo),
                    )
                }
            }
            when {
                estado.cargando && estado.citas.isEmpty() -> Cargando()
                estado.error != null -> ErrorConReintento(estado.error, alReintentar)
                estado.citas.isEmpty() -> Vacio(
                    stringResource(if (estado.filtro == null) R.string.citas_vacio else R.string.citas_vacio_filtro),
                )
                else -> LazyColumn(
                    contentPadding = PaddingValues(
                        start = Dimens.margenPantalla, end = Dimens.margenPantalla,
                        bottom = Dimens.toqueMinimo + Dimens.espacioGrande * 2,
                    ),
                    verticalArrangement = Arrangement.spacedBy(Dimens.espacioChico),
                ) {
                    items(estado.citas, key = { it.idCita }) { cita -> FilaCita(cita) { alAbrirCita(cita.idCita) } }
                }
            }
        }
        ExtendedFloatingActionButton(
            onClick = alEscanear,
            icon = { Icon(Icons.Outlined.QrCodeScanner, contentDescription = null) },
            text = { Text(stringResource(R.string.menu_escanear)) },
            modifier = Modifier
                .align(Alignment.BottomEnd)
                .padding(Dimens.margenPantalla)
                .heightIn(min = Dimens.toqueMinimo),
        )
    }
}

@Composable
private fun FilaCita(cita: CitaResumen, alPulsar: () -> Unit) {
    val etapa = etapaUi(cita.etapa)
    Card(
        onClick = alPulsar,
        modifier = Modifier
            .fillMaxWidth()
            .heightIn(min = Dimens.toqueMinimo),
        shape = RoundedCornerShape(Dimens.radio),
        colors = CardDefaults.cardColors(containerColor = Fondo, contentColor = Texto),
        border = BorderStroke(1.dp, Borde),
    ) {
        Row(Modifier.padding(Dimens.espacio), verticalAlignment = Alignment.CenterVertically) {
            Text(Formato.hora(cita.hora), style = MaterialTheme.typography.titleLarge, modifier = Modifier.width(Dimens.toqueMinimo + Dimens.espacioGrande))
            Column(Modifier.weight(1f)) {
                Text(cita.paciente, style = MaterialTheme.typography.titleMedium)
                Text(stringResource(R.string.citas_folio, cita.folio), style = MaterialTheme.typography.bodySmall, color = TextoSecundario)
            }
            Spacer(Modifier.width(Dimens.espacioChico))
            Icon(etapa.icono, contentDescription = null, tint = Texto)
            Spacer(Modifier.width(Dimens.espacioChico / 2))
            Text(stringResource(etapa.texto), style = MaterialTheme.typography.labelMedium)
        }
    }
}

@Preview(showBackground = true)
@Composable
private fun CitasHoyPreview() {
    ConsultorioTheme {
        CitasHoyContenido(
            CitasHoyEstado(
                cargando = false,
                citas = listOf(
                    CitaResumen(1, "C001", "Juan P.", "09:00", etapa = Etapa.EN_SALA),
                    CitaResumen(2, "C002", "Luis S.", "09:30", etapa = Etapa.PROGRAMADA),
                ),
            ),
            {}, {}, {}, {},
        )
    }
}
