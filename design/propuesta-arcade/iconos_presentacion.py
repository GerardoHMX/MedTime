# Íconos pixel art de cada presentación (contorno, color, sombra y brillo).
# Uso: python3 iconos_presentacion.py  ->  crea iconos.html junto a este archivo.
K, S, H = '#000', 'rgba(0,0,0,.3)', 'rgba(255,255,255,.65)'
W, METAL, DARK, GLASS = '#F4F4F8', '#9AA0B8', '#3A3F55', '#DDE5FF'
# Cada forma: (clave, nombre, color propio, capas[(d, relleno)]). 'M' = color principal.
FORMS = [
 ('tab','Tableta','#3BA7FF',[
  ('M5 1h6v1h2v2h1v1h1v6h-1v1h-1v2h-2v1H5v-1H3v-2H2v-1H1V5h1V4h1V2h2z',K),
  ('M5 2h6v1h1v1h1v1h1v6h-1v1h-1v1h-1v1H5v-1H4v-1H3v-1H2V5h1V4h1V3h1z','M'),
  ('M2 9h12v2h-1v1h-1v1h-1v1H5v-1H4v-1H3v-1H2z',S),
  ('M3 7h10v1H3z','rgba(0,0,0,.45)'),
  ('M5 3h3v1H6v1H5v1H4V4h1z',H)]),
 ('cap','Cápsula','#FF3B4E',[
  ('M4 3h8v1h1v1h1v1h1v4h-1v1h-1v1h-1v1H4v-1H3v-1H2v-1H1V6h1V5h1V4h1z',K),
  ('M4 4h4v8H4v-1H3v-1H2V6h1V5h1z','M'),
  ('M8 4h4v1h1v1h1v4h-1v1h-1v1H8z',W),
  ('M2 9h12v1h-1v1h-1v1H4v-1H3v-1H2z',S),
  ('M8 4h1v8H8z','rgba(0,0,0,.35)'),
  ('M4 5h3v1H4z',H)]),
 ('jar','Jarabe','#FF9F1C',[
  ('M5 0h6v4h1v1h1v1h1v10H2V6h1V5h1V4h1z',K),
  ('M6 1h4v2H6z',DARK),
  ('M6 3h4v1H6z',METAL),
  ('M5 4h6v1h1v1h1v9H3V6h1V5h1z','M'),
  ('M4 8h8v4H4z',W),
  ('M5 9h6v1H5zM5 11h4v1H5z','rgba(0,0,0,.4)'),
  ('M11 5h1v1h1v9h-2z',S),
  ('M4 6h1v2H4z',H)]),
 ('got','Gotas','#2BD96B',[
  ('M6 0h3v1h1v3h1v2h1v1h1v9H2V7h1V6h1V4h1V1h1z',K),
  ('M6 1h3v3H6z',DARK),
  ('M5 4h5v2H5z',METAL),
  ('M4 6h7v1h1v8H3V7h1z',GLASS),
  ('M3 10h9v5H3z','M'),
  ('M10 7h1v1h1v7h-2z',S),
  ('M4 7h1v3H4z',H)]),
 ('iny','Inyección','#FF5FA2',[
  ('M0 4h2v3h1V5h9v1h1v1h3v2h-3v1h-1v1H3V9H2v3H0z',K),
  ('M1 5h1v6H1z',METAL),
  ('M4 6h7v4H4z',GLASS),
  ('M7 6h4v4H7z','M'),
  ('M12 7h1v2h-1z',METAL),
  ('M5 6h1v1H5zM5 8h1v1H5z','rgba(0,0,0,.45)'),
  ('M4 9h7v1H4z',S),
  ('M7 6h3v1H7z',H)]),
 ('inh','Inhalador','#A66BFF',[
  ('M4 0h6v6h1v4h4v6H3V6h1z',K),
  ('M5 1h4v5H5z',METAL),
  ('M4 7h6v4h4v4H4z','M'),
  ('M11 11h3v3h-3z',W),
  ('M4 13h10v2H4z',S),
  ('M5 8h1v4H5zM6 2h1v3H6z',H)]),
 ('cre','Crema','#FFD23F',[
  ('M0 3h11v1h1v1h1V4h3v8h-3v-1h-1v1h-1v1H0z',K),
  ('M1 4h9v1h1v1h1v4h-1v1h-1v1H1z','M'),
  ('M3 6h5v4H3z',W),
  ('M4 7h3v1H4z','rgba(0,0,0,.4)'),
  ('M1 10h10v1h-1v1H1z',S),
  ('M14 5h1v6h-1z',DARK),
  ('M1 4h1v8H1z','rgba(0,0,0,.35)'),
  ('M2 5h6v1H2z',H)]),
]

def svg(layers, main, size):
    paths = ''.join(f'<path d="{d}" fill="{main if f == "M" else f}"></path>' for d, f in layers)
    return f'<svg width="{size}" height="{size}" viewBox="0 0 16 16" aria-hidden="true" shape-rendering="crispEdges">{paths}</svg>'

if __name__ == '__main__':
    import os
    cells = ''.join(
        f'<figure style="margin:0;display:flex;flex-direction:column;align-items:center;gap:8px;padding:12px;'
        f'background:#1E1A5C;border:3px solid #000;color:#fff;font:900 18px sans-serif">'
        f'{svg(layers, col, 120)}<figcaption>{name}</figcaption></figure>'
        for k, name, col, layers in FORMS
    )
    out = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'iconos.html')
    with open(out, 'w', encoding='utf-8') as f:
        f.write('<!doctype html><meta charset="utf-8"><title>Íconos de presentación</title>'
                '<body style="margin:0;padding:16px;background:#12103A;display:grid;'
                f'grid-template-columns:repeat(4,160px);gap:12px">{cells}</body>')
    print(out)
