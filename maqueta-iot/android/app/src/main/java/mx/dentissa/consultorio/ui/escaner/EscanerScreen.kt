package mx.dentissa.consultorio.ui.escaner

import android.Manifest
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.provider.Settings
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.camera.core.CameraSelector
import androidx.camera.core.ImageAnalysis
import androidx.camera.core.Preview
import androidx.camera.lifecycle.ProcessCameraProvider
import androidx.camera.view.PreviewView
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.NoPhotography
import androidx.compose.material3.Button
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.lifecycle.compose.LocalLifecycleOwner
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.viewinterop.AndroidView
import androidx.core.content.ContextCompat
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.google.mlkit.vision.barcode.BarcodeScannerOptions
import com.google.mlkit.vision.barcode.BarcodeScanning
import com.google.mlkit.vision.barcode.common.Barcode
import com.google.mlkit.vision.common.InputImage
import mx.dentissa.consultorio.BuildConfig
import mx.dentissa.consultorio.R
import mx.dentissa.consultorio.ui.comun.Aviso
import mx.dentissa.consultorio.ui.theme.Dimens
import mx.dentissa.consultorio.ui.theme.Primario
import mx.dentissa.consultorio.ui.theme.TextoSecundario
import java.util.concurrent.Executors

/**
 * Escáner del QR de la cita. Mientras hay un resultado o un error, `contenidoResultado` ocupa la
 * pantalla (la tarjeta de T023) y la cámara queda liberada.
 */
@Composable
fun EscanerScreen(
    viewModel: EscanerViewModel,
    contenidoResultado: @Composable (EscanerEstado) -> Unit,
) {
    val estado by viewModel.estado.collectAsStateWithLifecycle()
    when (val e = estado) {
        EscanerEstado.Escaneando, is EscanerEstado.Validando -> PantallaCamara(e, viewModel::codigoLeido)
        is EscanerEstado.Listo, is EscanerEstado.Error -> contenidoResultado(e)
    }
}

@Composable
private fun PantallaCamara(estado: EscanerEstado, alLeer: (String) -> Unit) {
    val contexto = LocalContext.current
    var hayPermiso by remember { mutableStateOf(tienePermisoCamara(contexto)) }
    var negado by rememberSaveable { mutableStateOf(false) }
    val pedirPermiso = rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) { concedido ->
        hayPermiso = concedido
        negado = !concedido
    }

    Column(
        Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(Dimens.margenPantalla),
        verticalArrangement = Arrangement.spacedBy(Dimens.espacio),
        horizontalAlignment = Alignment.CenterHorizontally,
    ) {
        if (hayPermiso) {
            Box(
                Modifier
                    .fillMaxWidth()
                    .aspectRatio(1f)
                    .border(3.dp, Primario, RoundedCornerShape(Dimens.radio)),
            ) {
                if (estado == EscanerEstado.Escaneando) {
                    VistaCamara(alLeer)
                } else {
                    // Validando: la cámara se suelta para no leer el mismo código otra vez
                    CircularProgressIndicator(Modifier.align(Alignment.Center))
                }
            }
            val ayuda = if (estado is EscanerEstado.Validando) R.string.escanear_validando else R.string.escanear_ayuda
            Text(
                stringResource(ayuda),
                style = MaterialTheme.typography.titleMedium,
                textAlign = TextAlign.Center,
                modifier = Modifier.semantics { liveRegion = LiveRegionMode.Polite },
            )
            if (estado is EscanerEstado.Validando && estado.noPareceDeCita) {
                Aviso(stringResource(R.string.escanear_no_parece))
            }
        } else {
            SinPermiso(negado, alPedir = { pedirPermiso.launch(Manifest.permission.CAMERA) }, alAbrirAjustes = { abrirAjustes(contexto) })
        }
        if (BuildConfig.DEBUG && estado == EscanerEstado.Escaneando) {
            PegarCodigo(alLeer)
        }
    }
}

@Composable
private fun VistaCamara(alLeer: (String) -> Unit) {
    val contexto = LocalContext.current
    val ciclo = LocalLifecycleOwner.current
    val leer by rememberUpdatedState(alLeer)
    val ejecutor = remember { Executors.newSingleThreadExecutor() }
    val lector = remember {
        BarcodeScanning.getClient(BarcodeScannerOptions.Builder().setBarcodeFormats(Barcode.FORMAT_QR_CODE).build())
    }
    val proveedorFuturo = remember { ProcessCameraProvider.getInstance(contexto) }

    AndroidView(
        modifier = Modifier.fillMaxSize(),
        factory = { ctx ->
            val vista = PreviewView(ctx)
            proveedorFuturo.addListener({
                val proveedor = proveedorFuturo.get()
                val vistaPrevia = Preview.Builder().build().also { it.surfaceProvider = vista.surfaceProvider }
                val analisis = ImageAnalysis.Builder()
                    .setBackpressureStrategy(ImageAnalysis.STRATEGY_KEEP_ONLY_LATEST)
                    .build()
                analisis.setAnalyzer(ejecutor) { proxy ->
                    val imagen = proxy.image
                    if (imagen == null) {
                        proxy.close()
                        return@setAnalyzer
                    }
                    lector.process(InputImage.fromMediaImage(imagen, proxy.imageInfo.rotationDegrees))
                        .addOnSuccessListener { codigos -> codigos.firstOrNull()?.rawValue?.let { leer(it) } }
                        .addOnCompleteListener { proxy.close() } // siempre se libera el cuadro
                }
                proveedor.unbindAll()
                proveedor.bindToLifecycle(ciclo, CameraSelector.DEFAULT_BACK_CAMERA, vistaPrevia, analisis)
            }, ContextCompat.getMainExecutor(ctx))
            vista
        },
    )

    DisposableEffect(Unit) {
        onDispose {
            // Al salir o al pasar a "Validando" se libera la cámara
            runCatching { proveedorFuturo.get().unbindAll() }
            lector.close()
            ejecutor.shutdown()
        }
    }
}

@Composable
private fun SinPermiso(negado: Boolean, alPedir: () -> Unit, alAbrirAjustes: () -> Unit) {
    Column(horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(Dimens.espacio)) {
        Spacer(Modifier.size(Dimens.espacioGrande))
        Icon(Icons.Outlined.NoPhotography, contentDescription = null, tint = TextoSecundario, modifier = Modifier.size(Dimens.toqueMinimo))
        Text(stringResource(R.string.escanear_permiso_titulo), style = MaterialTheme.typography.titleLarge)
        Text(stringResource(R.string.escanear_permiso_texto), style = MaterialTheme.typography.bodyLarge, textAlign = TextAlign.Center)
        Button(onClick = alPedir, modifier = Modifier.fillMaxWidth().heightIn(min = Dimens.toqueMinimo)) {
            Text(stringResource(R.string.escanear_permiso_pedir))
        }
        if (negado) {
            OutlinedButton(onClick = alAbrirAjustes, modifier = Modifier.fillMaxWidth().heightIn(min = Dimens.toqueMinimo)) {
                Text(stringResource(R.string.escanear_permiso_ajustes))
            }
        }
    }
}

/** Solo en debug: probar sin cámara pegando el texto del QR (p. ej. `consultorio:v1:demo-c002`). */
@Composable
private fun PegarCodigo(alLeer: (String) -> Unit) {
    var texto by rememberSaveable { mutableStateOf("") }
    Column(verticalArrangement = Arrangement.spacedBy(Dimens.espacioChico)) {
        OutlinedTextField(
            value = texto,
            onValueChange = { texto = it },
            label = { Text(stringResource(R.string.escanear_pegar)) },
            singleLine = true,
            modifier = Modifier.fillMaxWidth(),
        )
        OutlinedButton(
            onClick = { if (texto.isNotEmpty()) alLeer(texto) },
            modifier = Modifier.fillMaxWidth().heightIn(min = Dimens.toqueMinimo),
        ) { Text(stringResource(R.string.escanear_pegar_validar)) }
    }
}

private fun tienePermisoCamara(contexto: Context) =
    ContextCompat.checkSelfPermission(contexto, Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED

private fun abrirAjustes(contexto: Context) {
    contexto.startActivity(
        Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.fromParts("package", contexto.packageName, null))
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK),
    )
}
