# SolarView

SolarView is an interactive 2D solar system explorer for students, teachers, and anyone curious about the planets.

## Install the desktop app

Once a desktop release is published, download the installer for your computer from [GitHub Releases](https://github.com/tannersteeber/SolarView/releases). SolarView opens in its own window and works offline.

| Platform | Installer |
| --- | --- |
| Windows 10 or 11 x64 | Run the `-setup.exe` file. |
| macOS 13.3 or later, Intel and Apple Silicon | Open the `.dmg` and drag SolarView into Applications. |
| Debian or Ubuntu x64 | Open the `.deb` in your system package installer. |

## Download the portable browser version

1. Open [SolarView.html](download/SolarView.html) on GitHub and click **Download raw file** in the file toolbar.
2. Double-click the downloaded `SolarView.html` to open it in your browser.

The download includes the artwork, simulation, and Live mode. It runs offline without an editor, installer, or server. The source links in the app open external websites.

## Explore

- Explore the eight planets in a diagram or switch to a view with proportional orbital distances.
- Select the Sun or one of the eight planets in the map or list to open its profile. Use **Focus planet** to follow a planet around its orbit.
- In **To scale**, select **Live** to see estimated current positions, orbital speeds, and spin. Expand **Live positions and speeds** for the full set of readings.
- Use **Compare** to see two planets’ diameters at the same scale and compare their orbital periods, temperatures, and other properties.
- Open **Guide** for keyboard shortcuts and touch controls.

The simulation uses circular orbits and proportional orbital periods. The distance view enlarges planet markers for visibility. Body data is approximate and based on the [NASA Planetary Fact Sheet](https://nssdc.gsfc.nasa.gov/planetary/factsheet/index.html), [NASA’s planet sizes reference](https://science.nasa.gov/solar-system/planet-sizes-and-locations-in-our-solar-system/), and [NASA Sun Facts](https://science.nasa.gov/sun/facts/).

Live mode uses the device clock with the [NASA JPL position model for 1800–2050](https://ssd.jpl.nasa.gov/planets/approx_pos.html) and [NASA JPL’s linear axial rotation constants](https://naif.jpl.nasa.gov/pub/naif/generic_kernels/pck/pck00011.tpc). Positions are heliocentric and projected onto the ecliptic plane. Earth’s position uses the Earth–Moon barycenter. The modeled view and clock update once per second.

Planet artwork and starfield adapted from [Solar System Scope textures](https://www.solarsystemscope.com/textures/) by INOVE, licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The textures were projected, shaded, or color-adjusted for this app.

## Update the download

Open `index.html` in a browser while editing the source. After making changes, run `python3 tools/build_portable.py` from the repository root and commit the regenerated `download/SolarView.html` with the source changes. The build uses Python’s standard library.

## Build and publish desktop installers

1. Set the version in `src-tauri/tauri.conf.json` and push the source changes.
2. Run **Build SolarView installers** from the repository’s **Actions** tab and extract the installer artifacts from the completed run.
3. Draft a GitHub Release for that version, attach the `.exe`, `.dmg`, and `.deb` files, and publish the release when the installers are ready to share.

Public downloads on macOS need Developer ID signing and Apple notarization for a smooth first launch. Sign the Windows installer for public distribution to reduce publisher warnings. The workflow produces unsigned test installers by default, with an ad-hoc signature on macOS. [macOS signing guide](https://v2.tauri.app/distribute/sign/macos/) · [Windows signing guide](https://v2.tauri.app/distribute/sign/windows/)

To build on your own machine, install Node.js, Rust, and [Tauri’s prerequisites](https://v2.tauri.app/start/prerequisites/). Then run `npm ci` and `npm run desktop:build`. Tauri writes the installer to `src-tauri/target/release/bundle/`.
