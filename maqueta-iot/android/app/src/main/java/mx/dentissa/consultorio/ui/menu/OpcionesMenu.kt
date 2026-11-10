package mx.dentissa.consultorio.ui.menu

import androidx.annotation.StringRes
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.EventNote
import androidx.compose.material.icons.outlined.History
import androidx.compose.material.icons.outlined.Home
import androidx.compose.material.icons.outlined.MedicalServices
import androidx.compose.material.icons.outlined.QrCodeScanner
import androidx.compose.material.icons.outlined.Router
import androidx.compose.material.icons.outlined.Weekend
import androidx.compose.ui.graphics.vector.ImageVector
import mx.dentissa.consultorio.R
import mx.dentissa.consultorio.data.model.Rol

/**
 * Opciones del menú lateral, en el orden de design.md (como el `sidebar` del panel web, solo con
 * lo del módulo). Registros es solo del Administrador (CA22); la API también lo exige (P8).
 */
enum class Destino(
    val ruta: String,
    @param:StringRes val titulo: Int,
    val icono: ImageVector,
    val roles: Set<Rol> = setOf(Rol.ADMINISTRADOR, Rol.ASISTENTE),
) {
    INICIO("inicio", R.string.menu_inicio, Icons.Outlined.Home),
    CITAS("citas", R.string.menu_citas, Icons.AutoMirrored.Outlined.EventNote),
    ESCANEAR("escanear", R.string.menu_escanear, Icons.Outlined.QrCodeScanner),
    SALA("sala", R.string.menu_sala, Icons.Outlined.Weekend),
    CONSULTORIO("consultorio", R.string.menu_consultorio, Icons.Outlined.MedicalServices),
    REGISTROS("registros", R.string.menu_registros, Icons.Outlined.History, setOf(Rol.ADMINISTRADOR)),
    MAQUETA("maqueta", R.string.menu_maqueta, Icons.Outlined.Router);

    fun permitidoPara(rol: Rol) = rol in roles

    companion object {
        fun opcionesPara(rol: Rol): List<Destino> = entries.filter { it.permitidoPara(rol) }

        fun deRuta(ruta: String?): Destino? = entries.firstOrNull { it.ruta == ruta }
    }
}
