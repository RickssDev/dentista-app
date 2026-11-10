package mx.dentissa.consultorio.ui.consultorio

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.Logout
import androidx.compose.material.icons.outlined.Campaign
import androidx.compose.material.icons.outlined.MedicalServices
import androidx.compose.material.icons.outlined.MeetingRoom
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.tooling.preview.Preview
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import mx.dentissa.consultorio.R
import mx.dentissa.consultorio.data.model.Cita
import mx.dentissa.consultorio.data.model.CitaResumen
import mx.dentissa.consultorio.data.model.Etapa
import mx.dentissa.consultorio.ui.comun.Aviso
import mx.dentissa.consultorio.ui.comun.Cargando
import mx.dentissa.consultorio.ui.comun.ErrorConReintento
import mx.dentissa.consultorio.ui.theme.Borde
import mx.dentissa.consultorio.ui.theme.ConsultorioTheme
import mx.dentissa.consultorio.ui.theme.Dimens
import mx.dentissa.consultorio.ui.theme.Fondo
import mx.dentissa.consultorio.ui.theme.RosaClaro
import mx.dentissa.consultorio.ui.theme.Texto
import mx.dentissa.consultorio.ui.theme.TextoSecundario
import mx.dentissa.consultorio.util.Formato

@Composable
fun ConsultorioScreen(viewModel: ConsultorioViewModel) {
    val estado by viewModel.estado.collectAsStateWithLifecycle()
    when {
        estado.cargando -> Cargando()
        estado.error != null -> ErrorConReintento(estado.error!!, viewModel::refrescar)
        else -> ConsultorioContenido(
            estado,
            alLlamar = viewModel::llamarSiguiente,
            alPedirFinalizar = viewModel::pedirFinalizar,
        )
    }
    if (estado.pedirConfirmacion) {
        val nombre = estado.enConsulta?.paciente.orEmpty()
        AlertDialog(
            onDismissRequest = viewModel::cancelarFinalizar,
            title = { Text(stringResource(R.string.consultorio_confirmar_titulo)) },
            text = { Text(stringResource(R.string.consultorio_confirmar_texto, nombre)) },
            confirmButton = {
                TextButton(onClick = viewModel::confirmarFinalizar, modifier = Modifier.heightIn(min = Dimens.toqueMinimo)) {
                    Text(stringResource(R.string.confirmar))
                }
            },
            dismissButton = {
                TextButton(onClick = viewModel::cancelarFinalizar, modifier = Modifier.heightIn(min = Dimens.toqueMinimo)) {
                    Text(stringResource(R.string.cancelar))
                }
            },
        )
    }
}

@Composable
private fun ConsultorioContenido(estado: ConsultorioEstado, alLlamar: () -> Unit, alPedirFinalizar: () -> Unit) {
    Column(
        Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(Dimens.margenPantalla),
        verticalArrangement = Arrangement.spacedBy(Dimens.espacio),
    ) {
        Text(stringResource(R.string.consultorio_titulo, estado.consultorio), style = MaterialTheme.typography.headlineSmall)

        TarjetaEnConsulta(estado.enConsulta)

        val siguiente = estado.siguiente
        Text(
            if (siguiente != null) stringResource(R.string.consultorio_siguiente, siguiente.paciente, Formato.hora(siguiente.hora))
            else stringResource(R.string.consultorio_sin_siguiente),
            style = MaterialTheme.typography.titleMedium,
        )

        estado.aviso?.let { aviso ->
            Aviso(
                when (aviso) {
                    is AvisoConsultorio.Llamado -> stringResource(R.string.consultorio_llamado, aviso.paciente)
                    AvisoConsultorio.Finalizado -> stringResource(R.string.consultorio_finalizado)
                    is AvisoConsultorio.Fallo -> aviso.mensaje
                },
                icono = Icons.Outlined.Campaign,
            )
        }

        Button(
            onClick = alLlamar,
            enabled = estado.puedeLlamar,
            modifier = Modifier
                .fillMaxWidth()
                .heightIn(min = Dimens.toqueMinimo),
        ) {
            Icon(Icons.Outlined.MeetingRoom, contentDescription = null)
            Spacer(Modifier.width(Dimens.espacioChico))
            Text(stringResource(R.string.consultorio_llamar))
        }
        // El botón deshabilitado siempre dice por qué (CA14)
        when (estado.motivoNoLlamar) {
            MotivoNoLlamar.HAY_PACIENTE -> Text(stringResource(R.string.consultorio_motivo_ocupado), color = TextoSecundario)
            MotivoNoLlamar.SALA_VACIA -> Text(stringResource(R.string.consultorio_motivo_vacio), color = TextoSecundario)
            null -> Unit
        }
        OutlinedButton(
            onClick = alPedirFinalizar,
            enabled = estado.puedeFinalizar,
            modifier = Modifier
                .fillMaxWidth()
                .heightIn(min = Dimens.toqueMinimo),
        ) {
            Icon(Icons.AutoMirrored.Outlined.Logout, contentDescription = null)
            Spacer(Modifier.width(Dimens.espacioChico))
            Text(stringResource(R.string.consultorio_finalizar))
        }
    }
}

@Composable
private fun TarjetaEnConsulta(cita: Cita?) {
    Card(
        shape = RoundedCornerShape(Dimens.radio),
        colors = CardDefaults.cardColors(containerColor = if (cita != null) RosaClaro else Fondo, contentColor = Texto),
        border = BorderStroke(1.dp, Borde),
    ) {
        Row(Modifier.fillMaxWidth().padding(Dimens.margenPantalla), verticalAlignment = Alignment.CenterVertically) {
            Icon(Icons.Outlined.MedicalServices, contentDescription = null)
            Spacer(Modifier.width(Dimens.espacio))
            Column {
                if (cita != null) {
                    Text(stringResource(R.string.consultorio_en_consulta), style = MaterialTheme.typography.labelMedium)
                    Text(cita.paciente, style = MaterialTheme.typography.headlineSmall)
                    Text(
                        cita.folio + " · " + stringResource(R.string.consultorio_entrada, Formato.horaDeInstante(cita.entradaConsultorio)),
                        style = MaterialTheme.typography.bodyMedium,
                    )
                } else {
                    Text(stringResource(R.string.consultorio_libre), style = MaterialTheme.typography.titleLarge)
                }
            }
        }
    }
}

@Preview(showBackground = true)
@Composable
private fun ConsultorioPreview() {
    ConsultorioTheme {
        ConsultorioContenido(
            ConsultorioEstado(
                cargando = false,
                enConsulta = Cita(1, "C001", "Juan P.", "2026-02-10", "09:00", Etapa.EN_CONSULTA, entradaConsultorio = "2026-02-10T09:02:00-06:00"),
                siguiente = CitaResumen(5, "C005", "Sandra M.", "11:00"),
            ),
            {}, {},
        )
    }
}
