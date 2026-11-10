package mx.dentissa.consultorio.ui.registros

import androidx.compose.foundation.layout.Arrangement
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
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.KeyboardArrowLeft
import androidx.compose.material.icons.automirrored.outlined.KeyboardArrowRight
import androidx.compose.material.icons.outlined.Cancel
import androidx.compose.material.icons.outlined.CheckCircle
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.PrimaryScrollableTabRow
import androidx.compose.material3.Tab
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.style.TextAlign
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import mx.dentissa.consultorio.R
import mx.dentissa.consultorio.data.model.Registro
import mx.dentissa.consultorio.data.model.TipoRegistro
import mx.dentissa.consultorio.ui.comun.Cargando
import mx.dentissa.consultorio.ui.comun.ErrorConReintento
import mx.dentissa.consultorio.ui.comun.Vacio
import mx.dentissa.consultorio.ui.escaner.MotivoMensaje
import mx.dentissa.consultorio.ui.theme.Borde
import mx.dentissa.consultorio.ui.theme.Dimens
import mx.dentissa.consultorio.ui.theme.Exito
import mx.dentissa.consultorio.ui.theme.Peligro
import mx.dentissa.consultorio.ui.theme.TextoSecundario
import mx.dentissa.consultorio.util.Formato
import java.time.format.DateTimeFormatter
import java.util.Locale

private val TITULOS = mapOf(
    TipoRegistro.ENTRADAS to R.string.registros_entradas,
    TipoRegistro.ASIENTOS to R.string.registros_asientos,
    TipoRegistro.VENTILADORES to R.string.registros_ventiladores,
    TipoRegistro.CONSULTORIO to R.string.registros_consultorio,
)

private val FORMATO_DIA = DateTimeFormatter.ofPattern("EEEE d 'de' MMMM", Locale.forLanguageTag("es-MX"))

@Composable
fun RegistrosScreen(viewModel: RegistrosViewModel) {
    val estado by viewModel.estado.collectAsStateWithLifecycle()
    Column(Modifier.fillMaxSize()) {
        PrimaryScrollableTabRow(selectedTabIndex = TipoRegistro.entries.indexOf(estado.tipo), edgePadding = Dimens.margenPantalla) {
            TipoRegistro.entries.forEach { tipo ->
                Tab(
                    selected = tipo == estado.tipo,
                    onClick = { viewModel.elegirTipo(tipo) },
                    text = { Text(stringResource(TITULOS.getValue(tipo))) },
                    modifier = Modifier.heightIn(min = Dimens.toqueMinimo),
                )
            }
        }
        Row(
            Modifier
                .fillMaxWidth()
                .padding(horizontal = Dimens.espacioChico),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            IconButton(onClick = viewModel::diaAnterior, modifier = Modifier.size(Dimens.toqueMinimo)) {
                Icon(Icons.AutoMirrored.Outlined.KeyboardArrowLeft, contentDescription = stringResource(R.string.registros_dia_anterior))
            }
            Text(
                estado.fecha.format(FORMATO_DIA).replaceFirstChar { it.uppercase() },
                style = MaterialTheme.typography.titleMedium,
                textAlign = TextAlign.Center,
                modifier = Modifier.weight(1f),
            )
            IconButton(
                onClick = viewModel::diaSiguiente,
                enabled = estado.puedeAvanzarDia,
                modifier = Modifier.size(Dimens.toqueMinimo),
            ) {
                Icon(Icons.AutoMirrored.Outlined.KeyboardArrowRight, contentDescription = stringResource(R.string.registros_dia_siguiente))
            }
        }
        HorizontalDivider(color = Borde)
        when {
            estado.cargando && estado.registros.isEmpty() -> Cargando()
            estado.error != null && estado.registros.isEmpty() -> ErrorConReintento(estado.error!!, viewModel::reintentar)
            estado.registros.isEmpty() -> Vacio(stringResource(R.string.registros_vacio))
            else -> LazyColumn(
                contentPadding = PaddingValues(Dimens.margenPantalla),
                verticalArrangement = Arrangement.spacedBy(Dimens.espacio),
            ) {
                items(estado.registros) { FilaRegistro(estado.tipo, it) }
                if (estado.hayMas) {
                    item {
                        OutlinedButton(
                            onClick = viewModel::cargarMas,
                            enabled = !estado.cargando,
                            modifier = Modifier.fillMaxWidth().heightIn(min = Dimens.toqueMinimo),
                        ) { Text(stringResource(R.string.registros_mas)) }
                    }
                }
            }
        }
    }
}

@Composable
private fun FilaRegistro(tipo: TipoRegistro, r: Registro) {
    Row(verticalAlignment = Alignment.Top) {
        Text(Formato.horaDeInstante(r.en), style = MaterialTheme.typography.titleSmall, modifier = Modifier.width(Dimens.toqueMinimo + Dimens.espacioChico))
        Column(Modifier.weight(1f)) {
            when (tipo) {
                TipoRegistro.ENTRADAS -> {
                    Text(listOfNotNull(r.folio, r.paciente).joinToString(" · ").ifEmpty { stringResource(R.string.sin_dato) }, style = MaterialTheme.typography.bodyLarge)
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        val aprobado = r.aprobado == true
                        Icon(if (aprobado) Icons.Outlined.CheckCircle else Icons.Outlined.Cancel, contentDescription = null, tint = if (aprobado) Exito else Peligro)
                        Spacer(Modifier.width(Dimens.espacioChico / 2))
                        Text(
                            if (aprobado) stringResource(R.string.resultado_aprobado)
                            else stringResource(R.string.resultado_rechazado) + " · " + stringResource(MotivoMensaje.de(r.motivo).texto),
                            style = MaterialTheme.typography.bodyMedium,
                        )
                    }
                }
                TipoRegistro.ASIENTOS -> Text(
                    "${r.asiento} · " + stringResource(if (r.estado == "ocupado") R.string.sala_asiento_ocupado else R.string.sala_asiento_libre),
                    style = MaterialTheme.typography.bodyLarge,
                )
                TipoRegistro.VENTILADORES -> Text(
                    stringResource(
                        if (r.estado == "encendido") R.string.sala_ventilador_encendido else R.string.sala_ventilador_apagado,
                        r.ventilador.orEmpty(),
                    ),
                    style = MaterialTheme.typography.bodyLarge,
                )
                TipoRegistro.CONSULTORIO -> Text(
                    listOfNotNull(r.folio, r.paciente).joinToString(" · ") + " · " +
                        stringResource(if (r.tipo == "entrada") R.string.registros_entrada_consultorio else R.string.registros_salida_consultorio),
                    style = MaterialTheme.typography.bodyLarge,
                )
            }
            r.usuario?.let { Text(stringResource(R.string.registros_por, it), style = MaterialTheme.typography.bodySmall, color = TextoSecundario) }
        }
    }
}
