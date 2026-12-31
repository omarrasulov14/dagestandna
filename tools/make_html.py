#!/usr/bin/env python3
"""Build a downloadable snapshot of the published atlas. No authentication or local profile input."""
import base64, hashlib, json, re, sys, urllib.request
from pathlib import Path
sys.dont_write_bytecode=True
import check_release
P=check_release.ROOT
HOST='https://dagestan-dna-atlas.rasulovomar789656.chatgpt.site'

def get(path):
    with urllib.request.urlopen(HOST+path, timeout=60) as r:
        if r.url!=HOST+path:raise ValueError('Неожиданный адрес ответа')
        return r.read(25000000)

def web_copy():
    check_release.run(False)
    data=json.loads(get('/api/atlas.json'))
    if set(data)!={'samples','tree','rev'} or not data['tree'].get('CT-M168') or not data['samples']['groups']:raise ValueError('Выборка недоступна')
    for card in data['samples']['villages'].values():
        photo=card.get('photo') or ''
        if re.fullmatch('/photos/v[0-9]+[.]jpg',photo):
            image=get(photo)
            if image.startswith(b'\xff\xd8'):fmt='jpeg'
            elif image.startswith(b'\x89PNG\r\n\x1a\n'):fmt='png'
            else:raise ValueError('Фото не загружено')
            card['photo']='data:image/'+fmt+';base64,'+base64.b64encode(image).decode()
    html=(P/'index.html').read_text('utf8')
    modules=re.search('data-modules="([a-z0-9 -]+)"',html)[1].split()
    html=html[:html.index('<script src=')].replace(' · Онлайн',' · Снимок').replace('connect-src '+HOST,"connect-src 'none'")
    html=html.replace('Получаем актуальный выпуск Dagestan DNA…','Открываем сохранённую копию Dagestan DNA…')
    logo=base64.b64encode((P/'assets/dagestan-dna.png').read_bytes()).decode()
    def style(m):
        return '<style>'+(P/m[1].split('?')[0]).read_text().replace('url("dagestan-dna.png")','url("data:image/png;base64,'+logo+'")')+'</style>'
    html=re.sub(r'<link rel="stylesheet" href="([^"]+)">',style,html)
    payload=json.dumps(data,ensure_ascii=False,separators=(',',':')).replace('<',r'\u003c')
    html+='<script type="application/json" id="snapshot">'+payload+'</script>'
    def read(name):
        return (P/('assets/'+name+'.js')).read_text().replace('</script',r'<\/script')
    parts=[read('startup'),read('tree-data'),"const snapshotData=validateAtlas(JSON.parse(document.getElementById('snapshot').textContent)),SAMPLE_COUNTS=snapshotData.samples,SNP_TREE=snapshotData.tree;"]
    parts += [read(name) for name in modules]
    parts.append("document.dispatchEvent(new Event('dna:ready'));")
    hashes=["'sha256-"+base64.b64encode(hashlib.sha256(s.encode()).digest()).decode()+"'" for s in parts]
    html=html.replace("script-src 'self'","script-src "+' '.join(hashes))
    html+=''.join('<script>'+s+'</script>\n' for s in parts)
    for f in sorted((P/'licenses').glob('*')):
        html+='<!-- '+f.read_text().replace('--','—')+' -->\n'
    return html+'</body></html>'

if __name__=='__main__':
    dest=P.parent/'Dagestan-DNA.html'
    try:
        result=web_copy()
        with dest.open('xb') as f:f.write(result.encode())
        print('Сохранено',dest)
    except FileExistsError:sys.exit('Переместите старый Dagestan-DNA.html. Он не был изменён.')
    except (ValueError,OSError) as exc:sys.exit('Остановка. '+str(exc))
