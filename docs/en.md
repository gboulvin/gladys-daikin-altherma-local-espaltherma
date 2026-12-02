# Daikin Altherma local

Reads a Daikin Altherma heat pump locally, through an [ESPAltherma](https://github.com/raomin/ESPAltherma) ESP32 board. No cloud account is needed.

## Prerequisites

- An ESPAltherma board plugged on the X10A port of the heat pump, configured to publish on an MQTT broker (Mosquitto, the Home Assistant add-on...).
- The MQTT broker must be reachable from Gladys on your home network.

## Installation

1. In Gladys, open **Integrations**, then the external integrations store.
2. Search for **Daikin Altherma local** and click **Install**.
3. Wait for the container to start: the integration shows up in the list.

## Configuration

Fill in the **Configuration** tab: the broker address and port, the user name and password if the broker needs them, and the topic prefix set in ESPAltherma (`espaltherma` by default). Save: the integration connects and its status shows whether the broker is reachable. The **Check the connection** button tells the same.

## Usage

The **Daikin Altherma** device offers temperature sensors (outdoor, leaving water, return water, hot water tank, room) and a defrost indicator, with history. Only the values your ESPAltherma configuration sends are updated: the integration recognizes the usual register labels (e.g. "Outdoor air temp.", "Leaving water temp. before BUH", "Inlet water temp.", "DHW tank temp.", "Defrost Operation"). The device is read-only.

## Scenes and dashboards

- **Triggers**: _Defrost started_ (with the outdoor temperature) and _Board connection changed_ (online / offline, from the board's MQTT last will).
- **Action**: _Check the heat pump link_ returns whether the broker and the board are reachable and the age of the last data, to gate the next actions of a scene.
- **Widget**: _Heat pump_ shows the outdoor, leaving water and hot water temperatures, the broker and board status, and a button to check the connection.

## Help

A question or a problem? Ask on the [Gladys community forum](https://community.gladysassistant.com) or open an issue on the [GitHub repository](https://github.com/gboulvin/gladys-daikin-altherma-local-espaltherma/issues).
