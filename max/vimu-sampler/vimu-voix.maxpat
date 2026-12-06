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
			100.0,
			100.0,
			560.0,
			420.0
		],
		"boxes": [
			{
				"box": {
					"id": "obj-2",
					"maxclass": "message",
					"numinlets": 2,
					"numoutlets": 1,
					"outlettype": [
						""
					],
					"patching_rect": [
						81.0,
						150.0,
						29.5,
						22.0
					],
					"text": "0"
				}
			},
			{
				"box": {
					"id": "c0",
					"maxclass": "comment",
					"numinlets": 1,
					"numoutlets": 0,
					"patching_rect": [
						20.0,
						5.0,
						391.0,
						20.0
					],
					"text": "vimu-voix <pan 0-1> : audio d'une voix (groove~, volume, panoramique). Entr\u00e9es : vitesse, gain, messages groove~ \u2014 sorties 0 1 2 (ou 3 4 5) de vimu_panel.js. Version du 03.12.2026 18:10."
				}
			},
			{
				"box": {
					"id": "lr",
					"maxclass": "newobj",
					"numinlets": 2,
					"numoutlets": 2,
					"outlettype": [
						"signal",
						"bang"
					],
					"patching_rect": [
						20.0,
						150.0,
						34.0,
						22.0
					],
					"text": "line~"
				}
			},
			{
				"box": {
					"id": "lg",
					"maxclass": "newobj",
					"numinlets": 2,
					"numoutlets": 2,
					"outlettype": [
						"signal",
						"bang"
					],
					"patching_rect": [
						180.0,
						150.0,
						34.0,
						22.0
					],
					"text": "line~"
				}
			},
			{
				"box": {
					"id": "gr",
					"maxclass": "newobj",
					"numinlets": 3,
					"numoutlets": 2,
					"outlettype": [
						"signal",
						"signal"
					],
					"patching_rect": [
						20.0,
						200.0,
						101.0,
						22.0
					],
					"text": "groove~ sons.1 1"
				}
			},
			{
				"box": {
					"id": "vca",
					"maxclass": "newobj",
					"numinlets": 2,
					"numoutlets": 1,
					"outlettype": [
						"signal"
					],
					"patching_rect": [
						20.0,
						250.0,
						29.5,
						22.0
					],
					"text": "*~"
				}
			},
			{
				"box": {
					"id": "pl",
					"maxclass": "newobj",
					"numinlets": 2,
					"numoutlets": 1,
					"outlettype": [
						"signal"
					],
					"patching_rect": [
						18.0,
						317.0,
						54.0,
						22.0
					],
					"text": "*~ 0.707"
				}
			},
			{
				"box": {
					"id": "pr",
					"maxclass": "newobj",
					"numinlets": 2,
					"numoutlets": 1,
					"outlettype": [
						"signal"
					],
					"patching_rect": [
						118.0,
						317.0,
						54.0,
						22.0
					],
					"text": "*~ 0.707"
				}
			},
			{
				"box": {
					"comment": "gauche",
					"id": "oL",
					"index": 1,
					"maxclass": "outlet",
					"numinlets": 1,
					"numoutlets": 0,
					"patching_rect": [
						18.0,
						367.0,
						30.0,
						30.0
					]
				}
			},
			{
				"box": {
					"comment": "droite",
					"id": "oR",
					"index": 2,
					"maxclass": "outlet",
					"numinlets": 1,
					"numoutlets": 0,
					"patching_rect": [
						118.0,
						367.0,
						30.0,
						30.0
					]
				}
			},
			{
				"box": {
					"id": "lb",
					"maxclass": "newobj",
					"numinlets": 1,
					"numoutlets": 1,
					"outlettype": [
						"bang"
					],
					"patching_rect": [
						281.0,
						177.0,
						58.0,
						22.0
					],
					"text": "loadbang"
				}
			},
			{
				"box": {
					"id": "pan",
					"maxclass": "newobj",
					"numinlets": 2,
					"numoutlets": 1,
					"outlettype": [
						"float"
					],
					"patching_rect": [
						281.0,
						207.0,
						32.0,
						22.0
					],
					"text": "f #1"
				}
			},
			{
				"box": {
					"id": "tp",
					"maxclass": "newobj",
					"numinlets": 1,
					"numoutlets": 2,
					"outlettype": [
						"float",
						"float"
					],
					"patching_rect": [
						281.0,
						237.0,
						29.5,
						22.0
					],
					"text": "t f f"
				}
			},
			{
				"box": {
					"id": "cos",
					"maxclass": "newobj",
					"numinlets": 1,
					"numoutlets": 1,
					"outlettype": [
						""
					],
					"patching_rect": [
						200.0,
						290.0,
						120.0,
						22.0
					],
					"text": "expr cos($f1*1.5708)"
				}
			},
			{
				"box": {
					"id": "sin",
					"maxclass": "newobj",
					"numinlets": 1,
					"numoutlets": 1,
					"outlettype": [
						""
					],
					"patching_rect": [
						340.0,
						290.0,
						117.0,
						22.0
					],
					"text": "expr sin($f1*1.5708)"
				}
			},
			{
				"box": {
					"id": "in0",
					"maxclass": "inlet",
					"numinlets": 0,
					"numoutlets": 1,
					"outlettype": [
						""
					],
					"patching_rect": [
						20.0,
						30.0,
						30,
						30
					],
					"comment": "vitesse <v> <ms> \u2192 line~ \u2192 groove~",
					"index": 1
				}
			},
			{
				"box": {
					"id": "in1",
					"maxclass": "inlet",
					"numinlets": 0,
					"numoutlets": 1,
					"outlettype": [
						""
					],
					"patching_rect": [
						90.0,
						30.0,
						30,
						30
					],
					"comment": "gain <g> <ms> \u2192 line~",
					"index": 2
				}
			},
			{
				"box": {
					"id": "in2",
					"maxclass": "inlet",
					"numinlets": 0,
					"numoutlets": 1,
					"outlettype": [
						""
					],
					"patching_rect": [
						160.0,
						30.0,
						30,
						30
					],
					"comment": "messages pour groove~ (position, set, loop)",
					"index": 3
				}
			}
		],
		"lines": [
			{
				"patchline": {
					"destination": [
						"pl",
						1
					],
					"source": [
						"cos",
						0
					]
				}
			},
			{
				"patchline": {
					"destination": [
						"vca",
						0
					],
					"source": [
						"gr",
						0
					]
				}
			},
			{
				"patchline": {
					"destination": [
						"pan",
						0
					],
					"source": [
						"lb",
						0
					]
				}
			},
			{
				"patchline": {
					"destination": [
						"vca",
						1
					],
					"source": [
						"lg",
						0
					]
				}
			},
			{
				"patchline": {
					"destination": [
						"gr",
						0
					],
					"source": [
						"lr",
						0
					]
				}
			},
			{
				"patchline": {
					"destination": [
						"gr",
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
						"tp",
						0
					],
					"source": [
						"pan",
						0
					]
				}
			},
			{
				"patchline": {
					"destination": [
						"oL",
						0
					],
					"source": [
						"pl",
						0
					]
				}
			},
			{
				"patchline": {
					"destination": [
						"oR",
						0
					],
					"source": [
						"pr",
						0
					]
				}
			},
			{
				"patchline": {
					"destination": [
						"pr",
						1
					],
					"source": [
						"sin",
						0
					]
				}
			},
			{
				"patchline": {
					"destination": [
						"cos",
						0
					],
					"source": [
						"tp",
						0
					]
				}
			},
			{
				"patchline": {
					"destination": [
						"sin",
						0
					],
					"source": [
						"tp",
						1
					]
				}
			},
			{
				"patchline": {
					"destination": [
						"pl",
						0
					],
					"order": 1,
					"source": [
						"vca",
						0
					]
				}
			},
			{
				"patchline": {
					"destination": [
						"pr",
						0
					],
					"order": 0,
					"source": [
						"vca",
						0
					]
				}
			},
			{
				"patchline": {
					"source": [
						"in0",
						0
					],
					"destination": [
						"lr",
						0
					]
				}
			},
			{
				"patchline": {
					"source": [
						"in1",
						0
					],
					"destination": [
						"lg",
						0
					]
				}
			},
			{
				"patchline": {
					"source": [
						"in2",
						0
					],
					"destination": [
						"gr",
						0
					]
				}
			}
		]
	}
}