package mx.dentissa.consultorio.ui.citas

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.Login
import androidx.compose.material.icons.automirrored.outlined.Logout
import androidx.compose.material.icons.outlined.CheckCircle
import androidx.compose.material.icons.outlined.Cancel
import androidx.compose.material.icons.outlined.History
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
import androidx.compose.ui.tooling.preview.Preview
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import mx.dentissa.consultorio.R
import mx.dentissa.consultorio.data.model.Cita
import mx.dentissa.consultorio.data.model.Etapa
import mx.dentissa.consultorio.data.model.EventoRecorrido
import mx.dentissa.consultorio.data.model.Motivo
import mx.dentissa.consultorio.data.model.Recorrido
import mx.dentissa.consultorio.data.model.TipoEvento
import mx.dentissa.consultorio.ui.comun.Cargando
import mx.dentissa.consultorio.ui.comun.ErrorConReintento
import mx.dentissa.consultorio.ui.comun.Vacio
import mx.dentissa.consultorio.ui.escaner.MotivoMensaje
import mx.dentissa.consultorio.util.Formato
import mx.dentissa.consultorio.ui.theme.Borde
import mx.dentissa.consultorio.ui.theme.ConsultorioTheme
import mx.dentissa.consultorio.ui.theme.Dimens
import mx.dentissa.consultorio.ui.theme.Exito
import mx.dentissa.consultorio.ui.theme.Peligro
import mx.dentissa.consultorio.ui.theme.Superficie
import mx.dentissa.consultorio.ui.theme.Texto
import mx.dentissa.consultorio.ui.theme.TextoSecundario

@Composable
fun DetalleCitaScreen(viewModel: DetalleCitaViewModel) {
    val estado by viewModel.estado.collectAsStateWithLifecycle()
    when (val e = estado) {
        DetalleEstado.Cargando -> Cargando()
        is DetalleEstado.Error -> ErrorConReintento(e.mensaje, viewModel::cargar)
        is DetalleEstado.Listo -> DetalleContenido(e.recorrido)
    }
}

@Composable
private fun DetalleContenido(recorrido: Recorrido) {
    val cita = recorrido.cita
    val etapa = etapaUi(cita.etapa)
    Column(
        Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(Dimens.margenPantalla),
        verticalArrangement = Arrangement.spacedBy(Dimens.espacio),
    ) {
        Card(
            shape = RoundedCornerShape(Dimens.radio),
            colors = CardDefaults.cardColors(containerColor = Superficie, contentColor = Texto),
            border = BorderStroke(1.dp, Borde),
        ) {
            Column(Modifier.fillMaxWidth().padding(Dimens.margenPantalla)) {
                Text(cita.paciente, style = MaterialTheme.typography.headlineSmall)
                Text(
                    stringResource(R.string.citas_folio, cita.folio) + " · " + Formato.hora(cita.hora),
                    style = MaterialTheme.typography.bodyLarge,
                    color = TextoSecundario,
                )
                Spacer(Modifier.width(Dimens.espacioChico))
                Row(verticalAlignment = Alignment.CenterVertically, modifier = Modifier.padding(top = Dimens.espacioChico)) {
                    Icon(etapa.icono, contentDescription = null)
                    Spacer(Modifier.width(Dimens.espacioChico))
                    Text(stringResource(etapa.texto), style = MaterialTheme.typography.titleSmall)
                }
            }
        }
        Text(stringResource(R.string.detalle_recorrido), style = MaterialTheme.typography.titleMedium)
        if (recorrido.eventos.isEmpty()) {
            Vacio(stringResource(R.string.detalle_sin_movimientos), icono = Icons.Outlined.History)
        } else {
            recorrido.eventos.forEach { FilaEvento(it) }
        }
    }
}

@Composable
private fun FilaEvento(evento: EventoRecorrido) {
    val (icono, color, texto) = when (evento.tipo) {
        TipoEvento.ESCANEO -> if (evento.aprobado == true) {
            Triple(Icons.Outlined.CheckCircle, Exito, stringResource(R.string.evento_escaneo_aprobado))
        } else {
            Triple(
                Icons.Outlined.Cancel, Peligro,
                stringResource(R.string.evento_escaneo_rechazado, stringResource(MotivoMensaje.de(evento.motivo).texto)),
            )
        }
        TipoEvento.CONSULTORIO_ENTRADA -> Triple(Icons.AutoMirrored.Outlined.Login, Texto, stringResource(R.string.evento_consultorio_entrada))
        TipoEvento.CONSULTORIO_SALIDA -> Triple(Icons.AutoMirrored.Outlined.Logout, Texto, stringResource(R.string.evento_consultorio_salida))
    }
    Row(verticalAlignment = Alignment.Top, modifier = Modifier.fillMaxWidth()) {
        Text(Formato.horaDeInstante(evento.en), style = MaterialTheme.typography.titleSmall, modifier = Modifier.width(Dimens.toqueMinimo + Dimens.espacioChico))
        Icon(icono, contentDescription = null, tint = color)
        Spacer(Modifier.width(Dimens.espacioChico))
        Text(texto, style = MaterialTheme.typography.bodyLarge, modifier = Modifier.weight(1f))
    }
}

@Preview(showBackground = true)
@Composable
private fun DetallePreview() {
    ConsultorioTheme {
        DetalleContenido(
            Recorrido(
                Cita(1, "C001", "Juan P.", "2026-02-10", "09:00", Etapa.ATENDIDA),
                listOf(
                    EventoRecorrido(TipoEvento.ESCANEO, "2026-02-10T08:40:00-06:00", false, Motivo.FUERA_DE_VENTANA),
                    EventoRecorrido(TipoEvento.ESCANEO, "2026-02-10T08:58:00-06:00", true),
                    EventoRecorrido(TipoEvento.CONSULTORIO_ENTRADA, "2026-02-10T09:02:00-06:00"),
                    EventoRecorrido(TipoEvento.CONSULTORIO_SALIDA, "2026-02-10T09:25:00-06:00"),
                ),
            ),
        )
    }
}
