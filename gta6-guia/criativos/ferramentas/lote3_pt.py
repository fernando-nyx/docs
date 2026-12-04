# Lote 3 (BR): conquista e resultado sobre os corpos vencedores; 6e é a demonstração (corpo só com telas do app).
import sys
ED = '/tmp/claude-0/-home-user-docs/1b8e7bd0-ddc7-5df4-909a-a1352f42bf5a/scratchpad/ed'
sys.path.insert(0, ED)
only = sys.argv[1:]
sys.argv = ['x', 'nenhum']
import edit as E
vsrc = open(ED + '/variants.py').read()
ns = {'__name__': 'lote3'}
exec(vsrc[:vsrc.index('\nV = {')], ns)
T3DEMO = [(0.0, 'v4', 5.0), (2.4, 'app-home', 1.0), (4.2, 'app-lista', 0.9), (5.1, 'app-missao', 2.2), (7.7, 'app-checklist', 2.0),
          (9.6, 'app-busca', 0.9), (12.8, 'app-capitulo', 0.6), (15.15, 'app-filtro', 1.0), (16.45, 'app-pct-a', 0.7),
          (17.05, 'app-pct-b', 0.7), (17.65, 'app-pct-c', 0.7), (18.3, 'app-missao', 5.0), (20.0, 'app-lista', 3.0),
          (21.3, 'app-home', 1.0), (22.3, 'app-pct-c', 0.9)]
ns['BASE'][4] = (T3DEMO, E.C3, 22.3)
V = {
  '6a': ('g6a', 3, 8, [(0, 'v9', 14.2), (1.2, 'app-pct-c', 0.7)], [(0, 'FECHEI O *GTA VI 100%*'), (6, 'SEM ABRIR O *YOUTUBE*')]),
  '6b': ('g6b', 3, 8, [(0, 'v11', 4.0), (1.5, 'app-checklist', 2.0)], [(0, '*CAPÍTULO 2* FECHADO'), (3, 'SEM PERDER *NENHUM COLECIONÁVEL*'), (7, 'OLHA COMO')]),
  '6c': ('g6c', 2, 0, [(0, 'v13', 12.0), (1.0, 'app-pct-a', 0.7)], [(0, 'QUANTO FALTA PRO SEU'), (4, '*100%* NO GTA VI?')]),
  '6d': ('g6d', 2, 0, [(0, 'v7f', 3.5), (1.1, 'app-checklist', 2.0)], [(0, '*PLATINEI* O GTA VI'), (4, 'SEM PERDER TEMPO *CAÇANDO TROFÉU*')]),
  '6e': ('g6e', 4, 8, [(0, 'app-missao', 3.0)], [(0, 'OLHA POR DENTRO'), (3, 'O GUIA QUE EU USO NO *GTA VI*')]),
  '6f': ('g6f', 3, 8, [(0, 'v1', 4.0), (1.8, 'app-lista', 2.0)], [(0, 'ENQUANTO SEU AMIGO'), (3, 'PROCURA MISSÃO NO *YOUTUBE*'), (7, 'VOCÊ JÁ *FECHOU O CAPÍTULO*')]),
}
for name, args in V.items():
    if not only or name in only:
        ns['build'](name, *args)
