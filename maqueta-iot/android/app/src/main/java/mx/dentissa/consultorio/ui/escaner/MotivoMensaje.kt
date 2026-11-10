package mx.dentissa.consultorio.ui.escaner

import androidx.annotation.StringRes
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.Block
import androidx.compose.material.icons.outlined.EventBusy
import androidx.compose.material.icons.outlined.EventSeat
import androidx.compose.material.icons.automirrored.outlined.HelpOutline
import androidx.compose.material.icons.outlined.QrCode2
import androidx.compose.material.icons.outlined.Replay
import androidx.compose.material.icons.outlined.SearchOff
import androidx.compose.material.icons.outlined.Schedule
import androidx.compose.ui.graphics.vector.ImageVector
import mx.dentissa.consultorio.R
import mx.dentissa.consultorio.data.model.Motivo

/** Texto e icono de un motivo de rechazo del QR (CA5): el estado nunca depende solo del color. */
data class MensajeMotivo(@StringRes val texto: Int, val icono: ImageVector)

object MotivoMensaje {
    /** `when` exhaustivo: un motivo nuevo del contrato no compila hasta tener su mensaje. */
    fun de(motivo: Motivo?): MensajeMotivo = when (motivo) {
        Motivo.FORMATO_INVALIDO -> MensajeMotivo(R.string.motivo_formato_invalido, Icons.Outlined.QrCode2)
        Motivo.NO_EXISTE -> MensajeMotivo(R.string.motivo_no_existe, Icons.Outlined.SearchOff)
        Motivo.CANCELADA -> MensajeMotivo(R.string.motivo_cancelada, Icons.Outlined.Block)
        Motivo.YA_USADO -> MensajeMotivo(R.string.motivo_ya_usado, Icons.Outlined.Replay)
        Motivo.OTRA_FECHA -> MensajeMotivo(R.string.motivo_otra_fecha, Icons.Outlined.EventBusy)
        Motivo.FUERA_DE_VENTANA -> MensajeMotivo(R.string.motivo_fuera_de_ventana, Icons.Outlined.Schedule)
        Motivo.SALA_LLENA -> MensajeMotivo(R.string.motivo_sala_llena, Icons.Outlined.EventSeat)
        null -> MensajeMotivo(R.string.motivo_desconocido, Icons.AutoMirrored.Outlined.HelpOutline)
    }
}
