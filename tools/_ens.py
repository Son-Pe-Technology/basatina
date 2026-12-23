import sys,json,datetime;sys.path.insert(0,'tools')
import ia_cronicas as I
J=I.baja(I.URL);d=next(x for x in J['items'] if x['tipo']=='agua')
for n,h in (('Diane',datetime.date(2026,12,23)),):
    x=I.prepara(d,h);print(json.dumps({k:x.get(k) for k in('medidas_estaciones','nieve','fuentes')},ensure_ascii=False));print('CIFRAS',I.cifras(x));print([ (e['sitio'],e['tendencia']) for r in x['rios'] for e in r['estaciones']])
    R,m=I.escribe(x);print('TIT',R['titulo'],len(R['titulo']));print(R['texto']);print('MALOS',m);print('SITIO',I.fuera_de_sitio(R['texto'],x));print(I.resumen_datos(x)[:12])
I.meteo_navarra.URL='https://meteo.navarra.es/no?';y=I.prepara(d);print('SIN METEO','lluvia_por_comarcas_radar' in y,y['fuentes'],I.cifras(y))
