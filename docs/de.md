# Daikin Altherma local

Liest eine Daikin-Altherma-Wärmepumpe lokal über eine [ESPAltherma](https://github.com/raomin/ESPAltherma)-ESP32-Platine aus. Ein Cloud-Konto ist nicht nötig.

## Voraussetzungen

- Eine ESPAltherma-Platine am X10A-Anschluss der Wärmepumpe, die auf einen MQTT-Broker (Mosquitto, Home-Assistant-Add-on...) veröffentlicht.
- Der MQTT-Broker muss von Gladys aus in Ihrem Heimnetz erreichbar sein.

## Installation

1. Öffnen Sie in Gladys **Integrationen** und dann den Store für externe Integrationen.
2. Suchen Sie **Daikin Altherma local** und klicken Sie auf **Installieren**.
3. Warten Sie, bis der Container gestartet ist: Die Integration erscheint in der Liste.

## Konfiguration

Füllen Sie den Tab **Konfiguration** aus: Adresse und Port des Brokers, Benutzername und Passwort, falls der Broker sie verlangt, sowie das in ESPAltherma eingestellte Topic-Präfix (standardmäßig `espaltherma`). Speichern Sie: Die Integration verbindet sich und ihr Status zeigt, ob der Broker erreichbar ist. Die Schaltfläche **Verbindung prüfen** liefert dieselbe Information.

## Verwendung

Das Gerät **Daikin Altherma** bietet Temperatursensoren (außen, Vorlauf, Rücklauf, Warmwasserspeicher, Raum) und eine Abtauanzeige, mit Verlauf. Es werden nur die Werte aktualisiert, die Ihre ESPAltherma-Konfiguration sendet: Die Integration erkennt die üblichen Registerbezeichnungen (z. B. „Outdoor air temp.“, „Leaving water temp. before BUH“, „Inlet water temp.“, „DHW tank temp.“, „Defrost Operation“). Das Gerät ist nur lesbar.

## Szenen und Dashboards

- **Auslöser**: _Abtauung gestartet_ (mit der Außentemperatur) und _Verbindung der Platine geändert_ (online / offline, laut MQTT-Last-Will der Platine).
- **Aktion**: _Verbindung zur Wärmepumpe prüfen_ liefert, ob Broker und Platine erreichbar sind und wie alt die letzten Daten sind, um weitere Aktionen einer Szene davon abhängig zu machen.
- **Widget**: _Wärmepumpe_ zeigt Außen-, Vorlauf- und Warmwassertemperatur, den Status von Broker und Platine und eine Schaltfläche zur Verbindungsprüfung.

## Hilfe

Eine Frage oder ein Problem? Fragen Sie im [Gladys-Community-Forum](https://community.gladysassistant.com) oder öffnen Sie ein Issue im [GitHub-Repository](https://github.com/gboulvin/gladys-daikin-altherma-local-espaltherma/issues).
