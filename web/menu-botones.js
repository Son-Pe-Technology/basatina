/* =====================================================================
   🔘 MENÚ: apartados de dentro de cada grupo como BOTONES (27 nov. 2026, elegido por Pedro y Sonia)
   Antes: lista con icono en cuadrado de color + nombre + línea corta.
   Ahora: cada apartado es un botón blanco redondeado con el nombre en grande, la línea corta
   debajo y una flecha › a la derecha. Sin iconos.
   Vale para los 7 grupos del menú (.dsub.mfLs): Noticias, Tiempo y ríos, Naturaleza y salidas,
   Moverse, Vivir en Navarra, Ocio y Cuadrilla BasatiNA.
   También arregla el hueco de «Cuadrilla Basati NA» en el botón de cristal del grupo.
   ===================================================================== */
(function () {
  const st = document.createElement('style');
  st.textContent = `
body.bna #drawer .dsub.mfLs{background:none!important;box-shadow:none!important;border:0!important;padding:6px 2px 4px!important;flex-direction:column;gap:8px}
/* solo se ven al tocar la tarjeta grande del grupo (.dgroup.open), como antes */
body.bna #drawer .dgroup.open+.dsub.mfLs{display:flex!important}
body.bna #drawer .dsub.mfLs>button .bt{display:none!important}
body.bna #drawer .dsub.mfLs>button{background:#fff!important;border:1.5px solid #d5dfd2!important;border-radius:16px!important;padding:10px 14px 10px 16px!important;margin:0!important;
  box-shadow:0 1px 3px rgba(29,45,35,.06)!important;display:flex!important;align-items:center!important;justify-content:space-between!important;gap:8px!important;min-height:0!important;width:100%!important;text-align:left!important}
body.bna #drawer .dsub.mfLs>button>span{color:#2b4a24!important;font-weight:800!important;font-size:16px!important;line-height:1.25!important;flex:1;min-width:0}
body.bna #drawer .dsub.mfLs>button .m6S{display:block!important;color:#5b6660!important;font-weight:500!important;font-size:13.5px!important;margin-top:2px}
body.bna #drawer .dsub.mfLs>button::after{content:'›';font-size:24px;line-height:1;color:#3d7031;flex:none}
body.bna #drawer .dsub.mfLs>button:active{background:#eef5ea!important;border-color:#3d7031!important}
/* «Cuadrilla BasatiNA»: sin hueco entre Basati y NA (el hueco iba entre los trozos del nombre) */
body.bna #bnaDGrid>.dgroup.m6G.m6Ft>span{gap:0!important}
body.bna #bnaDGrid>.dgroup.m6G.m6Ft>span::after{margin-left:8px}
/* 📍 Localidades (27 nov. 2026, Pedro): cada pueblo es un botón blanco, uno por fila (los nombres y la línea de debajo son largos) */
#pbList.card{background:none!important;box-shadow:none!important;border:0!important;padding:0!important}
#pbList>.st{background:#fff!important;border:1.5px solid #d5dfd2!important;border-radius:16px!important;padding:10px 14px 10px 16px!important;margin:0 0 8px!important;
  box-shadow:0 1px 3px rgba(29,45,35,.06)!important;display:flex!important;align-items:center!important;justify-content:space-between!important;gap:8px}
#pbList>.st b{color:#2b4a24;font-weight:800;font-size:16px}
#pbList>.st .s{color:#5b6660;font-size:13.5px;margin-top:1px}
#pbList>.st>.note{font-size:24px!important;line-height:1;color:#3d7031!important;flex:none}
#pbList>.st:active{background:#eef5ea!important;border-color:#3d7031!important}
#pbList>div[id^="pbL_"]{font-size:18px;font-weight:900!important;color:#3d7031!important;margin:14px 4px 6px!important}
#pbList>.note:first-child{margin:2px 4px 8px}`;
  document.head.appendChild(st);
})();
