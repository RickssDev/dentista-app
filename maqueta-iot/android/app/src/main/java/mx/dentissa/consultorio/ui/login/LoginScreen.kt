package mx.dentissa.consultorio.ui.login

import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.Visibility
import androidx.compose.material.icons.outlined.VisibilityOff
import androidx.compose.material3.Button
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.text.input.VisualTransformation
import androidx.compose.ui.tooling.preview.Preview
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import mx.dentissa.consultorio.R
import mx.dentissa.consultorio.ui.theme.ConsultorioTheme
import mx.dentissa.consultorio.ui.theme.Dimens
import mx.dentissa.consultorio.ui.theme.Peligro
import mx.dentissa.consultorio.ui.theme.Primario
import mx.dentissa.consultorio.ui.theme.SobrePrimario
import mx.dentissa.consultorio.ui.theme.TextoSecundario

@Composable
fun LoginScreen(viewModel: LoginViewModel, mostrarAyudaDemo: Boolean) {
    val estado by viewModel.estado.collectAsStateWithLifecycle()
    LoginContenido(
        estado = estado,
        mostrarAyudaDemo = mostrarAyudaDemo,
        alCambiarCorreo = viewModel::cambiarCorreo,
        alCambiarContrasena = viewModel::cambiarContrasena,
        alEntrar = viewModel::entrar,
    )
}

@Composable
private fun LoginContenido(
    estado: LoginEstado,
    mostrarAyudaDemo: Boolean,
    alCambiarCorreo: (String) -> Unit,
    alCambiarContrasena: (String) -> Unit,
    alEntrar: () -> Unit,
) {
    var verContrasena by rememberSaveable { mutableStateOf(false) }
    Column(
        Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState()),
    ) {
        // Cabecera con el logo blanco sobre el rosa primario, como el panel web
        Box(
            Modifier
                .fillMaxWidth()
                .background(Primario)
                .statusBarsPadding()
                .padding(Dimens.espacioGrande),
            contentAlignment = Alignment.Center,
        ) {
            Image(
                painter = painterResource(R.drawable.logo_melissa_blanco),
                contentDescription = stringResource(R.string.logo_clinica),
                modifier = Modifier.fillMaxWidth(0.7f),
            )
        }
        Column(
            Modifier.padding(Dimens.margenPantalla),
            verticalArrangement = Arrangement.spacedBy(Dimens.espacio),
        ) {
            Spacer(Modifier.size(Dimens.espacioChico))
            Text(stringResource(R.string.login_titulo), style = MaterialTheme.typography.headlineMedium)
            Text(stringResource(R.string.login_subtitulo), style = MaterialTheme.typography.bodyLarge, color = TextoSecundario)
            OutlinedTextField(
                value = estado.correo,
                onValueChange = alCambiarCorreo,
                label = { Text(stringResource(R.string.login_correo)) },
                singleLine = true,
                enabled = !estado.enviando,
                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Email, imeAction = ImeAction.Next),
                modifier = Modifier.fillMaxWidth(),
            )
            OutlinedTextField(
                value = estado.contrasena,
                onValueChange = alCambiarContrasena,
                label = { Text(stringResource(R.string.login_contrasena)) },
                singleLine = true,
                enabled = !estado.enviando,
                visualTransformation = if (verContrasena) VisualTransformation.None else PasswordVisualTransformation(),
                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Password, imeAction = ImeAction.Done),
                keyboardActions = KeyboardActions(onDone = { alEntrar() }),
                trailingIcon = {
                    IconButton(onClick = { verContrasena = !verContrasena }, modifier = Modifier.size(Dimens.toqueMinimo)) {
                        Icon(
                            if (verContrasena) Icons.Outlined.VisibilityOff else Icons.Outlined.Visibility,
                            contentDescription = stringResource(if (verContrasena) R.string.login_ocultar else R.string.login_mostrar),
                        )
                    }
                },
                modifier = Modifier.fillMaxWidth(),
            )
            estado.error?.let { error ->
                Text(
                    text = when (error) {
                        ErrorLogin.FaltanDatos -> stringResource(R.string.login_faltan_datos)
                        is ErrorLogin.DeLaApi -> error.mensaje
                    },
                    color = Peligro,
                    style = MaterialTheme.typography.bodyMedium,
                    modifier = Modifier.semantics { liveRegion = LiveRegionMode.Assertive },
                )
            }
            Button(
                onClick = alEntrar,
                enabled = !estado.enviando,
                modifier = Modifier
                    .fillMaxWidth()
                    .heightIn(min = Dimens.toqueMinimo),
            ) {
                if (estado.enviando) {
                    CircularProgressIndicator(color = SobrePrimario, strokeWidth = Dimens.espacioChico / 4, modifier = Modifier.size(Dimens.espacioGrande))
                    Spacer(Modifier.size(Dimens.espacioChico))
                    Text(stringResource(R.string.login_entrando))
                } else {
                    Text(stringResource(R.string.login_entrar))
                }
            }
            if (mostrarAyudaDemo) {
                Text(stringResource(R.string.login_ayuda_demo), style = MaterialTheme.typography.bodySmall, color = TextoSecundario)
            }
        }
    }
}

@Preview(showBackground = true)
@Composable
private fun LoginPreview() {
    ConsultorioTheme {
        LoginContenido(
            estado = LoginEstado(correo = "asistente@demo", error = ErrorLogin.DeLaApi("Credenciales inválidas")),
            mostrarAyudaDemo = true,
            alCambiarCorreo = {}, alCambiarContrasena = {}, alEntrar = {},
        )
    }
}
