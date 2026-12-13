# Lote 5 (BR): ângulos e visuais novos (9A–9F em vídeo). Tela dividida e celular sobre o gameplay são montagens próprias.
import sys, json, subprocess
ED = '/tmp/claude-0/-home-user-docs/1b8e7bd0-ddc7-5df4-909a-a1352f42bf5a/scratchpad/ed'
sys.path.insert(0, ED)
only = sys.argv[1:]
sys.argv = ['x', 'nenhum']
import edit as E
COMP = ED + '/comp'
FONT = '/usr/share/fonts/opentype/inter/Inter-Black.otf'
_src = E.src
E.src = lambda n: f'{COMP}/{n}.mp4' if n.startswith('cmp-') else _src(n)
def ff(*a): subprocess.run(['ffmpeg', '-nostdin', '-hide_banner', '-loglevel', 'error', '-y', *a], check=True)
def label(txt, y, color):
    return f"drawtext=fontfile={FONT}:text='{txt}':fontsize=40:fontcolor=white:box=1:boxcolor={color}:boxborderw=14:x=(w-tw)/2:y={y}"
def phone(i):  # gravação do app (432x768) num celular de 360x640
    return f'[{i}]scale=360:640,fps=30,setsar=1'

def split(name, bottom_delay, dur):
    R = E.REC
    fc = (f"color=0x120a24:720x1280:d={dur}[bg];"
          f"{phone(0)}[a];{phone(1)}[b];[a][b]concat=n=2:v=1:a=0,tpad=stop_mode=clone:stop_duration=20[t];"
          f"{phone(2)},tpad=start_mode=clone:start_duration={bottom_delay}:stop_mode=clone:stop_duration=20[u];"
          f"[bg][t]overlay=180:0[x];[x][u]overlay=180:640,drawbox=x=0:y=636:w=720:h=8:color=0xff2e88:t=fill,"
          + label('VÍDEO\\: 40 MIN', 540, '0xd62828') + ',' + label('GUIA\\: 10 SEGUNDOS', 680, '0x1a9e5c') + '[v]')
    ff('-i', f'{R}/yt-player.webm', '-i', f'{R}/yt-scrub.webm', '-i', f'{R}/app-busca-missao.webm', '-filter_complex', fc,
       '-map', '[v]', '-t', str(dur), '-c:v', 'libx264', '-crf', '18', '-pix_fmt', 'yuv420p', f'{COMP}/{name}.mp4')

def pip(name, bg, off, app, dur):  # celular com o guia "do lado" do jogo
    fc = (f"[0]{E.MODE.get(bg, E.FILL)},fps=30,setsar=1[b];[1]scale=300:533,fps=30,setsar=1,tpad=stop_mode=clone:stop_duration=20,"
          f"pad=312:545:6:6:color=0x111111[p];[b][p]overlay=392:110,"
          f"drawbox=x=392:y=110:w=312:h=545:color=0xff2e88@0.9:t=3[v]")
    ff('-ss', str(off), '-i', _src(bg), '-i', f'{E.REC}/{app}.webm', '-filter_complex', fc,
       '-map', '[v]', '-t', str(dur), '-c:v', 'libx264', '-crf', '18', '-pix_fmt', 'yuv420p', f'{COMP}/{name}.mp4')

def build(n, scenes, groups, cta_w):
    w = json.load(open(f'{E.AU}/criativo-{n}.palavras.json'))
    total = float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f'{E.AU}/criativo-{n}.mp3']))
    tl = [(0.0 if k == 0 else w[i]['s'] - 0.05, s, o) for k, (i, s, o) in enumerate(scenes)]
    files = []
    for k, (t0, s, o) in enumerate(tl):
        t1 = tl[k + 1][0] if k + 1 < len(tl) else total + 0.05
        files.append(E.clip(9000 + int(n[0]) * 0 + (ord(n[1]) - 97) * 40 + k, s, o, t1 - t0))
    caps = []
    for k, (i, text) in enumerate(groups):
        t1 = w[groups[k + 1][0]]['s'] if k + 1 < len(groups) else w[-1]['e'] + 0.3
        caps.append((w[i]['s'], t1 - 0.02, text))
    cta = w[cta_w]['s'] - 0.05
    lst = f'{ED}/clips/list-{n}.txt'
    open(lst, 'w').write(''.join(f"file '{f}'\n" for f in files))
    ass = f'{ED}/cap-{n}.ass'
    E.write_ass(ass, caps, cta, total)
    out = f'{E.OUT}/criativo-{n}.mp4'
    ff('-f', 'concat', '-safe', '0', '-i', lst, '-i', f'{E.AU}/criativo-{n}.mp3',
       '-vf', f"drawbox=x=0:y=0:w=iw:h=ih:color=black@0.55:t=fill:enable='gte(t,{cta})',ass={ass}:fontsdir={ED}/fonts",
       '-map', '0:v', '-map', '1:a', '-c:v', 'libx264', '-preset', 'medium', '-crf', '19', '-pix_fmt', 'yuv420p', '-r', '30',
       '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', out)
    print('ok', n, round(total, 1), 's')

def wt(n, i): return json.load(open(f'{E.AU}/criativo-{n}.palavras.json'))[i]['s']

V = {}
V['9a'] = (lambda: split('cmp-split', wt('9a', 15) - 0.3, 12),
  [(0, 'cmp-split', 0), (32, 'app-missao', 2.0), (38, 'app-checklist', 0.5), (45, 'v4', 6.0), (50, 'v13', 4.0)],
  [(0, 'PRA DESCOBRIR COMO PASSA'), (5, 'UMA MISSÃO NO *GTA VI*'), (9, 'VOCÊ ASSISTE *40 MINUTOS*'), (13, 'DE VÍDEO'),
   (15, 'OU DIGITA O NOME DELA AQUI'), (21, 'E EM *10 SEGUNDOS*'), (25, 'TÁ O *PASSO A PASSO*'), (30, 'COM IMAGEM'),
   (32, '*135 MISSÕES* DO GTA VI'), (38, 'OS COLECIONÁVEIS'), (40, 'E O *CHECKLIST DO 100%*'), (45, 'EM PORTUGUÊS, NO SEU CELULAR'),
   (50, 'É O *VICE DETONADO*'), (55, 'TOCA NO BOTÃO'), (58, 'E PARA DE PERDER TEMPO NO *YOUTUBE*')], 50)
V['9b'] = (lambda: (pip('cmp-pip1', 'v4', 5.0, 'app-lista', 6), pip('cmp-pip2', 'v1', 2.0, 'app-missao', 7), pip('cmp-pip3', 'v13', 6.0, 'app-checklist', 5)),
  [(0, 'cmp-pip1', 0), (10, 'cmp-pip2', 0), (33, 'cmp-pip3', 0), (39, 'v10', 3.0), (46, 'v9', 5.7)],
  [(0, '*SEGUNDA TELA* NO GTA VI'), (5, 'É ASSIM QUE EU JOGO'), (10, 'O JOGO NA TV'), (14, 'E O *GUIA ABERTO NO CELULAR*'), (20, 'DO LADO'),
   (22, 'CHEGOU NUMA MISSÃO?'), (25, 'O *PASSO A PASSO* TÁ ALI'), (31, 'COM IMAGEM'), (33, 'PEGOU UM COLECIONÁVEL?'), (36, '*TOCA E MARCA*'),
   (39, '*SEM PAUSAR* O JOGO'), (43, 'SEM PROCURAR VÍDEO'), (46, 'É O *VICE DETONADO*'), (50, 'O DETONADO COMPLETO DO *GTA VI*'),
   (56, 'TOCA NO BOTÃO'), (59, 'E JOGA COM O *GUIA DO LADO*')], 46)
V['9c'] = (None,
  [(0, 'v14', 3.0), (11, 'app-lista', 1.0), (16, 'app-perdivel', 1.0), (31, 'app-checklist', 1.0), (37, 'app-pct-a', 0.2), (38, 'app-pct-b', 0.2),
   (39, 'app-pct-c', 0.2), (40, 'app-pct-d', 0.2), (41, 'app-pct-e', 0.3), (50, 'v6', 2.0)],
  [(0, 'QUANTO FALTA PRO SEU'), (6, '*100%* NO GTA VI?'), (11, 'SÃO *MAIS DE 700 ITENS*'), (16, 'MISSÕES, COLECIONÁVEIS, ATIVIDADES'),
   (19, 'E TEM COISA QUE'), (23, '*FECHA PRA SEMPRE*'), (26, 'SE VOCÊ AVANÇA O CAPÍTULO'), (31, 'AQUI VOCÊ *MARCA CADA UM*'),
   (36, 'E VÊ A *PORCENTAGEM SUBIR*'), (41, 'ATÉ CHEGAR NOS *100%*'), (45, 'SEM DEIXAR NADA PRA TRÁS'), (50, 'É O *VICE DETONADO*'),
   (54, 'TOCA NO BOTÃO'), (57, 'E COMEÇA A MARCAR')], 50)
V['9d'] = (None,
  [(0, 'v8', 5.0), (9, 'v13', 9.0), (20, 'app-dica', 0.5), (52, 'app-capitulo', 0.5), (59, 'app-missao', 1.0), (73, 'v14', 5.0)],
  [(0, 'UMA DICA DE *GTA VI*'), (5, 'QUE QUASE NINGUÉM SABE'), (9, 'NO FIM DO *CAPÍTULO 1*'), (14, 'O JOGO *ZERA SEU DINHEIRO*'),
   (20, 'MAS O QUE VOCÊ GUARDA'), (25, 'NA *FAMILY SAVINGS*'), (28, 'NO APP BUCKME'), (31, '*NUNCA SOME*'), (33, 'E BATER *$5 MIL* LÁ'),
   (39, 'COMPLETA UMA META'), (42, 'QUE AUMENTA O LIMITE'), (46, 'DA SUA CONTA PRA *$15 MIL*'), (52, 'FAZ ISSO *ANTES* DE FECHAR O CAPÍTULO'),
   (59, 'ESSA É SÓ UMA'), (63, 'NO GUIA TEM O PASSO A PASSO'), (70, 'DAS *135 MISSÕES*'), (73, 'É O *VICE DETONADO*'), (77, 'TOCA NO BOTÃO')], 73)
V['9e'] = (None,
  [(0, 'v10', 6.0), (6, 'v9', 0.5), (18, 'app-lista', 0.5), (21, 'app-missao', 2.0), (26, 'app-checklist', 0.5), (31, 'app-capitulo', 0.5),
   (39, 'v4', 7.0), (49, 'v14', 1.0)],
  [(0, '*R$ 9,90*'), (2, 'MENOS QUE UM *LANCHE*'), (6, 'É O QUE CUSTA'), (10, '*NUNCA MAIS TRAVAR*'), (13, 'NUMA MISSÃO DO GTA VI'),
   (18, '*135 MISSÕES* PASSO A PASSO'), (24, 'COM IMAGEM'), (26, 'O *CHECKLIST DO 100%*'), (31, 'E O QUE VOCÊ PERDE'), (36, 'EM CADA CAPÍTULO'),
   (39, 'NO SEU CELULAR, EM PORTUGUÊS'), (45, 'COM *ACESSO NA HORA*'), (49, 'É O *VICE DETONADO*'), (53, 'TOCA NO BOTÃO')], 49)
V['9f'] = (None,
  [(0, 'v6', 0.0), (8, 'v9', 2.5), (15, 'app-bancos', 0.3), (26, 'v13', 2.0), (32, 'app-bancos', 1.5), (38, 'app-checklist', 0.3),
   (45, 'app-lista', 0.5), (56, 'v14', 4.0)],
  [(0, 'TEM *22 ASSALTOS A BANCO*'), (5, 'NO GTA VI'), (8, 'E QUASE NINGUÉM SABE'), (12, 'QUANDO ELES LIBERAM'), (15, 'OS BANCOS ABREM DEPOIS'),
   (18, 'DA MISSÃO *CREDIT CHECK*'), (23, 'NO *CAPÍTULO 3*'), (26, 'BANCO PEQUENO: *CAIXA E COFRE*'), (32, 'BANCO GRANDE TEM TAMBÉM'),
   (36, 'O *VAULT*'), (38, 'TÁ TUDO NO *CHECKLIST*'), (42, 'DO VICE DETONADO'), (45, 'JUNTO COM CADA ROUBO'), (49, 'CADA COLECIONÁVEL'),
   (51, 'E CADA MISSÃO DO JOGO'), (56, 'TOCA NO BOTÃO'), (59, 'E VAI ATRÁS DA *GRANA*')], 56)

for n, (prep, scenes, groups, cta) in V.items():
    if not only or n in only:
        if prep: prep()
        build(n, scenes, groups, cta)
