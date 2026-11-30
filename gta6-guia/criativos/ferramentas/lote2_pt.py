# Lote 2 (PT): ganchos novos de desejo e resultado sobre os miolos vencedores.
import sys
ED = '/tmp/claude-0/-home-user-docs/1b8e7bd0-ddc7-5df4-909a-a1352f42bf5a/scratchpad/ed'
sys.path.insert(0, ED)
only = sys.argv[1:]
sys.argv = ['x', 'nenhum']
import edit as E

vsrc = open(ED + '/variants.py').read()
vsrc = vsrc[:vsrc.index('\nV = {')]
ns = {'__name__': 'lote2'}
exec(vsrc, ns)

V = {
  '4a': ('g4a', 2, 14, [(0, 'v9', 8.4), (1.9, 'app-perdivel', 2.1)],
         [(0, 'SE VOCÊ JÁ PASSOU DO *CAPÍTULO 1*'), (7, 'DO *GTA VI*...'), (10, 'TALVEZ JÁ TENHA PERDIDO'), (14, '*COISA PRA SEMPRE*')]),
  '4b': ('g4b', 2, 0, [(0, 'v9', 1.5), (1.1, 'v8', 10.4)],
         [(0, 'O *GTA VI* VAI ZERAR'), (5, 'O *SEU DINHEIRO*'), (8, 'E *NINGUÉM TE AVISA*')]),
  '4c': ('g4c', 2, 14, [(0, 'v9', 9.9), (1.6, 'app-capitulo', 1.4)],
         [(0, 'TEM COISA NO *GTA VI*'), (5, 'QUE VOCÊ PERDE NO *1º CAPÍTULO*'), (11, 'E *NUNCA MAIS* CONSEGUE DE VOLTA')]),
  '4d': ('g4d', 2, 0, [(0, 'v10', 6.0), (1.6, 'v1', 8.0)],
         [(0, 'O *GTA VI* NÃO DEIXA'), (5, 'VOCÊ *REPETIR MISSÃO*'), (8, '*PERDEU, PERDEU.*')]),
  '4e': ('g4e', 2, 0, [(0, 'v9', 5.8), (1.6, 'v11', 8.0), (2.6, 'app-checklist', 1.6)],
         [(0, '*200 HORAS* PRA PLATINAR'), (4, 'O *GTA VI*'), (7, 'OU VOCÊ JOGA COM UM MAPA'), (13, 'OU *SE PERDE NO CAMINHO*')]),
  '5a': ('g5a', 3, 8, [(0, 'v13', 8.0), (2.1, 'app-capitulo', 1.4)],
         [(0, 'FECHEI O *CAPÍTULO 1*'), (4, 'DO GTA VI *SEM PERDER NADA*'), (10, 'OLHA COMO')]),
  '5b': ('g5b', 3, 8, [(0, 'v1', 4.0), (1.7, 'app-pct-c', 0.7)],
         [(0, 'ENQUANTO SEUS AMIGOS'), (3, 'PROCURAM MISSÃO NO *YOUTUBE*'), (7, 'VOCÊ JÁ TÁ NO *100%*')]),
  '5c': ('g5c', 3, 8, [(0, 'v9', 12.8), (1.9, 'app-home', 1.0)],
         [(0, 'MEUS AMIGOS ACHAM QUE EU SOU'), (6, '*VICIADO* NO GTA VI'), (10, 'EU SÓ USO *ISSO AQUI*')]),
}
for name, args in V.items():
    if not only or name in only:
        ns['build'](name, *args)
