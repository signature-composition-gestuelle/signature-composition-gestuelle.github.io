{
 "patcher": {
  "fileversion": 1,
  "appversion": {
   "major": 9,
   "minor": 2,
   "revision": 0,
   "architecture": "x64",
   "modernui": 1
  },
  "classnamespace": "box",
  "rect": [
   121.0,
   283.0,
   1773.0,
   820.0
  ],
  "openinpresentation": 1,
  "boxes": [
   {
    "box": {
     "id": "obj-10",
     "maxclass": "number",
     "maximum": 7,
     "minimum": 0,
     "numinlets": 1,
     "numoutlets": 2,
     "outlettype": [
      "",
      "bang"
     ],
     "parameter_enable": 0,
     "patching_rect": [
      1648.0,
      306.0,
      50.0,
      22.0
     ]
    }
   },
   {
    "box": {
     "id": "obj-4",
     "maxclass": "newobj",
     "numinlets": 1,
     "numoutlets": 1,
     "outlettype": [
      "bang"
     ],
     "patching_rect": [
      1230.5,
      689.0,
      58.0,
      22.0
     ],
     "text": "loadbang"
    }
   },
   {
    "box": {
     "id": "obj-9",
     "maxclass": "message",
     "numinlets": 2,
     "numoutlets": 1,
     "outlettype": [
      ""
     ],
     "patching_rect": [
      1230.5,
      718.0,
      29.5,
      22.0
     ],
     "text": "set"
    }
   },
   {
    "box": {
     "id": "obj-7",
     "maxclass": "message",
     "numinlets": 2,
     "numoutlets": 1,
     "outlettype": [
      ""
     ],
     "patching_rect": [
      1059.0,
      760.0,
      569.0,
      22.0
     ],
     "text": "checked ref3 0 10"
    }
   },
   {
    "box": {
     "id": "obj-6",
     "maxclass": "message",
     "numinlets": 2,
     "numoutlets": 1,
     "outlettype": [
      ""
     ],
     "patching_rect": [
      603.0,
      760.0,
      201.0,
      22.0
     ],
     "text": "/head_ypr/rolloff 32.03"
    }
   },
   {
    "box": {
     "id": "obj-5",
     "linecount": 6,
     "maxclass": "message",
     "numinlets": 2,
     "numoutlets": 1,
     "outlettype": [
      ""
     ],
     "patching_rect": [
      280.0,
      760.0,
      201.0,
      89.0
     ],
     "text": "/td/check head_ypr smooth 0.6626 minvis 0.7443 eyegain 2.963 profilelimit 0.7731 yawon 0.7191 yawoff 0.7083 pitchon 0.3577 pitchoff 0.3559 rollon 32.36 rolloff 32.03"
    }
   },
   {
    "box": {
     "id": "obj-3",
     "maxclass": "newobj",
     "numinlets": 1,
     "numoutlets": 0,
     "patching_rect": [
      1015.0,
      645.0,
      103.0,
      22.0
     ],
     "text": "s to_sig_interface"
    }
   },
   {
    "box": {
     "id": "obj-2",
     "maxclass": "newobj",
     "numinlets": 0,
     "numoutlets": 1,
     "outlettype": [
      ""
     ],
     "patching_rect": [
      253.0,
      96.0,
      101.0,
      22.0
     ],
     "text": "r to_sig_interface"
    }
   },
   {
    "box": {
     "fontface": 1,
     "id": "c-title",
     "maxclass": "comment",
     "numinlets": 1,
     "numoutlets": 0,
     "patching_rect": [
      20.0,
      10.0,
      700.0,
      20.0
     ],
     "text": "SigNature · paramètres TouchDesigner (pont 00_bridge.py) — Max ↔ TD : réception 10306, envoi 10305"
    }
   },
   {
    "box": {
     "id": "rx",
     "maxclass": "newobj",
     "numinlets": 1,
     "numoutlets": 2,
     "outlettype": [
      "",
      ""
     ],
     "patching_rect": [
      20.0,
      40.0,
      210.0,
      22.0
     ],
     "text": "spat5.osc.udpreceive @port 10306"
    }
   },
   {
    "box": {
     "id": "key",
     "maxclass": "newobj",
     "numinlets": 0,
     "numoutlets": 4,
     "outlettype": [
      "int",
      "int",
      "int",
      "int"
     ],
     "patching_rect": [
      159.0,
      68.0,
      40.0,
      22.0
     ],
     "text": "key"
    }
   },
   {
    "box": {
     "id": "pk",
     "maxclass": "newobj",
     "numinlets": 1,
     "numoutlets": 1,
     "outlettype": [
      ""
     ],
     "patching_rect": [
      159.0,
      96.0,
      85.0,
      22.0
     ],
     "text": "prepend typed"
    }
   },
   {
    "box": {
     "embed": 0,
     "filename": "sig_tdparams.js",
     "id": "ui",
     "maxclass": "v8ui",
     "numinlets": 1,
     "numoutlets": 3,
     "outlettype": [
      "",
      "",
      ""
     ],
     "parameter_enable": 0,
     "patching_rect": [
      20.0,
      140.0,
      974.0,
      571.0
     ],
     "presentation": 1,
     "presentation_rect": [
      33.0,
      42.0,
      960.0,
      600.0
     ],
     "textfile": {
      "filename": "sig_tdparams.js",
      "flags": 0,
      "embed": 0,
      "autowatch": 1
     },
     "varname": "v8ui_AA"
    }
   },
   {
    "box": {
     "id": "tx",
     "maxclass": "newobj",
     "numinlets": 1,
     "numoutlets": 2,
     "outlettype": [
      "",
      ""
     ],
     "patching_rect": [
      20.0,
      760.0,
      250.0,
      22.0
     ],
     "text": "spat5.osc.udpsend 127.0.0.1 @port 10305"
    }
   },
   {
    "box": {
     "id": "p1",
     "maxclass": "newobj",
     "numinlets": 1,
     "numoutlets": 0,
     "patching_rect": [
      490.5,
      760.0,
      95.0,
      22.0
     ],
     "text": "print td-param"
    }
   },
   {
    "box": {
     "id": "p2",
     "maxclass": "newobj",
     "numinlets": 1,
     "numoutlets": 0,
     "patching_rect": [
      961.0,
      760.0,
      90.0,
      22.0
     ],
     "text": "print td-info"
    }
   },
   {
    "box": {
     "id": "c-out",
     "maxclass": "comment",
     "numinlets": 1,
     "numoutlets": 0,
     "patching_rect": [
      20.0,
      790.0,
      600.0,
      20.0
     ],
     "text": "sortie 0 → TD · sortie 1 : chaque changement /alias/param valeur · sortie 2 : infos et erreurs"
    }
   },
   {
    "box": {
     "fontface": 1,
     "id": "c-msg",
     "maxclass": "comment",
     "numinlets": 1,
     "numoutlets": 0,
     "patching_rect": [
      1015.0,
      110.0,
      139.0,
      20.0
     ],
     "text": "Messages (à la spat5) :"
    }
   },
   {
    "box": {
     "id": "m0",
     "maxclass": "message",
     "numinlets": 2,
     "numoutlets": 1,
     "outlettype": [
      ""
     ],
     "patching_rect": [
      1015.0,
      140.0,
      120.0,
      22.0
     ],
     "text": "/head_ypr/yawon 0.4"
    }
   },
   {
    "box": {
     "id": "m1",
     "maxclass": "message",
     "numinlets": 2,
     "numoutlets": 1,
     "outlettype": [
      ""
     ],
     "patching_rect": [
      1015.0,
      168.0,
      161.0,
      22.0
     ],
     "text": "/head_ypr/seuils/yawon 0.45"
    }
   },
   {
    "box": {
     "id": "m2",
     "maxclass": "message",
     "numinlets": 2,
     "numoutlets": 1,
     "outlettype": [
      ""
     ],
     "patching_rect": [
      1015.0,
      196.0,
      120.0,
      22.0
     ],
     "text": "/head_ypr/yawon get"
    }
   },
   {
    "box": {
     "id": "m3",
     "maxclass": "message",
     "numinlets": 2,
     "numoutlets": 1,
     "outlettype": [
      ""
     ],
     "patching_rect": [
      1015.0,
      224.0,
      181.0,
      22.0
     ],
     "text": "/head_ypr/yawon ramp 0.8 2000"
    }
   },
   {
    "box": {
     "id": "m4",
     "maxclass": "message",
     "numinlets": 2,
     "numoutlets": 1,
     "outlettype": [
      ""
     ],
     "patching_rect": [
      1015.0,
      252.0,
      126.0,
      22.0
     ],
     "text": "/head_ypr/yawon stop"
    }
   },
   {
    "box": {
     "id": "m5",
     "maxclass": "message",
     "numinlets": 2,
     "numoutlets": 1,
     "outlettype": [
      ""
     ],
     "patching_rect": [
      1015.0,
      280.0,
      139.0,
      22.0
     ],
     "text": "/head_ypr/yawon default"
    }
   },
   {
    "box": {
     "id": "m6",
     "maxclass": "message",
     "numinlets": 2,
     "numoutlets": 1,
     "outlettype": [
      ""
     ],
     "patching_rect": [
      1015.0,
      308.0,
      125.0,
      22.0
     ],
     "text": "/head_ypr/yawon lock"
    }
   },
   {
    "box": {
     "id": "m7",
     "maxclass": "message",
     "numinlets": 2,
     "numoutlets": 1,
     "outlettype": [
      ""
     ],
     "patching_rect": [
      1015.0,
      336.0,
      138.0,
      22.0
     ],
     "text": "/head_ypr/yawon unlock"
    }
   },
   {
    "box": {
     "id": "m8",
     "maxclass": "message",
     "numinlets": 2,
     "numoutlets": 1,
     "outlettype": [
      ""
     ],
     "patching_rect": [
      1015.0,
      364.0,
      161.0,
      22.0
     ],
     "text": "/baguette_stroke/signal wrist"
    }
   },
   {
    "box": {
     "id": "m9",
     "maxclass": "message",
     "numinlets": 2,
     "numoutlets": 1,
     "outlettype": [
      ""
     ],
     "patching_rect": [
      1015.0,
      392.0,
      114.0,
      22.0
     ],
     "text": "/body3d/printnames"
    }
   },
   {
    "box": {
     "id": "m10",
     "maxclass": "message",
     "numinlets": 2,
     "numoutlets": 1,
     "outlettype": [
      ""
     ],
     "patching_rect": [
      1015.0,
      420.0,
      42.0,
      22.0
     ],
     "text": "/dump"
    }
   },
   {
    "box": {
     "id": "m11",
     "maxclass": "message",
     "numinlets": 2,
     "numoutlets": 1,
     "outlettype": [
      ""
     ],
     "patching_rect": [
      1015.0,
      448.0,
      31.0,
      22.0
     ],
     "text": "/info"
    }
   },
   {
    "box": {
     "id": "m12",
     "maxclass": "message",
     "numinlets": 2,
     "numoutlets": 1,
     "outlettype": [
      ""
     ],
     "patching_rect": [
      1015.0,
      476.0,
      57.0,
      22.0
     ],
     "text": "/describe"
    }
   },
   {
    "box": {
     "id": "m13",
     "maxclass": "message",
     "numinlets": 2,
     "numoutlets": 1,
     "outlettype": [
      ""
     ],
     "patching_rect": [
      1015.0,
      504.0,
      79.0,
      22.0
     ],
     "text": "theme ambre"
    }
   },
   {
    "box": {
     "id": "m14",
     "maxclass": "message",
     "numinlets": 2,
     "numoutlets": 1,
     "outlettype": [
      ""
     ],
     "patching_rect": [
      1015.0,
      532.0,
      65.0,
      22.0
     ],
     "text": "theme vert"
    }
   },
   {
    "box": {
     "id": "m15",
     "maxclass": "message",
     "numinlets": 2,
     "numoutlets": 1,
     "outlettype": [
      ""
     ],
     "patching_rect": [
      1015.0,
      560.0,
      71.0,
      22.0
     ],
     "text": "theme cyan"
    }
   },
   {
    "box": {
     "id": "m16",
     "maxclass": "message",
     "numinlets": 2,
     "numoutlets": 1,
     "outlettype": [
      ""
     ],
     "patching_rect": [
      1015.0,
      588.0,
      129.0,
      22.0
     ],
     "text": "select head_ypr Seuils"
    }
   },
   {
    "box": {
     "id": "obj-1",
     "maxclass": "message",
     "numinlets": 2,
     "numoutlets": 1,
     "outlettype": [
      ""
     ],
     "patching_rect": [
      361.0,
      96.0,
      35.0,
      22.0
     ],
     "text": "open"
    }
   },
   {
    "box": {
     "id": "m17",
     "maxclass": "message",
     "numinlets": 2,
     "numoutlets": 1,
     "outlettype": [
      ""
     ],
     "patching_rect": [
      1225.0,
      140.0,
      84.0,
      22.0
     ],
     "text": "brightness 0.6"
    }
   },
   {
    "box": {
     "id": "m18",
     "maxclass": "message",
     "numinlets": 2,
     "numoutlets": 1,
     "outlettype": [
      ""
     ],
     "patching_rect": [
      1225.0,
      168.0,
      74.0,
      22.0
     ],
     "text": "brightness 1"
    }
   },
   {
    "box": {
     "id": "m19",
     "maxclass": "message",
     "numinlets": 2,
     "numoutlets": 1,
     "outlettype": [
      ""
     ],
     "patching_rect": [
      1225.0,
      196.0,
      102.0,
      22.0
     ],
     "text": "/head_ypr/mute 1"
    }
   },
   {
    "box": {
     "id": "m20",
     "maxclass": "message",
     "numinlets": 2,
     "numoutlets": 1,
     "outlettype": [
      ""
     ],
     "patching_rect": [
      1225.0,
      224.0,
      102.0,
      22.0
     ],
     "text": "/head_ypr/mute 0"
    }
   },
   {
    "box": {
     "fontface": 1,
     "id": "c-pre",
     "maxclass": "comment",
     "numinlets": 1,
     "numoutlets": 0,
     "patching_rect": [
      1375.0,
      110.0,
      120.0,
      20.0
     ],
     "text": "Presets et concert :"
    }
   },
   {
    "box": {
     "id": "mp0",
     "maxclass": "message",
     "numinlets": 2,
     "numoutlets": 1,
     "outlettype": [
      ""
     ],
     "patching_rect": [
      1375.0,
      140.0,
      143.0,
      22.0
     ],
     "text": "/preset/save reference all"
    }
   },
   {
    "box": {
     "id": "mp1",
     "maxclass": "message",
     "numinlets": 2,
     "numoutlets": 1,
     "outlettype": [
      ""
     ],
     "patching_rect": [
      1375.0,
      168.0,
      135.0,
      22.0
     ],
     "text": "/preset/save essai page"
    }
   },
   {
    "box": {
     "id": "mp2",
     "maxclass": "message",
     "numinlets": 2,
     "numoutlets": 1,
     "outlettype": [
      ""
     ],
     "patching_rect": [
      1375.0,
      196.0,
      131.0,
      22.0
     ],
     "text": "/preset/recall reference"
    }
   },
   {
    "box": {
     "id": "mp3",
     "maxclass": "message",
     "numinlets": 2,
     "numoutlets": 1,
     "outlettype": [
      ""
     ],
     "patching_rect": [
      1375.0,
      224.0,
      75.0,
      22.0
     ],
     "text": "/preset/undo"
    }
   },
   {
    "box": {
     "id": "mp4",
     "maxclass": "message",
     "numinlets": 2,
     "numoutlets": 1,
     "outlettype": [
      ""
     ],
     "patching_rect": [
      1375.0,
      252.0,
      63.0,
      22.0
     ],
     "text": "/preset/list"
    }
   },
   {
    "box": {
     "id": "mp5",
     "maxclass": "message",
     "numinlets": 2,
     "numoutlets": 1,
     "outlettype": [
      ""
     ],
     "patching_rect": [
      1375.0,
      280.0,
      89.0,
      22.0
     ],
     "text": "/preset/file sine"
    }
   },
   {
    "box": {
     "id": "mp6",
     "maxclass": "message",
     "numinlets": 2,
     "numoutlets": 1,
     "outlettype": [
      ""
     ],
     "patching_rect": [
      1375.0,
      308.0,
      101.0,
      22.0
     ],
     "text": "/preset/file defaut"
    }
   },
   {
    "box": {
     "id": "mp7",
     "maxclass": "message",
     "numinlets": 2,
     "numoutlets": 1,
     "outlettype": [
      ""
     ],
     "patching_rect": [
      1375.0,
      336.0,
      61.0,
      22.0
     ],
     "text": "/concert 1"
    }
   },
   {
    "box": {
     "id": "mp8",
     "maxclass": "message",
     "numinlets": 2,
     "numoutlets": 1,
     "outlettype": [
      ""
     ],
     "patching_rect": [
      1375.0,
      364.0,
      61.0,
      22.0
     ],
     "text": "/concert 0"
    }
   },
   {
    "box": {
     "id": "fp-route",
     "maxclass": "newobj",
     "numinlets": 2,
     "numoutlets": 2,
     "outlettype": [
      "",
      ""
     ],
     "patching_rect": [
      20.0,
      68.0,
      121.0,
      22.0
     ],
     "text": "routepass FullPacket"
    }
   },
   {
    "box": {
     "id": "fp-iter",
     "maxclass": "newobj",
     "numinlets": 1,
     "numoutlets": 2,
     "outlettype": [
      "",
      ""
     ],
     "patching_rect": [
      20.0,
      96.0,
      95.0,
      22.0
     ],
     "text": "spat5.osc.iter"
    }
   },
   {
    "box": {
     "id": "fp-com",
     "maxclass": "comment",
     "numinlets": 1,
     "numoutlets": 0,
     "patching_rect": [
      240.0,
      68.0,
      315.0,
      20.0
     ],
     "text": "paquets groupés (bundles) → spat5.osc.iter → messages"
    }
   },
   {
    "box": {
     "fontface": 1,
     "id": "c-num",
     "maxclass": "comment",
     "numinlets": 1,
     "numoutlets": 0,
     "patching_rect": [
      1585.0,
      80.0,
      113.0,
      20.0
     ],
     "text": "Numéros et glow :"
    }
   },
   {
    "box": {
     "id": "mn0",
     "maxclass": "message",
     "numinlets": 2,
     "numoutlets": 1,
     "outlettype": [
      ""
     ],
     "patching_rect": [
      1585.0,
      110.0,
      126.0,
      22.0
     ],
     "text": "/preset/number intro 1"
    }
   },
   {
    "box": {
     "id": "mn1",
     "maxclass": "message",
     "numinlets": 2,
     "numoutlets": 1,
     "outlettype": [
      ""
     ],
     "patching_rect": [
      1585.0,
      138.0,
      146.0,
      22.0
     ],
     "text": "/preset/number intro none"
    }
   },
   {
    "box": {
     "id": "mn2",
     "maxclass": "message",
     "numinlets": 2,
     "numoutlets": 1,
     "outlettype": [
      ""
     ],
     "patching_rect": [
      1585.0,
      166.0,
      87.0,
      22.0
     ],
     "text": "/preset/recall 1"
    }
   },
   {
    "box": {
     "id": "mn3",
     "maxclass": "message",
     "numinlets": 2,
     "numoutlets": 1,
     "outlettype": [
      ""
     ],
     "patching_rect": [
      1585.0,
      194.0,
      71.0,
      22.0
     ],
     "text": "/preset/next"
    }
   },
   {
    "box": {
     "id": "mn4",
     "maxclass": "message",
     "numinlets": 2,
     "numoutlets": 1,
     "outlettype": [
      ""
     ],
     "patching_rect": [
      1585.0,
      222.0,
      72.0,
      22.0
     ],
     "text": "/preset/prev"
    }
   },
   {
    "box": {
     "id": "mn5",
     "maxclass": "message",
     "numinlets": 2,
     "numoutlets": 1,
     "outlettype": [
      ""
     ],
     "patching_rect": [
      1585.0,
      250.0,
      68.0,
      22.0
     ],
     "text": "/preset/first"
    }
   },
   {
    "box": {
     "id": "mn6",
     "maxclass": "message",
     "numinlets": 2,
     "numoutlets": 1,
     "outlettype": [
      ""
     ],
     "patching_rect": [
      1585.0,
      278.0,
      63.0,
      22.0
     ],
     "text": "/preset/list"
    }
   },
   {
    "box": {
     "id": "mn7",
     "maxclass": "message",
     "numinlets": 2,
     "numoutlets": 1,
     "outlettype": [
      ""
     ],
     "patching_rect": [
      1585.0,
      306.0,
      50.0,
      22.0
     ],
     "text": "glow $1"
    }
   },
   {
    "box": {
     "id": "c-version",
     "maxclass": "comment",
     "text": "Version du patch : 05 — copie de sig_tdparams_05.maxpat (01.12.2026, 23 h 30) · interface sig_tdparams.js 0.3.7 · pont TouchDesigner 00_bridge.py 0.1.7. Voir LISEZMOI.md. Un seul patch à la fois : le port 10306 ne peut être écouté que par un objet.",
     "numinlets": 1,
     "numoutlets": 0,
     "linecount": 2,
     "patching_rect": [
      20.0,
      869.0,
      900.0,
      34.0
     ],
     "fontface": 2
    }
   }
  ],
  "lines": [
   {
    "patchline": {
     "destination": [
      "ui",
      0
     ],
     "source": [
      "fp-iter",
      0
     ]
    }
   },
   {
    "patchline": {
     "destination": [
      "fp-iter",
      0
     ],
     "source": [
      "fp-route",
      0
     ]
    }
   },
   {
    "patchline": {
     "destination": [
      "ui",
      0
     ],
     "source": [
      "fp-route",
      1
     ]
    }
   },
   {
    "patchline": {
     "destination": [
      "pk",
      0
     ],
     "source": [
      "key",
      0
     ]
    }
   },
   {
    "patchline": {
     "destination": [
      "obj-3",
      0
     ],
     "hidden": 1,
     "source": [
      "m0",
      0
     ]
    }
   },
   {
    "patchline": {
     "destination": [
      "obj-3",
      0
     ],
     "hidden": 1,
     "source": [
      "m1",
      0
     ]
    }
   },
   {
    "patchline": {
     "destination": [
      "obj-3",
      0
     ],
     "hidden": 1,
     "source": [
      "m10",
      0
     ]
    }
   },
   {
    "patchline": {
     "destination": [
      "obj-3",
      0
     ],
     "hidden": 1,
     "source": [
      "m11",
      0
     ]
    }
   },
   {
    "patchline": {
     "destination": [
      "obj-3",
      0
     ],
     "hidden": 1,
     "source": [
      "m12",
      0
     ]
    }
   },
   {
    "patchline": {
     "destination": [
      "obj-3",
      0
     ],
     "hidden": 1,
     "source": [
      "m13",
      0
     ]
    }
   },
   {
    "patchline": {
     "destination": [
      "obj-3",
      0
     ],
     "hidden": 1,
     "source": [
      "m14",
      0
     ]
    }
   },
   {
    "patchline": {
     "destination": [
      "obj-3",
      0
     ],
     "hidden": 1,
     "source": [
      "m15",
      0
     ]
    }
   },
   {
    "patchline": {
     "destination": [
      "obj-3",
      0
     ],
     "hidden": 1,
     "source": [
      "m16",
      0
     ]
    }
   },
   {
    "patchline": {
     "destination": [
      "obj-3",
      0
     ],
     "hidden": 1,
     "source": [
      "m17",
      0
     ]
    }
   },
   {
    "patchline": {
     "destination": [
      "obj-3",
      0
     ],
     "hidden": 1,
     "source": [
      "m18",
      0
     ]
    }
   },
   {
    "patchline": {
     "destination": [
      "obj-3",
      0
     ],
     "hidden": 1,
     "source": [
      "m19",
      0
     ]
    }
   },
   {
    "patchline": {
     "destination": [
      "obj-3",
      0
     ],
     "hidden": 1,
     "source": [
      "m2",
      0
     ]
    }
   },
   {
    "patchline": {
     "destination": [
      "obj-3",
      0
     ],
     "hidden": 1,
     "source": [
      "m20",
      0
     ]
    }
   },
   {
    "patchline": {
     "destination": [
      "obj-3",
      0
     ],
     "hidden": 1,
     "source": [
      "m3",
      0
     ]
    }
   },
   {
    "patchline": {
     "destination": [
      "obj-3",
      0
     ],
     "hidden": 1,
     "source": [
      "m4",
      0
     ]
    }
   },
   {
    "patchline": {
     "destination": [
      "obj-3",
      0
     ],
     "hidden": 1,
     "source": [
      "m5",
      0
     ]
    }
   },
   {
    "patchline": {
     "destination": [
      "obj-3",
      0
     ],
     "hidden": 1,
     "source": [
      "m6",
      0
     ]
    }
   },
   {
    "patchline": {
     "destination": [
      "obj-3",
      0
     ],
     "hidden": 1,
     "source": [
      "m7",
      0
     ]
    }
   },
   {
    "patchline": {
     "destination": [
      "obj-3",
      0
     ],
     "hidden": 1,
     "source": [
      "m8",
      0
     ]
    }
   },
   {
    "patchline": {
     "destination": [
      "obj-3",
      0
     ],
     "hidden": 1,
     "source": [
      "m9",
      0
     ]
    }
   },
   {
    "patchline": {
     "destination": [
      "obj-3",
      0
     ],
     "hidden": 1,
     "source": [
      "mn0",
      0
     ]
    }
   },
   {
    "patchline": {
     "destination": [
      "obj-3",
      0
     ],
     "hidden": 1,
     "source": [
      "mn1",
      0
     ]
    }
   },
   {
    "patchline": {
     "destination": [
      "obj-3",
      0
     ],
     "hidden": 1,
     "source": [
      "mn2",
      0
     ]
    }
   },
   {
    "patchline": {
     "destination": [
      "obj-3",
      0
     ],
     "hidden": 1,
     "source": [
      "mn3",
      0
     ]
    }
   },
   {
    "patchline": {
     "destination": [
      "obj-3",
      0
     ],
     "hidden": 1,
     "source": [
      "mn4",
      0
     ]
    }
   },
   {
    "patchline": {
     "destination": [
      "obj-3",
      0
     ],
     "hidden": 1,
     "source": [
      "mn5",
      0
     ]
    }
   },
   {
    "patchline": {
     "destination": [
      "obj-3",
      0
     ],
     "hidden": 1,
     "source": [
      "mn6",
      0
     ]
    }
   },
   {
    "patchline": {
     "destination": [
      "obj-3",
      0
     ],
     "hidden": 1,
     "source": [
      "mn7",
      0
     ]
    }
   },
   {
    "patchline": {
     "destination": [
      "obj-3",
      0
     ],
     "hidden": 1,
     "source": [
      "mp0",
      0
     ]
    }
   },
   {
    "patchline": {
     "destination": [
      "obj-3",
      0
     ],
     "hidden": 1,
     "source": [
      "mp1",
      0
     ]
    }
   },
   {
    "patchline": {
     "destination": [
      "obj-3",
      0
     ],
     "hidden": 1,
     "source": [
      "mp2",
      0
     ]
    }
   },
   {
    "patchline": {
     "destination": [
      "obj-3",
      0
     ],
     "hidden": 1,
     "source": [
      "mp3",
      0
     ]
    }
   },
   {
    "patchline": {
     "destination": [
      "obj-3",
      0
     ],
     "hidden": 1,
     "source": [
      "mp4",
      0
     ]
    }
   },
   {
    "patchline": {
     "destination": [
      "obj-3",
      0
     ],
     "hidden": 1,
     "source": [
      "mp5",
      0
     ]
    }
   },
   {
    "patchline": {
     "destination": [
      "obj-3",
      0
     ],
     "hidden": 1,
     "source": [
      "mp6",
      0
     ]
    }
   },
   {
    "patchline": {
     "destination": [
      "obj-3",
      0
     ],
     "hidden": 1,
     "source": [
      "mp7",
      0
     ]
    }
   },
   {
    "patchline": {
     "destination": [
      "obj-3",
      0
     ],
     "hidden": 1,
     "source": [
      "mp8",
      0
     ]
    }
   },
   {
    "patchline": {
     "destination": [
      "ui",
      0
     ],
     "source": [
      "obj-1",
      0
     ]
    }
   },
   {
    "patchline": {
     "destination": [
      "mn7",
      0
     ],
     "source": [
      "obj-10",
      0
     ]
    }
   },
   {
    "patchline": {
     "destination": [
      "ui",
      0
     ],
     "source": [
      "obj-2",
      0
     ]
    }
   },
   {
    "patchline": {
     "destination": [
      "obj-9",
      0
     ],
     "source": [
      "obj-4",
      0
     ]
    }
   },
   {
    "patchline": {
     "destination": [
      "obj-5",
      0
     ],
     "order": 2,
     "source": [
      "obj-9",
      0
     ]
    }
   },
   {
    "patchline": {
     "destination": [
      "obj-6",
      0
     ],
     "order": 1,
     "source": [
      "obj-9",
      0
     ]
    }
   },
   {
    "patchline": {
     "destination": [
      "obj-7",
      0
     ],
     "order": 0,
     "source": [
      "obj-9",
      0
     ]
    }
   },
   {
    "patchline": {
     "destination": [
      "ui",
      0
     ],
     "source": [
      "pk",
      0
     ]
    }
   },
   {
    "patchline": {
     "destination": [
      "fp-route",
      0
     ],
     "source": [
      "rx",
      0
     ]
    }
   },
   {
    "patchline": {
     "destination": [
      "obj-5",
      1
     ],
     "order": 0,
     "source": [
      "ui",
      0
     ]
    }
   },
   {
    "patchline": {
     "destination": [
      "obj-6",
      1
     ],
     "order": 0,
     "source": [
      "ui",
      1
     ]
    }
   },
   {
    "patchline": {
     "destination": [
      "obj-7",
      1
     ],
     "order": 0,
     "source": [
      "ui",
      2
     ]
    }
   },
   {
    "patchline": {
     "destination": [
      "p1",
      0
     ],
     "order": 1,
     "source": [
      "ui",
      1
     ]
    }
   },
   {
    "patchline": {
     "destination": [
      "p2",
      0
     ],
     "order": 1,
     "source": [
      "ui",
      2
     ]
    }
   },
   {
    "patchline": {
     "destination": [
      "tx",
      0
     ],
     "order": 1,
     "source": [
      "ui",
      0
     ]
    }
   }
  ],
  "autosave": 0
 }
}