# Où est le visage du présentateur : cadrage plein écran et bulle justes quel que soit l'avatar. Sortie : « cx cy hauteur » (0 à 1), vide si rien n'est trouvé.
import sys, cv2, statistics as st
v = cv2.VideoCapture(sys.argv[1]); n = int(v.get(7)); c = cv2.CascadeClassifier(cv2.data.haarcascades + "haarcascade_frontalface_default.xml"); L = []
for i in range(1, 12):
    v.set(1, n * i // 12); ok, f = v.read()
    if not ok: continue
    h, w = f.shape[:2]; k = 480 / w; g = cv2.cvtColor(cv2.resize(f, None, fx=k, fy=k), cv2.COLOR_BGR2GRAY)
    r = c.detectMultiScale(g, 1.1, 6, minSize=(60, 60))
    if len(r): x, y, a, b = max(r, key=lambda t: t[2]); L.append(((x + a / 2) / 480, (y + b / 2) / (h * k), b / (h * k)))
if len(L) >= 3: print(*[round(st.median(z), 4) for z in zip(*L)])
