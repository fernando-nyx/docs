# Lote 4 (BR): 7a-7d = variações do CTV-6B (só o gancho muda); 8a-8b = variações do CTV-03 (gancho e visual novos).
import sys
ED = '/tmp/claude-0/-home-user-docs/1b8e7bd0-ddc7-5df4-909a-a1352f42bf5a/scratchpad/ed'
sys.path.insert(0, ED)
only = sys.argv[1:]
sys.argv = ['x', 'nenhum']
import edit as E
vsrc = open(ED + '/variants.py').read()
ns = {'__name__': 'lote4'}
exec(vsrc[:vsrc.index('\nV = {')], ns)
T3DEMO = [(0.0, 'v4', 5.0), (2.4, 'app-home', 1.0), (4.2, 'app-lista', 0.9), (5.1, 'app-missao', 2.2), (7.7, 'app-checklist', 2.0),
          (9.6, 'app-busca', 0.9), (12.8, 'app-capitulo', 0.6), (15.15, 'app-filtro', 1.0), (16.45, 'app-pct-a', 0.7),
          (17.05, 'app-pct-b', 0.7), (17.65, 'app-pct-c', 0.7), (18.3, 'app-missao', 5.0), (20.0, 'app-lista', 3.0),
          (21.3, 'app-home', 1.0), (22.3, 'app-pct-c', 0.9)]
ns['BASE'][4] = (T3DEMO, E.C3, 22.3)
V = {
  '7a': ('g7a', 3, 8, [(0, 'v11', 4.0), (1.5, 'app-checklist', 2.0)], [(0, '*CAPÍTULO 3* FECHADO'), (3, 'SEM PERDER *NENHUMA MISSÃO*'), (7, 'OLHA COMO')]),
  '7b': ('g7b', 3, 8, [(0, 'v11', 4.0), (1.5, 'app-checklist', 2.0)], [(0, 'PEGUEI *TODOS OS COLECIONÁVEIS*'), (4, 'DO *CAPÍTULO 1* DE PRIMEIRA'), (9, 'OLHA COMO')]),
  '7c': ('g7c', 3, 8, [(0, 'v11', 4.0), (1.5, 'app-checklist', 2.0)], [(0, '*ZERO COLECIONÁVEL* PERDIDO'), (3, 'NO *CAPÍTULO 2*'), (6, 'OLHA COMO EU FIZ')]),
  '7d': ('g7d', 3, 8, [(0, 'v11', 4.0), (1.5, 'app-checklist', 2.0)], [(0, 'FECHEI O CAPÍTULO'), (3, 'SEM PERDER *NENHUM COLECIONÁVEL*'), (7, 'E SEM ABRIR O *YOUTUBE*')]),
  '8a': ('g8a', 3, 8, [(0, 'v14', 1.0), (1.2, 'app-pct-c', 0.6)], [(0, 'ESSE É O MEU JEITO'), (5, 'DE JOGAR *GTA VI*'), (9, 'E EU *NÃO PERCO NADA*')]),
  '8b': ('g8b', 3, 8, [(0, 'v9', 12.8), (1.3, 'app-lista', 1.3)], [(0, 'EU JOGO *GTA VI*'), (4, 'DE UM JEITO *DIFERENTE*'), (8, 'DE TODO MUNDO'), (11, 'OLHA')]),
}
for name, args in V.items():
    if not only or name in only:
        ns['build'](name, *args)
