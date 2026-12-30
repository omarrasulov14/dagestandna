#!/usr/bin/env python3
"""Build a standalone public copy, using only the verified public repository."""
import sys
sys.dont_write_bytecode=True
import base64, hashlib, re
from pathlib import Path
import check_release
P=check_release.ROOT

def web_copy():
    check_release.run(False)
    html=(P/'index.html').read_text('utf8')
    policies=[]
    def script(match):
        source=(P/match[1].split('?')[0]).read_text('utf8').replace('</script',r'<\/script')
        policies.append("'sha256-"+base64.b64encode(hashlib.sha256(source.encode()).digest()).decode()+"'")
        return '<script>'+source+'</script>'
    def style(match):
        return '<style>'+(P/match[1].split('?')[0]).read_text('utf8')+'</style>'
    html=re.sub(r'<link rel="stylesheet" href="([^"]+)">',style,html)
    html=re.sub(r'<script src="([^"]+)"></script>',script,html)
    logo=base64.b64encode((P/'assets/dagestan-dna.png').read_bytes()).decode()
    html=html.replace('url("dagestan-dna.png")','url("data:image/png;base64,'+logo+'")')
    html=html.replace("script-src 'self'","script-src "+' '.join(policies))
    if '<script src="assets/' in html or '<link rel="stylesheet"' in html or len(policies)!=html.count('</script>'):
        raise ValueError('Не все ресурсы встроены в HTML.')
    lic='\n'.join(f.read_text('utf8') for f in sorted((P/'licenses').glob('*')) if f.name in ['FONT-LICENSE.txt','LICENSE-flags.txt','jspdf.LICENSE'])
    # jsPDF includes its own closing HTML tags in string literals. Append
    # licences only before the final document end, never inside a script.
    body, last, tail = html.rpartition('</body></html>')
    if not last or tail.strip():
        raise ValueError('Не найден конец HTML.')
    result=body+'<!-- '+lic.replace('--','—')+' -->\n'+last+tail
    scripts=re.findall(r'<script>(.*?)</script>',result,re.S)
    hashes=["'sha256-"+base64.b64encode(hashlib.sha256(s.encode()).digest()).decode()+"'" for s in scripts]
    if hashes != policies or "script-src "+' '.join(hashes) not in result:
        raise ValueError('Изменился код при упаковке HTML.')
    return result

if __name__=='__main__':
    dest=P.parent/'Dagestan-DNA.html'
    try:
        data=web_copy()
        with dest.open('xb') as f:f.write(data.encode())
        print('Сохранено',dest)
    except FileExistsError:
        sys.exit('Переместите старый Dagestan-DNA.html в другую папку. Его содержимое не изменено.')
    except (ValueError,OSError) as exc:sys.exit('СТОП. '+str(exc))
