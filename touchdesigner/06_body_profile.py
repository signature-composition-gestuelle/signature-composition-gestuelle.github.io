# body_profile (script de profil, sans nom dans la conversation)
# Type : Script CHOP — coller dans son DAT de callbacks.
# Entrée : le DAT pose_results (worldLandmarks, épaules et hanches).
# Sortie CHOP : 1 échantillon :
#   yaw     = rotation du corps autour de la verticale (degrés, 0 = de face, ±90 = profil)
#   profile = |sin(yaw)| : 0 de face ou de dos, 1 de profil
#   facing  = cos(yaw)   : 1 face à la caméra, -1 de dos (peu fiable de dos)
# À lisser fortement (Filter CHOP), et à combiner avec une hystérésis pour un état « de profil ».
# Version du 26.10.2026.

import json, math

SOURCE = 'MediaPipe/pose_results'

def onCook(scriptOp):
    scriptOp.clear()
    scriptOp.numSamples = 1
    try:
        w = json.loads(op(SOURCE).text)['poseResults']['worldLandmarks'][0]
    except Exception:
        return
    # vecteur droite -> gauche, épaules + hanches, vu de dessus (x, z)
    dx = (w[11]['x'] - w[12]['x']) + (w[23]['x'] - w[24]['x'])
    dz = (w[11]['z'] - w[12]['z']) + (w[23]['z'] - w[24]['z'])
    yaw = math.degrees(math.atan2(dz, dx))

    scriptOp.appendChan('yaw')[0]     = yaw
    scriptOp.appendChan('profile')[0] = abs(math.sin(math.radians(yaw)))
    scriptOp.appendChan('facing')[0]  = math.cos(math.radians(yaw))
    return
