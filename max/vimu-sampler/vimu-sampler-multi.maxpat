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
			60,
			60,
			1240,
			920
		],
		"boxes": [
			{
				"box": {
					"maxclass": "comment",
					"id": "title",
					"patching_rect": [
						30,
						10,
						900,
						20
					],
					"text": "vimu-sampler multi · deux mains, deux sons ou une grille de sons par main · réglages, moniteur, presets, banque et grilles dans le panneau (vimu_panel3.js). Description et historique : [p readme].",
					"presentation": 1,
					"presentation_rect": [
						10,
						6,
						760,
						20
					],
					"numinlets": 1,
					"numoutlets": 0,
					"fontsize": 13
				}
			},
			{
				"box": {
					"maxclass": "comment",
					"id": "help",
					"patching_rect": [
						30,
						30,
						900,
						34
					],
					"text": "Glisser un dossier de sons à gauche, CHARGER à l'ouverture. Grilles : page GRILLES ; la position des mains arrive par [r vimu_body3d] (liste /body3d/feat du script 03, 25 valeurs). Pour chaque main, SOURCE : SON FIXE, GRILLE A ou GRILLE B.",
					"presentation": 1,
					"presentation_rect": [
						10,
						820,
						1060,
						34
					],
					"numinlets": 1,
					"numoutlets": 0
				}
			},
			{
				"box": {
					"id": "drop",
					"maxclass": "dropfile",
					"numinlets": 1,
					"numoutlets": 2,
					"outlettype": [
						"",
						""
					],
					"patching_rect": [
						30,
						80,
						200,
						60
					],
					"presentation": 1,
					"presentation_rect": [
						10,
						860,
						200,
						50
					]
				}
			},
			{
				"box": {
					"maxclass": "comment",
					"id": "dropc",
					"patching_rect": [
						40,
						100,
						180,
						20
					],
					"text": "glisser un dossier de sons",
					"presentation": 1,
					"presentation_rect": [
						20,
						875,
						180,
						20
					],
					"numinlets": 1,
					"numoutlets": 0
				}
			},
			{
				"box": {
					"maxclass": "newobj",
					"id": "pdrop",
					"patching_rect": [
						30,
						150,
						90,
						22
					],
					"text": "prepend drop",
					"numinlets": 1,
					"numoutlets": 1,
					"outlettype": [
						""
					]
				}
			},
			{
				"box": {
					"maxclass": "newobj",
					"id": "poly",
					"patching_rect": [
						250,
						80,
						110,
						22
					],
					"text": "polybuffer~ sons",
					"numinlets": 1,
					"numoutlets": 2,
					"outlettype": [
						"",
						"bang"
					]
				}
			},
			{
				"box": {
					"maxclass": "comment",
					"id": "polyc",
					"patching_rect": [
						250,
						104,
						330,
						20
					],
					"text": "rempli par le panneau (ne pas y glisser de sons directement)",
					"numinlets": 1,
					"numoutlets": 0
				}
			},
			{
				"box": {
					"maxclass": "newobj",
					"id": "rdlg",
					"patching_rect": [
						30,
						220,
						90,
						22
					],
					"text": "route dialog",
					"numinlets": 1,
					"numoutlets": 2,
					"outlettype": [
						"",
						""
					]
				}
			},
			{
				"box": {
					"maxclass": "newobj",
					"id": "odlg",
					"patching_rect": [
						30,
						250,
						100,
						22
					],
					"text": "opendialog fold",
					"numinlets": 1,
					"numoutlets": 2,
					"outlettype": [
						"",
						"bang"
					]
				}
			},
			{
				"box": {
					"maxclass": "newobj",
					"id": "pch",
					"patching_rect": [
						30,
						280,
						140,
						22
					],
					"text": "prepend /banque/choisi",
					"numinlets": 1,
					"numoutlets": 1,
					"outlettype": [
						""
					]
				}
			},
			{
				"box": {
					"maxclass": "message",
					"id": "ann",
					"patching_rect": [
						180,
						280,
						100,
						22
					],
					"text": "/banque/annule",
					"numinlets": 2,
					"numoutlets": 1,
					"outlettype": [
						""
					]
				}
			},
			{
				"box": {
					"maxclass": "newobj",
					"id": "r_l_palm",
					"patching_rect": [
						30,
						300,
						110,
						22
					],
					"text": "r vimu_l_palm",
					"numinlets": 0,
					"numoutlets": 1,
					"outlettype": [
						""
					]
				}
			},
			{
				"box": {
					"maxclass": "newobj",
					"id": "p_l_palm",
					"patching_rect": [
						30,
						330,
						130,
						22
					],
					"text": "prepend /vimu/l_palm",
					"numinlets": 1,
					"numoutlets": 1,
					"outlettype": [
						""
					]
				}
			},
			{
				"box": {
					"maxclass": "newobj",
					"id": "r_l_index",
					"patching_rect": [
						180,
						300,
						110,
						22
					],
					"text": "r vimu_l_index",
					"numinlets": 0,
					"numoutlets": 1,
					"outlettype": [
						""
					]
				}
			},
			{
				"box": {
					"maxclass": "newobj",
					"id": "p_l_index",
					"patching_rect": [
						180,
						330,
						130,
						22
					],
					"text": "prepend /vimu/l_index",
					"numinlets": 1,
					"numoutlets": 1,
					"outlettype": [
						""
					]
				}
			},
			{
				"box": {
					"maxclass": "newobj",
					"id": "r_r_palm",
					"patching_rect": [
						330,
						300,
						110,
						22
					],
					"text": "r vimu_r_palm",
					"numinlets": 0,
					"numoutlets": 1,
					"outlettype": [
						""
					]
				}
			},
			{
				"box": {
					"maxclass": "newobj",
					"id": "p_r_palm",
					"patching_rect": [
						330,
						330,
						130,
						22
					],
					"text": "prepend /vimu/r_palm",
					"numinlets": 1,
					"numoutlets": 1,
					"outlettype": [
						""
					]
				}
			},
			{
				"box": {
					"maxclass": "newobj",
					"id": "r_r_index",
					"patching_rect": [
						480,
						300,
						110,
						22
					],
					"text": "r vimu_r_index",
					"numinlets": 0,
					"numoutlets": 1,
					"outlettype": [
						""
					]
				}
			},
			{
				"box": {
					"maxclass": "newobj",
					"id": "p_r_index",
					"patching_rect": [
						480,
						330,
						130,
						22
					],
					"text": "prepend /vimu/r_index",
					"numinlets": 1,
					"numoutlets": 1,
					"outlettype": [
						""
					]
				}
			},
			{
				"box": {
					"maxclass": "comment",
					"id": "rc",
					"patching_rect": [
						640,
						300,
						420,
						20
					],
					"text": "ou directement : [route /vimu/l_palm …] → messages /vimu/l_palm <22 valeurs> dans le panneau",
					"numinlets": 1,
					"numoutlets": 0
				}
			},
			{
				"box": {
					"maxclass": "newobj",
					"id": "key",
					"patching_rect": [
						640,
						330,
						40,
						22
					],
					"text": "key",
					"numinlets": 0,
					"numoutlets": 4,
					"outlettype": [
						"int",
						"int",
						"int",
						"int"
					]
				}
			},
			{
				"box": {
					"maxclass": "newobj",
					"id": "typed",
					"patching_rect": [
						640,
						360,
						90,
						22
					],
					"text": "prepend typed",
					"numinlets": 1,
					"numoutlets": 1,
					"outlettype": [
						""
					]
				}
			},
			{
				"box": {
					"maxclass": "message",
					"id": "ex0",
					"patching_rect": [
						760,
						80,
						150,
						22
					],
					"text": "/banque/charger",
					"numinlets": 2,
					"numoutlets": 1,
					"outlettype": [
						""
					]
				}
			},
			{
				"box": {
					"maxclass": "message",
					"id": "ex1",
					"patching_rect": [
						760,
						110,
						150,
						22
					],
					"text": "/banque/liste",
					"numinlets": 2,
					"numoutlets": 1,
					"outlettype": [
						""
					]
				}
			},
			{
				"box": {
					"maxclass": "message",
					"id": "ex2",
					"patching_rect": [
						760,
						140,
						150,
						22
					],
					"text": "/preset/save essai deux",
					"numinlets": 2,
					"numoutlets": 1,
					"outlettype": [
						""
					]
				}
			},
			{
				"box": {
					"maxclass": "message",
					"id": "ex3",
					"patching_rect": [
						760,
						170,
						150,
						22
					],
					"text": "/preset/recall 1",
					"numinlets": 2,
					"numoutlets": 1,
					"outlettype": [
						""
					]
				}
			},
			{
				"box": {
					"maxclass": "message",
					"id": "ex4",
					"patching_rect": [
						760,
						200,
						150,
						22
					],
					"text": "/preset/next",
					"numinlets": 2,
					"numoutlets": 1,
					"outlettype": [
						""
					]
				}
			},
			{
				"box": {
					"maxclass": "message",
					"id": "ex5",
					"patching_rect": [
						760,
						230,
						150,
						22
					],
					"text": "/copy gauche droite",
					"numinlets": 2,
					"numoutlets": 1,
					"outlettype": [
						""
					]
				}
			},
			{
				"box": {
					"maxclass": "message",
					"id": "ex6",
					"patching_rect": [
						920,
						80,
						150,
						22
					],
					"text": "/gauche/vmax 1",
					"numinlets": 2,
					"numoutlets": 1,
					"outlettype": [
						""
					]
				}
			},
			{
				"box": {
					"maxclass": "message",
					"id": "ex7",
					"patching_rect": [
						920,
						110,
						150,
						22
					],
					"text": "/deux/dead 25",
					"numinlets": 2,
					"numoutlets": 1,
					"outlettype": [
						""
					]
				}
			},
			{
				"box": {
					"maxclass": "message",
					"id": "ex8",
					"patching_rect": [
						920,
						140,
						150,
						22
					],
					"text": "/droite/inertie ramp 400 2000",
					"numinlets": 2,
					"numoutlets": 1,
					"outlettype": [
						""
					]
				}
			},
			{
				"box": {
					"maxclass": "message",
					"id": "ex9",
					"patching_rect": [
						920,
						170,
						150,
						22
					],
					"text": "/dump",
					"numinlets": 2,
					"numoutlets": 1,
					"outlettype": [
						""
					]
				}
			},
			{
				"box": {
					"maxclass": "message",
					"id": "ex10",
					"patching_rect": [
						920,
						200,
						150,
						22
					],
					"text": "theme ambre",
					"numinlets": 2,
					"numoutlets": 1,
					"outlettype": [
						""
					]
				}
			},
			{
				"box": {
					"maxclass": "message",
					"id": "ex11",
					"patching_rect": [
						920,
						230,
						150,
						22
					],
					"text": "theme vert",
					"numinlets": 2,
					"numoutlets": 1,
					"outlettype": [
						""
					]
				}
			},
			{
				"box": {
					"embed": 0,
					"filename": "vimu_panel3.js",
					"id": "panel",
					"maxclass": "v8ui",
					"numinlets": 1,
					"numoutlets": 8,
					"outlettype": [
						"",
						"",
						"",
						"",
						"",
						"",
						"",
						""
					],
					"parameter_enable": 0,
					"patching_rect": [
						30,
						400,
						1060,
						780
					],
					"presentation": 1,
					"presentation_rect": [
						10,
						30,
						1060,
						780
					],
					"textfile": {
						"filename": "vimu_panel3.js",
						"flags": 0,
						"embed": 0,
						"autowatch": 1
					}
				}
			},
			{
				"box": {
					"maxclass": "newobj",
					"id": "vg",
					"patching_rect": [
						30,
						1210,
						200,
						22
					],
					"text": "vimu-voix 0.2",
					"numinlets": 3,
					"numoutlets": 2,
					"outlettype": [
						"signal",
						"signal"
					]
				}
			},
			{
				"box": {
					"maxclass": "newobj",
					"id": "vd",
					"patching_rect": [
						300,
						1210,
						200,
						22
					],
					"text": "vimu-voix 0.8",
					"numinlets": 3,
					"numoutlets": 2,
					"outlettype": [
						"signal",
						"signal"
					]
				}
			},
			{
				"box": {
					"id": "gg",
					"lastchannelcount": 0,
					"maxclass": "live.gain~",
					"numinlets": 2,
					"numoutlets": 5,
					"outlettype": [
						"signal",
						"signal",
						"",
						"float",
						"list"
					],
					"parameter_enable": 1,
					"patching_rect": [
						30,
						1250,
						48,
						136
					],
					"saved_attribute_attributes": {
						"valueof": {
							"parameter_longname": "gain gauche",
							"parameter_mmax": 6.0,
							"parameter_mmin": -70.0,
							"parameter_modmode": 3,
							"parameter_shortname": "gain g",
							"parameter_type": 0,
							"parameter_unitstyle": 4
						}
					},
					"varname": "gain_gauche",
					"presentation": 1,
					"presentation_rect": [
						1080,
						60,
						48,
						136
					]
				}
			},
			{
				"box": {
					"id": "gd",
					"lastchannelcount": 0,
					"maxclass": "live.gain~",
					"numinlets": 2,
					"numoutlets": 5,
					"outlettype": [
						"signal",
						"signal",
						"",
						"float",
						"list"
					],
					"parameter_enable": 1,
					"patching_rect": [
						300,
						1250,
						48,
						136
					],
					"saved_attribute_attributes": {
						"valueof": {
							"parameter_longname": "gain droite",
							"parameter_mmax": 6.0,
							"parameter_mmin": -70.0,
							"parameter_modmode": 3,
							"parameter_shortname": "gain d",
							"parameter_type": 0,
							"parameter_unitstyle": 4
						}
					},
					"varname": "gain_droite",
					"presentation": 1,
					"presentation_rect": [
						1140,
						60,
						48,
						136
					]
				}
			},
			{
				"box": {
					"maxclass": "comment",
					"id": "ggc",
					"patching_rect": [
						30,
						1390,
						60,
						20
					],
					"text": "gauche",
					"presentation": 1,
					"presentation_rect": [
						1080,
						200,
						60,
						20
					],
					"numinlets": 1,
					"numoutlets": 0
				}
			},
			{
				"box": {
					"maxclass": "comment",
					"id": "gdc",
					"patching_rect": [
						300,
						1390,
						60,
						20
					],
					"text": "droite",
					"presentation": 1,
					"presentation_rect": [
						1140,
						200,
						60,
						20
					],
					"numinlets": 1,
					"numoutlets": 0
				}
			},
			{
				"box": {
					"maxclass": "newobj",
					"id": "lm",
					"patching_rect": [
						120,
						1250,
						90,
						22
					],
					"text": "loadmess -12",
					"numinlets": 1,
					"numoutlets": 1,
					"outlettype": [
						""
					]
				}
			},
			{
				"box": {
					"id": "dac",
					"maxclass": "ezdac~",
					"numinlets": 2,
					"numoutlets": 0,
					"patching_rect": [
						180,
						1410,
						45,
						45
					],
					"presentation": 1,
					"presentation_rect": [
						1105,
						230,
						45,
						45
					]
				}
			},
			{
				"box": {
					"maxclass": "newobj",
					"id": "sreg",
					"patching_rect": [
						600,
						1210,
						110,
						22
					],
					"text": "s vimu_reglages",
					"numinlets": 1,
					"numoutlets": 0,
					"outlettype": []
				}
			},
			{
				"box": {
					"maxclass": "newobj",
					"id": "sev",
					"patching_rect": [
						740,
						1210,
						100,
						22
					],
					"text": "s vimu_events",
					"numinlets": 1,
					"numoutlets": 0,
					"outlettype": []
				}
			},
			{
				"box": {
					"maxclass": "comment",
					"id": "outc",
					"patching_rect": [
						600,
						1240,
						460,
						34
					],
					"text": "[r vimu_reglages] : chaque changement /<voix>/<param> <valeur> · [r vimu_events] : saisi, lache, geste, declenche…",
					"numinlets": 1,
					"numoutlets": 0
				}
			},
			{
				"box": {
					"id": "r_b3d",
					"maxclass": "newobj",
					"text": "r vimu_body3d",
					"patching_rect": [
						630,
						330,
						100,
						22
					],
					"numinlets": 0,
					"numoutlets": 1,
					"outlettype": [
						""
					]
				}
			},
			{
				"box": {
					"id": "p_b3d",
					"maxclass": "newobj",
					"text": "prepend /body3d/feat",
					"patching_rect": [
						630,
						360,
						140,
						22
					],
					"numinlets": 1,
					"numoutlets": 1,
					"outlettype": [
						""
					]
				}
			},
			{
				"box": {
					"id": "ex_pg",
					"maxclass": "message",
					"text": "/page grilles",
					"patching_rect": [
						1080,
						260,
						100,
						22
					],
					"numinlets": 2,
					"numoutlets": 1,
					"outlettype": [
						""
					]
				}
			},
			{
				"box": {
					"maxclass": "newobj",
					"id": "readme",
					"text": "p readme",
					"numinlets": 0,
					"numoutlets": 0,
					"patching_rect": [
						960.0,
						10.0,
						70.0,
						22.0
					],
					"presentation": 1,
					"presentation_rect": [
						1100.0,
						6.0,
						70.0,
						22.0
					],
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
							100.0,
							100.0,
							740.0,
							900.0
						],
						"boxes": [
							{
								"box": {
									"maxclass": "comment",
									"id": "obj-r0",
									"text": "VIMU-SAMPLER MULTI · un son fixe ou une grille de sons par main · panneau vimu_panel3.js",
									"patching_rect": [
										15.0,
										15.0,
										700.0,
										20.0
									],
									"numinlets": 1,
									"numoutlets": 0,
									"linecount": 1,
									"fontface": 1
								}
							},
							{
								"box": {
									"maxclass": "comment",
									"id": "obj-r2",
									"text": "vimu-sampler : jouer des sons avec la rotation des mains (projet SigNature).",
									"patching_rect": [
										15.0,
										51.0,
										700.0,
										20.0
									],
									"numinlets": 1,
									"numoutlets": 0,
									"linecount": 1
								}
							},
							{
								"box": {
									"maxclass": "comment",
									"id": "obj-r3",
									"text": "Chaque main fait tourner, défiler ou déclencher un son, d'après la rotation mesurée par le script TouchDesigner 11_virtual_imu (messages /vimu/<capteur>, 22 valeurs).",
									"patching_rect": [
										15.0,
										77.0,
										700.0,
										40.0
									],
									"numinlets": 1,
									"numoutlets": 0,
									"linecount": 2
								}
							},
							{
								"box": {
									"maxclass": "comment",
									"id": "obj-r4",
									"text": "Trois modes par main : 1 BOUTON (la main tient le son, la rotation le fait défiler), 2 ARCHET (boucle, le volume suit l'enveloppe de rotation), 3 DÉCLENCH. (un geste franc lance le son entier).",
									"patching_rect": [
										15.0,
										123.0,
										700.0,
										60.0
									],
									"numinlets": 1,
									"numoutlets": 0,
									"linecount": 3
								}
							},
							{
								"box": {
									"maxclass": "comment",
									"id": "obj-r5",
									"text": "Tout se règle dans le panneau ([v8ui]) : réglages des deux mains, moniteur, presets, banque de sons. Les messages acceptés sont listés en tête du fichier JS du panneau.",
									"patching_rect": [
										15.0,
										189.0,
										700.0,
										40.0
									],
									"numinlets": 1,
									"numoutlets": 0,
									"linecount": 2
								}
							},
							{
								"box": {
									"maxclass": "comment",
									"id": "obj-r6",
									"text": "Démarrer : envoyer les données de virtual_imu sur [s vimu_l_palm], [s vimu_r_palm] (et vimu_l_index, vimu_r_index) ; glisser un dossier de sons sur le cadre à gauche ; aux ouvertures suivantes, cliquer sur CHARGER (rien ne se charge tout seul).",
									"patching_rect": [
										15.0,
										235.0,
										700.0,
										60.0
									],
									"numinlets": 1,
									"numoutlets": 0,
									"linecount": 3
								}
							},
							{
								"box": {
									"maxclass": "comment",
									"id": "obj-r7",
									"text": "Fichiers dans le même dossier : ce patch, son panneau, vimu-voix.maxpat (audio d'une voix) et presets/ (une pièce = presets + banque de sons). vimu_panel_config.json est propre à la machine.",
									"patching_rect": [
										15.0,
										301.0,
										700.0,
										60.0
									],
									"numinlets": 1,
									"numoutlets": 0,
									"linecount": 3
								}
							},
							{
								"box": {
									"maxclass": "comment",
									"id": "obj-r8",
									"text": "Un son absent (non chargé ou introuvable) rend la voix muette, signalée en rouge : jamais un autre son à sa place. Dossier déplacé : fenêtre BANQUE › RELOCALISER.",
									"patching_rect": [
										15.0,
										367.0,
										700.0,
										40.0
									],
									"numinlets": 1,
									"numoutlets": 0,
									"linecount": 2
								}
							},
							{
								"box": {
									"maxclass": "comment",
									"id": "obj-r9",
									"text": "Documentation : https://signature-composition-gestuelle.github.io/patch/vimu-sampler/",
									"patching_rect": [
										15.0,
										413.0,
										700.0,
										20.0
									],
									"numinlets": 1,
									"numoutlets": 0,
									"linecount": 1
								}
							},
							{
								"box": {
									"maxclass": "comment",
									"id": "obj-r10",
									"text": "Grilles : réglage SOURCE de chaque main (SON FIXE, GRILLE A, GRILLE B). La grille (1 à 6 colonnes × 1 à 6 lignes) est posée devant la personne, dans le repère du tronc : liste /body3d/feat du script 03_body3d_feat (25 valeurs) sur [s vimu_body3d]. La case où commence le geste choisit le son, jusqu'à la fin du geste. Page GRILLES : taille, zone, CALIBRER (3 s, une main à chaque coin opposé), sons des cases.",
									"patching_rect": [
										15.0,
										439.0,
										700.0,
										100.0
									],
									"numinlets": 1,
									"numoutlets": 0,
									"linecount": 5
								}
							},
							{
								"box": {
									"maxclass": "comment",
									"id": "obj-r11",
									"text": "Ne pas ouvrir en même temps que vimu-sampler-mono (même vimu_panel_config.json).",
									"patching_rect": [
										15.0,
										545.0,
										700.0,
										20.0
									],
									"numinlets": 1,
									"numoutlets": 0,
									"linecount": 1
								}
							},
							{
								"box": {
									"maxclass": "comment",
									"id": "obj-r13",
									"text": "HISTORIQUE",
									"patching_rect": [
										15.0,
										581.0,
										700.0,
										20.0
									],
									"numinlets": 1,
									"numoutlets": 0,
									"linecount": 1,
									"fontface": 1
								}
							},
							{
								"box": {
									"maxclass": "comment",
									"id": "obj-r14",
									"text": "24.11.2026 · vimu-sampler 04 (Gilbert) : deux voix réglées par messages (vimu_voice.js), chargement récursif d'un dossier de sons.",
									"patching_rect": [
										15.0,
										607.0,
										700.0,
										40.0
									],
									"numinlets": 1,
									"numoutlets": 0,
									"linecount": 2
								}
							},
							{
								"box": {
									"maxclass": "comment",
									"id": "obj-r15",
									"text": "02-03.12.2026 · mode 1 revu : courbe en octaves, vitesse min / max, inertie, arrêt par le volume, main ouverte qui joue (porte), relance.",
									"patching_rect": [
										15.0,
										653.0,
										700.0,
										40.0
									],
									"numinlets": 1,
									"numoutlets": 0,
									"linecount": 2
								}
							},
							{
								"box": {
									"maxclass": "comment",
									"id": "obj-r16",
									"text": "03.12.2026 · panneau [v8ui] des deux mains à la place des réglages par messages : barres, moniteur vivant, presets numérotés, dernier état rechargé à l'ouverture. Pilotage de groove~ identique à vimu_voice.js (vérifié le 04.12).",
									"patching_rect": [
										15.0,
										699.0,
										700.0,
										60.0
									],
									"numinlets": 1,
									"numoutlets": 0,
									"linecount": 3
								}
							},
							{
								"box": {
									"maxclass": "comment",
									"id": "obj-r17",
									"text": "04.12.2026 · banque de sons par pièce (dossiers glissés, enregistrés avec les presets), lieux de sons de la machine, RELOCALISER, chargement seulement sur demande (CHARGER) ; son absent = voix muette.",
									"patching_rect": [
										15.0,
										765.0,
										700.0,
										60.0
									],
									"numinlets": 1,
									"numoutlets": 0,
									"linecount": 3
								}
							},
							{
								"box": {
									"maxclass": "comment",
									"id": "obj-r18",
									"text": "04.12.2026 · grilles A et B : un son par case d'une grille placée devant la personne (/body3d/feat), page GRILLES, CALIBRER ; grilles dans les presets et l'état.",
									"patching_rect": [
										15.0,
										831.0,
										700.0,
										40.0
									],
									"numinlets": 1,
									"numoutlets": 0,
									"linecount": 2
								}
							},
							{
								"box": {
									"maxclass": "comment",
									"id": "obj-r19",
									"text": "04.12.2026 · sécurité : rappeler un preset ou changer de pièce à la souris sans avoir sauvé demande confirmation (les messages ne sont jamais bloqués).",
									"patching_rect": [
										15.0,
										877.0,
										700.0,
										40.0
									],
									"numinlets": 1,
									"numoutlets": 0,
									"linecount": 2
								}
							},
							{
								"box": {
									"maxclass": "comment",
									"id": "obj-r20",
									"text": "04.12.2026 · menus longs : molette, page par page, recherche au clavier ; plusieurs dossiers glissés ensemble rejoignent une file d'attente ; noms des sons affichés sans leur chemin.",
									"patching_rect": [
										15.0,
										923.0,
										700.0,
										40.0
									],
									"numinlets": 1,
									"numoutlets": 0,
									"linecount": 2
								}
							},
							{
								"box": {
									"maxclass": "comment",
									"id": "obj-r21",
									"text": "06.12.2026 · publication dans le dépôt sous le nom vimu-sampler-multi.maxpat, avec ce readme.",
									"patching_rect": [
										15.0,
										969.0,
										700.0,
										20.0
									],
									"numinlets": 1,
									"numoutlets": 0,
									"linecount": 1
								}
							}
						],
						"lines": []
					},
					"saved_object_attributes": {
						"description": "",
						"digest": "",
						"globalpatchername": "",
						"tags": ""
					}
				}
			}
		],
		"lines": [
			{
				"patchline": {
					"source": [
						"drop",
						0
					],
					"destination": [
						"pdrop",
						0
					]
				}
			},
			{
				"patchline": {
					"source": [
						"odlg",
						0
					],
					"destination": [
						"pch",
						0
					]
				}
			},
			{
				"patchline": {
					"source": [
						"odlg",
						1
					],
					"destination": [
						"ann",
						0
					]
				}
			},
			{
				"patchline": {
					"source": [
						"r_l_palm",
						0
					],
					"destination": [
						"p_l_palm",
						0
					]
				}
			},
			{
				"patchline": {
					"source": [
						"r_l_index",
						0
					],
					"destination": [
						"p_l_index",
						0
					]
				}
			},
			{
				"patchline": {
					"source": [
						"r_r_palm",
						0
					],
					"destination": [
						"p_r_palm",
						0
					]
				}
			},
			{
				"patchline": {
					"source": [
						"r_r_index",
						0
					],
					"destination": [
						"p_r_index",
						0
					]
				}
			},
			{
				"patchline": {
					"source": [
						"key",
						0
					],
					"destination": [
						"typed",
						0
					]
				}
			},
			{
				"patchline": {
					"source": [
						"p_l_palm",
						0
					],
					"destination": [
						"panel",
						0
					]
				}
			},
			{
				"patchline": {
					"source": [
						"p_l_index",
						0
					],
					"destination": [
						"panel",
						0
					]
				}
			},
			{
				"patchline": {
					"source": [
						"p_r_palm",
						0
					],
					"destination": [
						"panel",
						0
					]
				}
			},
			{
				"patchline": {
					"source": [
						"p_r_index",
						0
					],
					"destination": [
						"panel",
						0
					]
				}
			},
			{
				"patchline": {
					"source": [
						"typed",
						0
					],
					"destination": [
						"panel",
						0
					]
				}
			},
			{
				"patchline": {
					"source": [
						"pdrop",
						0
					],
					"destination": [
						"panel",
						0
					]
				}
			},
			{
				"patchline": {
					"source": [
						"pch",
						0
					],
					"destination": [
						"panel",
						0
					]
				}
			},
			{
				"patchline": {
					"source": [
						"ann",
						0
					],
					"destination": [
						"panel",
						0
					]
				}
			},
			{
				"patchline": {
					"source": [
						"ex0",
						0
					],
					"destination": [
						"panel",
						0
					]
				}
			},
			{
				"patchline": {
					"source": [
						"ex1",
						0
					],
					"destination": [
						"panel",
						0
					]
				}
			},
			{
				"patchline": {
					"source": [
						"ex2",
						0
					],
					"destination": [
						"panel",
						0
					]
				}
			},
			{
				"patchline": {
					"source": [
						"ex3",
						0
					],
					"destination": [
						"panel",
						0
					]
				}
			},
			{
				"patchline": {
					"source": [
						"ex4",
						0
					],
					"destination": [
						"panel",
						0
					]
				}
			},
			{
				"patchline": {
					"source": [
						"ex5",
						0
					],
					"destination": [
						"panel",
						0
					]
				}
			},
			{
				"patchline": {
					"source": [
						"ex6",
						0
					],
					"destination": [
						"panel",
						0
					]
				}
			},
			{
				"patchline": {
					"source": [
						"ex7",
						0
					],
					"destination": [
						"panel",
						0
					]
				}
			},
			{
				"patchline": {
					"source": [
						"ex8",
						0
					],
					"destination": [
						"panel",
						0
					]
				}
			},
			{
				"patchline": {
					"source": [
						"ex9",
						0
					],
					"destination": [
						"panel",
						0
					]
				}
			},
			{
				"patchline": {
					"source": [
						"ex10",
						0
					],
					"destination": [
						"panel",
						0
					]
				}
			},
			{
				"patchline": {
					"source": [
						"ex11",
						0
					],
					"destination": [
						"panel",
						0
					]
				}
			},
			{
				"patchline": {
					"source": [
						"panel",
						0
					],
					"destination": [
						"vg",
						0
					]
				}
			},
			{
				"patchline": {
					"source": [
						"panel",
						3
					],
					"destination": [
						"vd",
						0
					]
				}
			},
			{
				"patchline": {
					"source": [
						"panel",
						1
					],
					"destination": [
						"vg",
						1
					]
				}
			},
			{
				"patchline": {
					"source": [
						"panel",
						4
					],
					"destination": [
						"vd",
						1
					]
				}
			},
			{
				"patchline": {
					"source": [
						"panel",
						2
					],
					"destination": [
						"vg",
						2
					]
				}
			},
			{
				"patchline": {
					"source": [
						"panel",
						5
					],
					"destination": [
						"vd",
						2
					]
				}
			},
			{
				"patchline": {
					"source": [
						"lm",
						0
					],
					"destination": [
						"gg",
						0
					]
				}
			},
			{
				"patchline": {
					"source": [
						"lm",
						0
					],
					"destination": [
						"gd",
						0
					]
				}
			},
			{
				"patchline": {
					"source": [
						"vg",
						0
					],
					"destination": [
						"gg",
						0
					]
				}
			},
			{
				"patchline": {
					"source": [
						"vg",
						1
					],
					"destination": [
						"gg",
						1
					]
				}
			},
			{
				"patchline": {
					"source": [
						"vd",
						0
					],
					"destination": [
						"gd",
						0
					]
				}
			},
			{
				"patchline": {
					"source": [
						"vd",
						1
					],
					"destination": [
						"gd",
						1
					]
				}
			},
			{
				"patchline": {
					"source": [
						"gg",
						0
					],
					"destination": [
						"dac",
						0
					]
				}
			},
			{
				"patchline": {
					"source": [
						"gg",
						1
					],
					"destination": [
						"dac",
						1
					]
				}
			},
			{
				"patchline": {
					"source": [
						"gd",
						0
					],
					"destination": [
						"dac",
						0
					]
				}
			},
			{
				"patchline": {
					"source": [
						"gd",
						1
					],
					"destination": [
						"dac",
						1
					]
				}
			},
			{
				"patchline": {
					"source": [
						"panel",
						6
					],
					"destination": [
						"sreg",
						0
					]
				}
			},
			{
				"patchline": {
					"source": [
						"panel",
						7
					],
					"destination": [
						"sev",
						0
					]
				}
			},
			{
				"patchline": {
					"source": [
						"panel",
						7
					],
					"destination": [
						"rdlg",
						0
					]
				}
			},
			{
				"patchline": {
					"source": [
						"rdlg",
						0
					],
					"destination": [
						"odlg",
						0
					]
				}
			},
			{
				"patchline": {
					"source": [
						"r_b3d",
						0
					],
					"destination": [
						"p_b3d",
						0
					]
				}
			},
			{
				"patchline": {
					"source": [
						"p_b3d",
						0
					],
					"destination": [
						"panel",
						0
					]
				}
			},
			{
				"patchline": {
					"source": [
						"ex_pg",
						0
					],
					"destination": [
						"panel",
						0
					]
				}
			}
		],
		"parameters": {
			"obj-8": [
				"live.gain~",
				"live.gain~",
				0
			],
			"obj-9": [
				"live.gain~[1]",
				"live.gain~",
				0
			],
			"parameterbanks": {
				"0": {
					"index": 0,
					"name": "",
					"parameters": [
						"-",
						"-",
						"-",
						"-",
						"-",
						"-",
						"-",
						"-"
					],
					"buttons": [
						"-",
						"-",
						"-",
						"-",
						"-",
						"-",
						"-",
						"-"
					]
				}
			},
			"inherited_shortname": 1
		},
		"autosave": 0,
		"openinpresentation": 1,
		"dependency_cache": []
	}
}