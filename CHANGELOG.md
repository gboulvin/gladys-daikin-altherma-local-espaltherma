# Changelog

All notable changes to this integration are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [semantic versioning](https://semver.org/).

Describe each change under `## [Unreleased]` as you make it. The Release
workflow moves that section under the version it ships, and the section becomes
the notes of the version's GitHub Release.

## [Unreleased]

## [1.2.1] - 2026-12-24

### Security

- Runtime dependency `ws` updated to 8.23.4 (GHSA-37g9-w4hg-h9qr: memory exhaustion through unbounded automatic pong replies).

## [1.2.0] - 2026-12-02

## [1.1.0] - 2026-12-02

### Added

- First version of the Daikin Altherma local integration, created from the Gladys JavaScript template.
- Local reading of a Daikin Altherma heat pump through ESPAltherma over MQTT (built-in minimal MQTT client): outdoor, leaving water, return water, hot water tank and room temperatures, defrost indicator.
- Scene triggers `defrost_started` and `connection_changed`, scene action `check_connection`, dashboard widget `heat_pump_status`, and a "Check the connection" button.
- Descriptions and texts in English, French, German and Spanish; cover image.

### Changed

- `@gladysassistant/integration-sdk` checked against the latest release: already at 0.16.1.

### Removed

- The template's demonstration devices, Open-Meteo weather example and their manifest entries, tests and documentation.

[Unreleased]: https://github.com/gboulvin/gladys-daikin-altherma-local-espaltherma/compare/v1.2.1...HEAD
[1.2.1]: https://github.com/gboulvin/gladys-daikin-altherma-local-espaltherma/compare/v1.2.0...v1.2.1
[1.2.0]: https://github.com/gboulvin/gladys-daikin-altherma-local-espaltherma/compare/v1.1.0...v1.2.0
[1.1.0]: https://github.com/gboulvin/gladys-daikin-altherma-local-espaltherma/releases/tag/v1.1.0
