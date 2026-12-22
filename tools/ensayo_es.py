import json
ACT=[["el miércoles en Sarriguren","2026-12-23",18,20,42.8114,-1.5963],["el jueves en Pamplona y la Comarca","2026-12-24",17,20,42.8134,-1.6461],["el jueves en Lesaka","2026-12-24",11,13,43.2476,-1.7036]]
import planes_finde as M, datetime
print("RES", M.tiempo_actos(ACT)); print("RES2", M.tiempo([datetime.date(2026,12,26),datetime.date(2026,12,27)]))
