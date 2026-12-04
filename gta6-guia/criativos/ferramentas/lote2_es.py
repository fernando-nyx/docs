# Lote 2 (ES): traduções dos vencedores do Brasil + variações de dor e resultado.
import sys, re
ED = '/tmp/claude-0/-home-user-docs/1b8e7bd0-ddc7-5df4-909a-a1352f42bf5a/scratchpad/ed'
sys.path.insert(0, ED)
only = sys.argv[1:]
sys.argv = ['x', 'nada']           # edit_es: prepara caminhos e bases em espanhol, sem renderizar nada
import edit_es as X
E = X.E
vsrc = open(ED + '/variants.py').read()
vsrc = re.sub(r"(?m)^sys\.argv = .*$", '', vsrc[:vsrc.index('\nV = {')]).replace('import edit as E', '')
ns = {'E': E, '__name__': 'lote2es'}
exec(vsrc, ns)
ns['HK'] = X.HKES
ns['BASE'] = {1: (X.T1, X.C1, X.CTA[1]), 2: (X.T2, X.C2, X.CTA[2]), 3: (X.T3, X.C3, X.CTA[3])}
V = {
  '4a': ('e4a', 3, 5, [(0, 'v13', 8.0), (2.2, 'app-capitulo', 1.4)], [(0, 'TERMINÉ EL *CAPÍTULO 1*'), (4, 'DE GTA VI *SIN PERDERME NADA*'), (10, 'MIRA CÓMO')]),
  '4b': ('e4b', 2, 0, [(0, 'v9', 5.8), (1.8, 'v11', 8.0), (3.0, 'app-checklist', 1.6)], [(0, '*200 HORAS* PARA PLATINAR'), (4, '*GTA VI*'), (6, 'O JUEGAS CON UN MAPA'), (11, 'O *TE PIERDES EN EL CAMINO*')]),
  '4c': ('e4c', 3, 5, [(0, 'v1', 4.0), (1.9, 'app-pct-c', 0.7)], [(0, 'MIENTRAS TUS AMIGOS'), (3, 'BUSCAN MISIONES EN *YOUTUBE*'), (7, 'TÚ YA VAS AL *100%*')]),
  '4d': ('e4d', 1, 8, [(0, 'yt-busca', 2.4), (1.4, 'yt-scrub', 0.7)], [(0, '¿OTRA VEZ BUSCANDO EN *YOUTUBE*'), (5, 'CÓMO PASAR UNA MISIÓN DE *GTA VI*?')]),
  '4e': ('e4e', 3, 8, [(0, 'v4', 5.0), (1.6, 'app-home', 1.0)], [(0, 'JUEGO *GTA VI*'), (3, 'CON EL TELÉFONO AL LADO'), (8, 'Y *NO ME PIERDO NADA*')]),
}
for name, args in V.items():
    if not only or name in only:
        ns['build'](name, *args)
