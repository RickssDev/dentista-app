package mx.dentissa.consultorio.ui.theme

import androidx.compose.ui.graphics.Color

/**
 * Tokens de color de docs/design/system.md (fuente única, P20). Los valores se copian tal cual;
 * `ColoresSistemaTest` falla si dejan de coincidir con la tabla del sistema.
 */
object Tokens {
    const val COLOR_BG = 0xFFFFFFFF
    const val COLOR_SURFACE = 0xFFFFF7F8
    const val COLOR_TEXT = 0xFF0F172A
    const val COLOR_TEXT_MUTED = 0xFF64748B
    const val COLOR_PRIMARY = 0xFFD75078
    const val COLOR_ON_PRIMARY = 0xFFFFFFFF
    const val COLOR_BORDER = 0xFFE2E8F0
    const val COLOR_FOCUS = 0xFFC7446A
    const val COLOR_DANGER = 0xFFE11D48
    const val COLOR_SUCCESS = 0xFF047857
    const val PRIMARY_700 = 0xFFB63D62
    const val PRIMARY_50 = 0xFFFFF4F6
    const val PRIMARY_100 = 0xFFFCE1E7

    /** Nombre del token en system.md → valor ARGB. */
    val porNombre: Map<String, Long> = mapOf(
        "--color-bg" to COLOR_BG,
        "--color-surface" to COLOR_SURFACE,
        "--color-text" to COLOR_TEXT,
        "--color-text-muted" to COLOR_TEXT_MUTED,
        "--color-primary" to COLOR_PRIMARY,
        "--color-on-primary" to COLOR_ON_PRIMARY,
        "--color-border" to COLOR_BORDER,
        "--color-focus" to COLOR_FOCUS,
        "--color-danger" to COLOR_DANGER,
        "--color-success" to COLOR_SUCCESS,
        "--primary-700" to PRIMARY_700,
        "--primary-50" to PRIMARY_50,
        "--primary-100" to PRIMARY_100,
    )

    /** Pares texto/fondo que usan las pantallas (design.md); todos deben dar ≥ 4.5:1. */
    val paresDeTexto: List<Pair<Long, Long>> = listOf(
        COLOR_ON_PRIMARY to PRIMARY_700,
        COLOR_TEXT to COLOR_BG,
        COLOR_TEXT to COLOR_SURFACE,
        COLOR_TEXT to PRIMARY_100,
        COLOR_TEXT to PRIMARY_50,
        COLOR_TEXT_MUTED to COLOR_BG,
        COLOR_TEXT_MUTED to COLOR_SURFACE,
        COLOR_DANGER to COLOR_BG,
        COLOR_SUCCESS to COLOR_BG,
    )

    /** Contornos de controles sobre su fondo; deben dar ≥ 3:1. */
    val paresDeContorno: List<Pair<Long, Long>> = listOf(
        COLOR_TEXT_MUTED to COLOR_BG,
        COLOR_TEXT_MUTED to COLOR_SURFACE,
        COLOR_FOCUS to COLOR_BG,
    )

    /** Par prohibido por design.md: texto secundario sobre `--primary-100` (3.87:1). */
    val parProhibido: Pair<Long, Long> = COLOR_TEXT_MUTED to PRIMARY_100
}

// Colores de Compose derivados de los tokens (nombres del rol en la app)
val Fondo = Color(Tokens.COLOR_BG)
val Superficie = Color(Tokens.COLOR_SURFACE)
val Texto = Color(Tokens.COLOR_TEXT)
val TextoSecundario = Color(Tokens.COLOR_TEXT_MUTED)
val Primario = Color(Tokens.PRIMARY_700)
val SobrePrimario = Color(Tokens.COLOR_ON_PRIMARY)
val Borde = Color(Tokens.COLOR_BORDER)
val Foco = Color(Tokens.COLOR_FOCUS)
val Peligro = Color(Tokens.COLOR_DANGER)
val Exito = Color(Tokens.COLOR_SUCCESS)
val RosaClaro = Color(Tokens.PRIMARY_100)
val RosaMuyClaro = Color(Tokens.PRIMARY_50)

// Plantilla de Android Studio: se elimina en T007 al rehacer el tema
val Purple80 = Color(0xFFD0BCFF)
val PurpleGrey80 = Color(0xFFCCC2DC)
val Pink80 = Color(0xFFEFB8C8)
val Purple40 = Color(0xFF6650a4)
val PurpleGrey40 = Color(0xFF625b71)
val Pink40 = Color(0xFF7D5260)
