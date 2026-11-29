# Criativos em espanhol: mesmas cenas, narração/legendas/telas em espanhol. Reaproveita edit.py e variants.py.
import sys, os, json, re, inspect, subprocess
ED = '/tmp/claude-0/-home-user-docs/1b8e7bd0-ddc7-5df4-909a-a1352f42bf5a/scratchpad/ed'
sys.path.insert(0, ED)
_argv = sys.argv[1:]
sys.argv = ['x', 'nenhum']
import edit as E

AUES = '/home/user/docs/gta6-guia/criativos/audio/es'
HKES = '/tmp/claude-0/-home-user-docs/1b8e7bd0-ddc7-5df4-909a-a1352f42bf5a/scratchpad/audio/hooks-es'
os.makedirs(HKES, exist_ok=True)
E.AU = AUES
E.REC = ED + '/rec-es'
E.OUT = '/home/user/docs/gta6-guia/criativos/out/es'
os.makedirs(E.OUT, exist_ok=True)

# Áudio dos miolos com o nome que o edit.py espera (criativo-N.mp3 / .palavras.json).
for n in (1, 2, 3):
    for ext in ('.mp3', '.palavras.json'):
        src, dst = f'{AUES}/miolo-{n}{ext}', f'{AUES}/criativo-{n}{ext}'
        if not os.path.exists(dst) or os.path.getmtime(dst) < os.path.getmtime(src):
            open(dst, 'wb').write(open(src, 'rb').read())
# Ganchos em wav + tempos de palavra no lugar que o variants.py lê.
for i in range(1, 9):
    subprocess.run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', '-i', f'{AUES}/gancho-{i}.mp3', '-ar', '44100', '-ac', '1', f'{HKES}/gancho-{i}.wav'], check=True)
    open(f'{HKES}/gancho-{i}.palavras.json', 'w').write(open(f'{AUES}/gancho-{i}.palavras.json').read())

# Fim do vídeo em espanhol.
src = inspect.getsource(E.write_ass).replace('VICE\\\\NDETONADO', 'VICE\\\\NAL 100%').replace('TOCA EM "SAIBA MAIS" ↓', 'TOCA "MÁS INFORMACIÓN" ↓')
exec(src, E.__dict__)

def words(n):
    return json.load(open(f'{AUES}/criativo-{n}.palavras.json'))

def tl(n, anchors):
    """anchors: [(índice da palavra, fonte, offset)] → [(segundos, fonte, offset)]."""
    w = words(n)
    return [(0.0 if i == 0 else max(0.0, w[i]['s'] - 0.04), s, o) for i, s, o in anchors]

T1 = tl(1, [(0, 'v6', 0.3), (5, 'yt-busca', 2.4), (8, 'v4', 10.0), (14, 'yt-busca', 3.7), (17, 'yt-scrub', 0.7),
            (19, 'yt-player', 1.0), (29, 'yt-scrub', 1.6), (34, 'yt-ingles', 0.9), (36, 'v1', 3.0),
            (49, 'app-home', 1.0), (59, 'app-lista', 1.2), (62, 'app-missao', 3.0), (67, 'app-missao', 5.2),
            (69, 'v14', 0.5), (73, 'v8', 17.4), (79, 'v9', 11.5), (82, 'app-pct-c', 0.9)])
C1 = E.caps_from(1, [(0, 'NO ESTÁS JUGANDO *GTA VI*'), (5, 'ESTÁS VIENDO *YOUTUBE*'), (8, 'TE TRABASTE EN UNA MISIÓN'),
    (13, '*PAUSA.*'), (14, 'ABRES EL VIDEO...'), (17, '*38 MINUTOS*'), (19, 'SALTAS LA INTRO'), (22, 'SALTAS EL *"DALE LIKE"*'),
    (26, 'SALTAS EL *PATROCINADOR*'), (29, 'NO ES ESE'), (32, 'ABRES OTRO'), (34, 'EN *INGLÉS*'), (36, 'MEDIA HORA DESPUÉS...'),
    (39, 'EL CONTROL ESTÁ EN EL SOFÁ'), (45, 'Y *NO ENCONTRASTE NADA*'), (49, 'AHORA IMAGINA ABRIR TU TELÉFONO'), (54, 'Y QUE ESTÉ *TODO AHÍ*'),
    (59, 'LAS *135 MISIONES*'), (62, '*PASO A PASO* CON IMAGEN'), (67, 'EN *ESPAÑOL*'), (69, 'ES *VICE AL 100%*'),
    (73, 'LA GUÍA COMPLETA DE *GTA VI*'), (79, 'EN TU TELÉFONO'), (82, 'TOCA EL BOTÓN'), (85, 'Y DEJA DE PERDER TIEMPO'),
    (90, 'BUSCANDO VIDEOS EN *YOUTUBE*')])

T2 = tl(2, [(0, 'v8', 3.6), (5, 'app-perdivel', 2.1), (13, 'v8', 10.4), (25, 'v1', 8.0), (30, 'v7', 6.3),
            (40, 'app-home', 1.0), (45, 'app-capitulo', 1.4), (55, 'app-checklist', 1.6), (63, 'app-filtro', 1.5),
            (71, 'v7f', 2.2), (78, 'v8', 19.0), (81, 'app-pct-c', 0.9)])
C2 = E.caps_from(2, [(0, 'HAY MISIONES EN *GTA VI*'), (5, 'QUE *DESAPARECEN PARA SIEMPRE*'), (9, 'SI AVANZAS DE CAPÍTULO'),
    (13, 'Y AL FINAL DEL *CAPÍTULO 1*'), (19, 'EL JUEGO *TE DEJA SIN DINERO*'), (25, 'QUIEN LO DESCUBRE DESPUÉS...'), (29, '*PIERDE.*'),
    (30, 'QUIEN QUIERE COMPLETAR EL *100%*'), (36, 'TIENE QUE *SABERLO ANTES*'), (40, 'CON *VICE AL 100%*'), (45, 'LO SABES: QUÉ HACER'),
    (49, 'EN CADA CAPÍTULO ANTES DE AVANZAR'), (55, 'EL *CHECKLIST DEL 100%*'), (60, '*PUNTO POR PUNTO*'), (63, 'Y VES AL INSTANTE'),
    (67, 'LO QUE *TE FALTA*'), (71, 'LA GUÍA COMPLETA DE *GTA VI*'), (78, 'EN TU TELÉFONO'), (81, 'TOCA EL BOTÓN'),
    (84, 'Y DEJA DE PERDER TIEMPO'), (89, 'BUSCANDO VIDEOS EN *YOUTUBE*')])

T3 = tl(3, [(0, 'v4', 5.0), (5, 'v1', 1.0), (12, 'app-lista', 0.9), (16, 'app-missao', 2.2), (26, 'app-checklist', 2.0),
            (33, 'app-busca', 0.9), (47, 'yt-scrub', 0.6), (51, 'yt-ingles', 0.8), (55, 'v1', 4.0),
            (60, 'app-pct-a', 0.7), (62, 'app-pct-b', 0.7), (63, 'app-pct-c', 0.7), (67, 'v14', 3.0), (71, 'v9', 1.5),
            (77, 'v13', 4.0), (80, 'app-pct-c', 0.9)])
C3 = E.caps_from(3, [(0, 'ASÍ JUEGO *GTA VI* AHORA'), (5, 'TELÉFONO AL LADO'), (8, 'CONTROL EN LA MANO'), (12, '¿LLEGUÉ A UNA MISIÓN?'),
    (16, '*ABRO*, VEO EL *PASO A PASO*'), (22, 'CON IMAGEN Y *SIGO*'), (26, '¿ENCONTRÉ UN COLECCIONABLE?'), (29, '*TOCO Y LO MARCO*'),
    (33, '¿NO SÉ DÓNDE ESTÁ ALGO?'), (38, 'LO ESCRIBO EN LA *BÚSQUEDA*'), (43, 'Y APARECE *AL INSTANTE*'), (47, '*CERO* VIDEOS DE YOUTUBE'),
    (51, '*CERO* PESTAÑAS EN INGLÉS'), (55, '*CERO* PAUSAS DE MEDIA HORA'), (60, 'Y MI *PORCENTAJE*'), (63, '*NO PARA DE SUBIR*'),
    (67, 'ES *VICE AL 100%*'), (71, 'LA GUÍA COMPLETA DE *GTA VI*'), (77, 'EN TU TELÉFONO'), (80, 'TOCA EL BOTÓN'),
    (83, 'Y DEJA DE PERDER TIEMPO'), (88, 'BUSCANDO VIDEOS EN *YOUTUBE*')])

CTA = {1: words(1)[82]['s'] - 0.04, 2: words(2)[81]['s'] - 0.04, 3: words(3)[80]['s'] - 0.04}
# o edit.py original guarda T1..C3 do português; aponta para os do espanhol
E.T1, E.C1, E.T2, E.C2, E.T3, E.C3 = T1, C1, T2, C2, T3, C3

which = _argv or ['1', '2', '3', 'v']
for n, (T, C) in {1: (T1, C1), 2: (T2, C2), 3: (T3, C3)}.items():
    if str(n) in which:
        E.build(n, T, C, CTA[n])

if 'v' in which:
    # Variações de gancho: o código do variants.py, sem o bloco final que roda as do português.
    vsrc = open(ED + '/variants.py').read()
    vsrc = vsrc[:vsrc.index('\nV = {')]
    vsrc = re.sub(r"(?m)^sys\.argv = .*$", '', vsrc).replace('import edit as E', '')
    ns = {'E': E}
    exec(vsrc, ns)
    ns['HK'] = HKES
    ns['BASE'] = {1: (T1, C1, CTA[1]), 2: (T2, C2, CTA[2]), 3: (T3, C3, CTA[3])}
    V = {
      '1b': (1, 1, 8, [(0, 'yt-busca', 2.4), (1.4, 'yt-scrub', 0.7)],
             [(0, '¿CUÁNTO TIEMPO PERDISTE HOY'), (4, 'BUSCANDO UNA MISIÓN EN *YOUTUBE*?')]),
      '1c': (2, 1, 8, [(0, 'v4', 10.0), (1.5, 'v1', 3.0)],
             [(0, 'PAUSASTE *GTA VI*'), (2, 'PARA VER UN VIDEO'), (6, 'Y YA VAN *20 MINUTOS*')]),
      '2b': (3, 2, 25, [(0, 'v8', 10.4), (2.6, 'app-perdivel', 2.1)],
             [(0, '*GTA VI* TE DEJA SIN DINERO'), (6, 'AL FINAL DEL *CAPÍTULO 1*'), (11, 'Y HAY MISIONES QUE *DESAPARECEN*'), (16, 'PARA SIEMPRE SI AVANZAS DE CAPÍTULO')]),
      '2c': (4, 2, 0, [(0, 'v7f', 2.2), (2.0, 'v1', 8.0), (3.4, 'v9', 5.8)],
             [(0, '¿QUIERES EL *PLATINO* DE GTA VI'), (7, 'SIN PASAR *200 HORAS* A CIEGAS?'), (13, 'ENTONCES *PON ATENCIÓN*')]),
      '2d': (5, 2, 0, [(0, 'v11', 2.0), (1.6, 'v1', 8.0)],
             [(0, 'VAS A *PERDER MISIONES* EN GTA VI'), (7, 'Y *NI TE VAS A ENTERAR*')]),
      '2e': (6, 2, 0, [(0, 'v10', 1.0), (1.5, 'app-capitulo', 1.4)],
             [(0, 'NO AVANCES EL *CAPÍTULO 1*'), (5, 'DE *GTA VI*'), (8, 'ANTES DE *VER ESTO*')]),
      '3b': (7, 3, 5, [(0, 'v4', 5.0), (1.1, 'app-home', 1.0)],
             [(0, 'ESTA APP HIZO QUE'), (4, '*DEJARA DE PAUSAR* GTA VI')]),
      '3c': (8, 3, 5, [(0, 'app-pct-a', 0.7), (1.0, 'app-pct-b', 0.7), (2.0, 'app-pct-c', 0.7)],
             [(0, 'MIRA MI *PORCENTAJE*'), (4, 'DE GTA VI SUBIENDO'), (7, 'SIN ABRIR *YOUTUBE*')]),
    }
    for name, args in V.items():
        ns['build'](name, *args)
