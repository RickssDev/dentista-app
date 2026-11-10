package mx.dentissa.consultorio.data.remote

import kotlinx.serialization.Serializable
import kotlinx.serialization.json.Json

/** Respuesta correcta de Dentissa: `{ success, message, payload }` (HandleResponse). */
@Serializable
data class ApiResponse<T>(
    val success: Boolean = true,
    val message: String = "",
    val payload: T? = null,
)

/** Respuesta de error de Dentissa: `{ success: false, status, message }` (errorHandler). */
@Serializable
data class ApiError(
    val success: Boolean = false,
    val status: String? = null,
    val message: String = "",
)

/** JSON tolerante a campos nuevos del contrato. */
val JsonApi = Json {
    ignoreUnknownKeys = true
    explicitNulls = false
    coerceInputValues = true
}
