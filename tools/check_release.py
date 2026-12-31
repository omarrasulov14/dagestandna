#!/usr/bin/env python3
"""Public static site guard for the online edition. No database or credentials are required."""
from pathlib import Path
import hashlib, re, subprocess, sys
ROOT=Path(__file__).resolve().parents[1]
# This list is reviewed when the interface changes. No need to update it on data publication.
FILES = {".gitattributes": "705fd4d6451a31d36b3df7de96f83f30ac976c9b4a6d1e51671d8e2f33e2d0da", ".gitignore": "a43eadf61f6971ac692a8fe97cd743aa08d18948a887d905bc2ccc30537164ac", ".nojekyll": "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855", "README.md": "4a8fed0bafc4d5b40609361d04127d996afbe8288cfe361c2416adb608c4ab00", "admin/index.html": "b169670fc968156148cf33e21d1e1801f0ee56c5996e3874b699ef7af311a74a", "assets/app.js": "5055fdfc669bfa289ccfd32afaef89293a9446b6d61c93da08526516a205428c", "assets/atlas.css": "17dbd1e7137326a7615249c2950bf3c9db155d0efe0c23f7cdeab205a09e7372", "assets/atlas.js": "b9f2456020b2945244e1b9e6ad8047491297f960f1388ef438d30212e703db81", "assets/base.js": "e97ac09476d2bb8b19d54353774253876ff3a7531d19f9f3c3c14977ce639d9a", "assets/bootstrap.js": "fef823b0b80ddb5da2ffb8e27628ceb1c5e6fe52c994387a82f2a7ba816439f9", "assets/columns.js": "87f990548617f378865acc676bedab6fbbfb3958dd20db5fb37d42a953cdab19", "assets/community.js": "b8aa1a2d875c26769b2fc0a245aea819c56b839afff15ee7a93e240557df1841", "assets/controls.js": "bd9e26c3f4da0aa9c593bc3539194dce1a54de6757e7b7034406167c902193ec", "assets/dagestan-dna.png": "a628e5dd538e7917f72ff8b12a1a0b089574fddb832c178bc3fc4d670252f692", "assets/dem-data.js": "ceb11575746b4de47e9f2440ac72f30d81fc31f2efab3c91db906351e29bbaab", "assets/earth.js": "31e0618804e3de15687b9b8c0a1e96b3f4b974f7879b49e7f01a028c36c9e0ca", "assets/fonts.js": "7073526077eb3cbf2aff2447f87f9bd1ca8d52b7b2d7f8624c24870d6ddc0520", "assets/footer.css": "03a9cee62f0638d7cd3ecdd19bc5c34562b6c4ed0936a64bd16ea2c91999bf84", "assets/footer.js": "92469f459e1e67a80d7793f03c9c15cecbc70b4abdba3c9d2e96e3c3ab68129f", "assets/gazetteer.js": "48f0c149ea34da401ec634bc2f3f5a82a7d7ce3d113cee027a86ae4f16b46c44", "assets/hypothesis.js": "4db76b9c2337e6188a4892419ee3355021fd5ddf425184f36c53672ec830c8dd", "assets/jspdf.js": "c0edb0285ba69dafe12f6c0d0c672535bf31611a25d2af6d774b6b92cc00e499", "assets/layout.js": "497c1f720e66b4f71fc80ea6149811f67b31297abb6fcd17ec1c699fa281d44f", "assets/localities.css": "4fc48a4d8e0e65ec52b0a80eead6a7147bf30a95957be68bde729958a37d4e41", "assets/localities.js": "5df3b4c14d44b68c778187b24ed4382f9d35b2cc51a7f2c49cb93310a4d40d1b", "assets/map.js": "e57f172900841fde7439a1f14e30212a147caa3068aeeb38380269be5c83eca9", "assets/mvt-data.js": "9ce7faa809bfd9bb8e8e281e65fb7cddf9002a07c7c080a2b5910a37421843a0", "assets/ordering.css": "fd5dedf49071b10a94cbc64adb70b23ff9f25df940087f8d9596e86a57e87f31", "assets/ordering.js": "c60dc2b313f6f8fc59eace813a3afc79576de9884d496f7c47930d60e26b29b8", "assets/print.js": "749ec3ac422698c96350c195a3341f9596907bf69184357333220f365fe420cb", "assets/project.js": "2d0a14777daac2afe02e0c926507ae36719ea4d83888b0313c58373674579aea", "assets/refstat.js": "82a483f9ac0a0733db06b02b0aa7e2a472a9ef85a092e525f4d762c1e1ad86aa", "assets/regions.js": "b31bfc9283c2424695fb9883c70ad8f50d6f4fe50d14789d27934f26538a6b8b", "assets/relief.js": "969f6a772f5cd21ccbbe7d9c963d5032132ff842531a764e77fb320376c434c0", "assets/samples.js": "4a529729e6c80ccffb063561d7f5dddddd79a9c59f097741fda886b3098eb7c0", "assets/skin.css": "4bbbf24079c3f5c53dcd66dfc37a670d912329296ea5925d2b680e0892e3f230", "assets/snapshot.js": "b4405766f68152720c832d64ebe660b1f7436f25aa29fdc5480bb3383671f3d7", "assets/startup.js": "73601be9300929d91adba164d1107a42a112106cf955eba7a68074d642b2f9f7", "assets/str.js": "a33b04b63083c58781eb9f21933ec11d8f2df99f5fab43988ac9f378e055a78b", "assets/studio.css": "f84a47f1f6da2ab727de3e662d246829061e80caecce1538da9c3bd087a404d3", "assets/style.css": "e643c7c31a8469dc569640e3a50249f3b2ed3dac4390b735767527fbffe6b150", "assets/terrain.js": "a30f91b97fb8b810e5aa63fe31830d44708f72d251615ab7aa56fa82cd7e2e8c", "assets/tree-data.js": "386f9eeccbfab0ed1f151da74834be76d3b936931d2dbe9d7ac7d217df696967", "assets/tree.js": "8f9f5f291ecc56c64273210d6c2dd954589e37c9079d6565609d3faa303ebc57", "index.html": "42ed6be36ab38d21260b32f04814f917a932eb33379f3c0ff7a29bfbf6503913", "licenses/FONT-LICENSE.txt": "7a083b136e64d064794c3419751e5c7dd10d2f64c108fe5ba161eae5e5958a93", "licenses/LICENSE-flags.txt": "8f1195d55a2fd315a07d812328470ca9ba2abb78c8d317ff19619d5125e00cea", "licenses/jspdf.LICENSE": "dc388ec35ff463288cdde3588a36fd4ed12a45deff053243b37309acc9ef583b", "tools/make_html.py": "e8c0d6ba3cf8d907f072c6668550735c0a9004b8d134a0a20a2b30e8a519fbb5", "tools/pre-commit": "6bf82c88cd9f8741a8df6837b25e2a807c44fd5feb7d44cddbc4c988be044e95"}

def run(staged=False):
    git=lambda *args:subprocess.check_output(['git',*args],cwd=ROOT)
    if staged:
        names={p.decode() for p in git('ls-files','--cached','-z').split(b'\0') if p}
    else:
        names={p.relative_to(ROOT).as_posix() for p in ROOT.rglob('*') if (p.is_file() or p.is_symlink()) and '.git' not in p.relative_to(ROOT).parts}
    optional={'CNAME','.gitattributes','.gitignore','.nojekyll','tools/pre-commit'}
    allowed=set(FILES)|optional|{'tools/check_release.py'}
    if names-allowed:raise ValueError('Лишние файлы в проекте. Храните личные файлы отдельно.')
    if set(FILES)-optional-names:raise ValueError('Не хватает файлов. Накладывайте обновление на полную версию 8.6.')
    for n in names:
        if (ROOT/n).is_symlink():raise ValueError('Символьная ссылка')
        data=git('show',':'+n) if staged else (ROOT/n).read_bytes()
        if n=='CNAME':
            if data.strip() not in (b'dagestandna.com',b'www.dagestandna.com'):raise ValueError('Проверьте домен')
            continue
        if n in FILES and hashlib.sha256(data).hexdigest()!=FILES[n]:
            raise ValueError('Изменился файл '+n+'. Проверьте содержимое перед обновлением контрольной суммы.')
    print('Проверено файлов',len(names))

if __name__=='__main__':
    try:run('--staged' in sys.argv)
    except (ValueError,OSError,subprocess.CalledProcessError) as err:sys.exit(str(err))
