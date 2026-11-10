package mx.dentissa.consultorio.ui.menu

import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.Logout
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalDrawerSheet
import androidx.compose.material3.NavigationDrawerItem
import androidx.compose.material3.NavigationDrawerItemDefaults
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.tooling.preview.Preview
import mx.dentissa.consultorio.R
import mx.dentissa.consultorio.data.model.Rol
import mx.dentissa.consultorio.ui.theme.Borde
import mx.dentissa.consultorio.ui.theme.ConsultorioTheme
import mx.dentissa.consultorio.ui.theme.Dimens
import mx.dentissa.consultorio.ui.theme.Fondo
import mx.dentissa.consultorio.ui.theme.Primario
import mx.dentissa.consultorio.ui.theme.RosaClaro
import mx.dentissa.consultorio.ui.theme.SobrePrimario
import mx.dentissa.consultorio.ui.theme.Texto

/**
 * Menú lateral de la app (design.md → MenuLateral): cabecera rosa con el logo, opciones del rol
 * con icono y texto, la activa resaltada en `--primary-100` y "Cerrar sesión" al final.
 */
@Composable
fun MenuLateral(
    nombre: String,
    rol: Rol,
    actual: Destino?,
    alElegir: (Destino) -> Unit,
    alCerrarSesion: () -> Unit,
) {
    val colores = NavigationDrawerItemDefaults.colors(
        selectedContainerColor = RosaClaro,
        selectedTextColor = Texto,
        selectedIconColor = Texto,
        unselectedTextColor = Texto,
        unselectedIconColor = Texto,
    )
    ModalDrawerSheet(drawerContainerColor = Fondo) {
        Column(Modifier.verticalScroll(rememberScrollState())) {
            Column(
                Modifier
                    .fillMaxWidth()
                    .background(Primario)
                    .statusBarsPadding()
                    .padding(Dimens.margenPantalla),
            ) {
                Image(
                    painter = painterResource(R.drawable.logo_melissa_blanco),
                    contentDescription = stringResource(R.string.logo_clinica),
                    modifier = Modifier.fillMaxWidth(0.8f),
                )
                Spacer(Modifier.size(Dimens.espacio))
                Text(nombre, style = MaterialTheme.typography.titleMedium, color = SobrePrimario)
                Text(rol.texto, style = MaterialTheme.typography.bodySmall, color = SobrePrimario)
            }
            Spacer(Modifier.size(Dimens.espacioChico))
            Destino.opcionesPara(rol).forEach { destino ->
                NavigationDrawerItem(
                    label = { Text(stringResource(destino.titulo)) },
                    icon = { Icon(destino.icono, contentDescription = null) },
                    selected = destino == actual,
                    onClick = { alElegir(destino) },
                    colors = colores,
                    modifier = Modifier
                        .padding(NavigationDrawerItemDefaults.ItemPadding)
                        .heightIn(min = Dimens.toqueMinimo),
                )
            }
            HorizontalDivider(Modifier.padding(vertical = Dimens.espacioChico), color = Borde)
            NavigationDrawerItem(
                label = { Text(stringResource(R.string.menu_cerrar_sesion)) },
                icon = { Icon(Icons.AutoMirrored.Outlined.Logout, contentDescription = null) },
                selected = false,
                onClick = alCerrarSesion,
                colors = colores,
                modifier = Modifier
                    .padding(NavigationDrawerItemDefaults.ItemPadding)
                    .heightIn(min = Dimens.toqueMinimo),
            )
        }
    }
}

@Preview
@Composable
private fun MenuLateralPreview() {
    ConsultorioTheme {
        MenuLateral("Diana", Rol.ASISTENTE, Destino.SALA, alElegir = {}, alCerrarSesion = {})
    }
}
