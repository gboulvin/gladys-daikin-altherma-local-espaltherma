# Daikin Altherma local

Lee una bomba de calor Daikin Altherma en local, mediante una placa ESP32 [ESPAltherma](https://github.com/raomin/ESPAltherma). No hace falta ninguna cuenta en la nube.

## Requisitos

- Una placa ESPAltherma conectada al puerto X10A de la bomba de calor, configurada para publicar en un broker MQTT (Mosquitto, el complemento de Home Assistant...).
- El broker MQTT debe ser accesible desde Gladys en su red local.

## Instalación

1. En Gladys, abra **Integraciones** y después la tienda de integraciones externas.
2. Busque **Daikin Altherma local** y haga clic en **Instalar**.
3. Espere a que arranque el contenedor: la integración aparece en la lista.

## Configuración

Rellene la pestaña **Configuración**: la dirección y el puerto del broker, el usuario y la contraseña si el broker los pide, y el prefijo de los topics definido en ESPAltherma (`espaltherma` por defecto). Guarde: la integración se conecta y su estado indica si el broker es accesible. El botón **Comprobar la conexión** da la misma información.

## Uso

El dispositivo **Daikin Altherma** ofrece sensores de temperatura (exterior, impulsión, retorno, depósito de agua caliente, habitación) y un indicador de desescarche, con historial. Solo se actualizan los valores que envía su configuración de ESPAltherma: la integración reconoce las etiquetas habituales de los registros (p. ej. «Outdoor air temp.», «Leaving water temp. before BUH», «Inlet water temp.», «DHW tank temp.», «Defrost Operation»). El dispositivo es de solo lectura.

## Escenas y paneles

- **Disparadores**: _Desescarche iniciado_ (con la temperatura exterior) y _Conexión de la placa modificada_ (en línea / sin conexión, según el last will MQTT de la placa).
- **Acción**: _Comprobar el enlace con la bomba de calor_ indica si el broker y la placa son accesibles y la antigüedad de los últimos datos, para condicionar las acciones siguientes de una escena.
- **Widget**: _Bomba de calor_ muestra las temperaturas exterior, de impulsión y de agua caliente, el estado del broker y de la placa, y un botón para comprobar la conexión.

## Ayuda

¿Una pregunta o un problema? Pregunte en el [foro de la comunidad Gladys](https://community.gladysassistant.com) o abra una issue en el [repositorio de GitHub](https://github.com/gboulvin/gladys-daikin-altherma-local-espaltherma/issues).
