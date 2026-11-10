package mx.dentissa.consultorio.ui.theme

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable

// Tema claro fijo, sin color dinámico ni modo oscuro (design.md · system.md)
private val Esquema = lightColorScheme(
    primary = Primario,
    onPrimary = SobrePrimario,
    primaryContainer = RosaClaro,
    onPrimaryContainer = Texto,
    secondary = Primario,
    onSecondary = SobrePrimario,
    secondaryContainer = RosaClaro,
    onSecondaryContainer = Texto,
    background = Fondo,
    onBackground = Texto,
    surface = Fondo,
    onSurface = Texto,
    surfaceVariant = Superficie,
    onSurfaceVariant = TextoSecundario,
    surfaceContainer = Superficie,
    surfaceContainerLow = Fondo,
    surfaceContainerHigh = Superficie,
    outline = TextoSecundario,
    outlineVariant = Borde,
    error = Peligro,
    onError = SobrePrimario,
)

@Composable
fun ConsultorioTheme(content: @Composable () -> Unit) {
    MaterialTheme(colorScheme = Esquema, typography = Typography, content = content)
}
