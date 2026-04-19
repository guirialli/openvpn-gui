{ pkgs ? import <nixpkgs> {} }:

pkgs.mkShell {
  buildInputs = with pkgs; [
    nodejs
    glib          # libgobject, libglib, libgio
    nss           # libnss3, libnssutil3, libsmime3
    nspr          # libnspr4
    dbus          # libdbus-1
    atk           # libatk-1.0
    at-spi2-atk   # libatk-bridge-2.0
    cups          # libcups
    gtk3          # libgtk-3
    pango         # libpango
    cairo         # libcairo
    xorg.libX11
    xorg.libXcomposite
    xorg.libXdamage
    xorg.libXext
    xorg.libXfixes
    xorg.libXrandr
    mesa          # libgbm
    libgbm
    libdrm
    expat
    xorg.libxcb
    alsa-lib      # libasound
    at-spi2-core  # libatspi
  ];

  shellHook = ''
    export LD_LIBRARY_PATH=${with pkgs; lib.makeLibraryPath [
      glib nss nspr dbus atk at-spi2-atk cups gtk3 pango cairo
      xorg.libX11 xorg.libXcomposite xorg.libXdamage xorg.libXext
      xorg.libXfixes xorg.libXrandr mesa libdrm expat xorg.libxcb
      alsa-lib at-spi2-core libgbm
    ]}:$LD_LIBRARY_PATH
  '';
}