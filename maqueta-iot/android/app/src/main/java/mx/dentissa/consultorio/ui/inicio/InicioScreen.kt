package mx.dentissa.consultorio.ui.inicio

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.EventNote
import androidx.compose.material.icons.outlined.QrCodeScanner
import androidx.compose.material.icons.outlined.Weekend
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.tooling.preview.Preview
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import mx.dentissa.consultorio.R
import mx.dentissa.consultorio.data.model.Rol
import mx.dentissa.consultorio.ui.comun.Cargando
import mx.dentissa.consultorio.ui.comun.ErrorConReintento
import mx.dentissa.consultorio.ui.comun.TarjetaAccion
import mx.dentissa.consultorio.ui.theme.Borde
import mx.dentissa.consultorio.ui.theme.ConsultorioTheme
import mx.dentissa.consultorio.ui.theme.Dimens
import mx.dentissa.consultorio.ui.theme.Fondo
import mx.dentissa.consultorio.ui.theme.Texto
import mx.dentissa.consultorio.ui.theme.TextoSecundario

@Composable
fun InicioScreen(
    viewModel: InicioViewModel,
    alEscanear: () -> Unit,
    alVerCitas: () -> Unit,
    alVerSala: () -> Unit,
) {
    val estado by viewModel.estado.collectAsStateWithLifecycle()
    InicioContenido(viewModel.usuario.nombre, viewModel.usuario.rol, estado, viewModel::cargar, alEscanear, alVerCitas, alVerSala)
}

@Composable
private fun InicioContenido(
    nombre: String,
    rol: Rol,
    estado: InicioEstado,
    alReintentar: () -> Unit,
    alEscanear: () -> Unit,
    alVerCitas: () -> Unit,
    alVerSala: () -> Unit,
) {
    Column(
        Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(Dimens.margenPantalla),
        verticalArrangement = Arrangement.spacedBy(Dimens.espacio),
    ) {
        Text(stringResource(R.string.inicio_saludo, nombre), style = MaterialTheme.typography.headlineSmall)
        Text(stringResource(R.string.inicio_rol, rol.texto), style = MaterialTheme.typography.bodyLarge, color = TextoSecundario)

        Text(stringResource(R.string.inicio_resumen), style = MaterialTheme.typography.titleMedium)
        when (estado) {
            InicioEstado.Cargando -> Cargando(Modifier.padding(vertical = Dimens.espacioGrande))
            is InicioEstado.Error -> ErrorConReintento(estado.mensaje, alReintentar)
            is InicioEstado.Listo -> {
                val r = estado.resumen
                Row(horizontalArrangement = Arrangement.spacedBy(Dimens.espacioChico)) {
                    Cifra(stringResource(R.string.inicio_citas_hoy), r.citas, Modifier.weight(1f))
                    Cifra(stringResource(R.string.inicio_en_sala), r.enSala, Modifier.weight(1f))
                }
                Row(horizontalArrangement = Arrangement.spacedBy(Dimens.espacioChico)) {
                    Cifra(stringResource(R.string.inicio_en_consulta), r.enConsulta, Modifier.weight(1f))
                    Cifra(stringResource(R.string.inicio_atendidas), r.atendidas, Modifier.weight(1f))
                }
            }
        }

        TarjetaAccion(stringResource(R.string.menu_escanear), stringResource(R.string.inicio_escanear_desc), Icons.Outlined.QrCodeScanner, alEscanear)
        TarjetaAccion(stringResource(R.string.menu_citas), stringResource(R.string.inicio_citas_desc), Icons.AutoMirrored.Outlined.EventNote, alVerCitas)
        TarjetaAccion(stringResource(R.string.menu_sala), stringResource(R.string.inicio_sala_desc), Icons.Outlined.Weekend, alVerSala)
    }
}

@Composable
private fun Cifra(etiqueta: String, valor: Int, modifier: Modifier = Modifier) {
    Card(
        modifier = modifier.semantics(mergeDescendants = true) { contentDescription = "$etiqueta: $valor" },
        shape = RoundedCornerShape(Dimens.radio),
        colors = CardDefaults.cardColors(containerColor = Fondo, contentColor = Texto),
        border = BorderStroke(1.dp, Borde),
    ) {
        Column(Modifier.fillMaxWidth().padding(Dimens.espacio)) {
            Text(valor.toString(), style = MaterialTheme.typography.headlineMedium)
            Text(etiqueta, style = MaterialTheme.typography.bodySmall, color = TextoSecundario)
        }
    }
}

@Preview(showBackground = true)
@Composable
private fun InicioPreview() {
    ConsultorioTheme {
        InicioContenido("Diana", Rol.ASISTENTE, InicioEstado.Listo(ResumenDia(4, 2, 0, 1)), {}, {}, {}, {})
    }
}
