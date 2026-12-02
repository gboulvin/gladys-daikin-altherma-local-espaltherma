# Daikin Altherma local

Lit une pompe à chaleur Daikin Altherma en local, grâce à une carte ESP32 [ESPAltherma](https://github.com/raomin/ESPAltherma). Aucun compte cloud n'est nécessaire.

## Prérequis

- Une carte ESPAltherma branchée sur le port X10A de la PAC, configurée pour publier sur un broker MQTT (Mosquitto, l'add-on Home Assistant...).
- Le broker MQTT doit être joignable depuis Gladys sur votre réseau local.

## Installation

1. Dans Gladys, ouvrez **Intégrations**, puis la boutique des intégrations externes.
2. Cherchez **Daikin Altherma local** et cliquez sur **Installer**.
3. Attendez le démarrage du conteneur : l'intégration apparaît dans la liste.

## Configuration

Renseignez l'onglet **Configuration** : l'adresse et le port du broker, l'utilisateur et le mot de passe si le broker en demande, et le préfixe des topics réglé dans ESPAltherma (`espaltherma` par défaut). Enregistrez : l'intégration se connecte et son état indique si le broker est joignable. Le bouton **Vérifier la connexion** donne la même information.

## Utilisation

L'appareil **Daikin Altherma** propose des capteurs de température (extérieure, départ d'eau, retour d'eau, ballon d'eau chaude, pièce) et un indicateur de dégivrage, avec historique. Seules les valeurs envoyées par votre configuration ESPAltherma sont mises à jour : l'intégration reconnaît les libellés usuels des registres (par ex. « Outdoor air temp. », « Leaving water temp. before BUH », « Inlet water temp. », « DHW tank temp. », « Defrost Operation »). L'appareil est en lecture seule.

## Scènes et tableaux de bord

- **Déclencheurs** : _Dégivrage démarré_ (avec la température extérieure) et _Connexion de la carte modifiée_ (en ligne / hors ligne, d'après le testament MQTT de la carte).
- **Action** : _Vérifier la liaison avec la PAC_ indique si le broker et la carte sont joignables et l'âge des dernières données, pour conditionner les actions suivantes d'une scène.
- **Widget** : _Pompe à chaleur_ affiche les températures extérieure, de départ d'eau et d'eau chaude, l'état du broker et de la carte, et un bouton pour vérifier la connexion.

## Aide

Une question ou un problème ? Demandez sur le [forum de la communauté Gladys](https://community.gladysassistant.com) ou ouvrez une issue sur le [dépôt GitHub](https://github.com/gboulvin/gladys-daikin-altherma-local-espaltherma/issues).
