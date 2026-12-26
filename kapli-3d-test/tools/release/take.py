# A big release, when almost the whole test game goes out: takes the game from kapli-3d-test into kapli-3d and leaves out what is named below. (carry.py is for a small one: a few sections by their commits.)
# Run in the branch claude/release-<id>:  python3 take.py <version>      Left out: the English language, the premium skins, the new icon, everything of the test itself. The news stay as in the main game: write them by hand after it.
# Every place is checked: the words to change must stand there exactly once, otherwise it stops and says where. After it: node names.mjs, release.json, gates.mjs.
import re,subprocess,sys,os,shutil
R=subprocess.run(['git','rev-parse','--show-toplevel'],capture_output=True,text=True,cwd=os.path.dirname(os.path.abspath(__file__))).stdout.strip()
T,M=R+'/kapli-3d-test',R+'/kapli-3d'; VER=sys.argv[1]
now=lambda f:subprocess.run(['git','-C',R,'show','origin/main:kapli-3d/'+f],capture_output=True,check=True).stdout.decode()
rd=lambda f,d=T:open(f'{d}/{f}',encoding='utf8').read()
def wr(f,s): os.makedirs(os.path.dirname(f'{M}/{f}'),exist_ok=True); open(f'{M}/{f}','w',encoding='utf8').write(s)
def cut(f,*l):
    s=rd(f,M)
    for a,b in l:
        n=len(re.findall(a,s,re.S|re.M)) if hasattr(b,'rx') else s.count(a)
        if n!=1: sys.exit(f'{f}: найдено {n}, а должно быть 1: {a[:90]}')
        s=re.sub(a,lambda m:b.rx,s,flags=re.S|re.M) if hasattr(b,'rx') else s.replace(a,b)
    wr(f,s)
class RX:                      # RX(text): the first of the pair is a regular expression
    def __init__(s,t=''): s.rx=t
line=lambda f,w:next(l for l in now(f).split('\n') if w in l)
# ---- files: what is taken, and what never is
KEEP={'js/game/08b-news.js','js/game/14-tpanel.js','manifest.json','js/i18n.js','js/owner-check.js'}
for d in ('js','css','theme','splash'):
    for p,_,fs in os.walk(f'{T}/{d}'):
        for x in fs:
            f=os.path.relpath(f'{p}/{x}',T)
            if f in KEEP or f.startswith('js/i18n/') or f.endswith('.md'): continue
            os.makedirs(os.path.dirname(f'{M}/{f}'),exist_ok=True); shutil.copyfile(f'{T}/{f}',f'{M}/{f}')
for f in ('index.html','privacy.html','rules.html','appeal.html','LICENSE.txt','THIRD-PARTY.txt','sw.js'): shutil.copyfile(f'{T}/{f}',f'{M}/{f}')
for f in os.listdir(T):
    if f.endswith('.svg'): shutil.copyfile(f'{T}/{f}',f'{M}/{f}')
# ---- the test itself
cut('index.html',(r"<script>\(function \(\) \{ var P = 'kapli3dtest:'.*?</script>\n",RX()),('<script src="js/i18n.js"></script>\n',''),(' data-look="drop3d"',''),('<title>Капли 3D · Тест</title>','<title>Капли 3D</title>'),('<script src="js/owner-check.js"></script>\n',''),
  (r'    <details class="res-drawer set-drawer"><summary>🌐 Язык</summary>.*?</details>\n',RX()))
base=re.search(r"const SB_URL = '[^']+', SB_KEY = '[^']+'",now('js/game/14-net.js')).group(0); url,key=re.findall(r"'([^']+)'",base)
cut('js/game/14-net.js',(r"const SB_URL = '[^']+', SB_KEY = '[^']+'",RX(base)),("storageKey: 'kapli3dtest-auth'","storageKey: 'kapli3d-auth'"))
cut('js/appeals.js',(r"const SB_URL='[^']+'",RX(f"const SB_URL='{url}'")),(r"const SB_KEY='[^']+'",RX(f"const SB_KEY='{key}'")),("storageKey:'kapli3dtest-auth'","storageKey:'kapli3d-auth'"))
cut('js/game/01-config.js',('const TEST_FLAG = true;','const TEST_FLAG = false;'))
cut('js/app.js',(r"^const APP_LABEL = [^\n]*",RX(f"const APP_LABEL = '{VER}'; // Public release version.")))
n=int(re.search(r'kapli3d-v(\d+)',now('sw.js')).group(1))+1
cut('sw.js',(r'kapli3dtest-v\d+',RX(f'kapli3d-v{n}')),('k.startsWith("kapli3dtest-")','k.startsWith("kapli3d-")'),('"js/i18n.js", ',''),('"js/i18n/en.js", ',''),('"js/game/14-tpanel.js", ',''),(', "js/owner-check.js"',''))
cut('js/loader.js',(", '14-tpanel.js'",''))
for f in ('privacy.html','rules.html','appeal.html'):
    s=rd(f,M); s=re.sub(r' data-lang-pick="off"','',s); s=re.sub(r'[ \t]*<script src="(\./)?js/i18n\.js"></script>\n','',s); wr(f,s)
cut('privacy.html',(' на других игровых площадках, например PlayDev.',' на других игровых площадках.'))   # no names of other places on our own site; playdev.mjs puts it back into its build
# the service worker opens the page by its own address: the rules, the appeal and the policy never turn into the game (2.8.1)
w=line('sw.js','const cached = () =>'); s=rd('sw.js',M); a=[l for l in s.split('\n') if 'const cached = () =>' in l]; assert len(a)==1; wr('sw.js',s.replace(a[0],w))
# ---- the choice of the language, and the purchases through the server (their SQL waits, the owner, 26.12.2026): without them things are bought the way they are now
cut('js/game/10-items-chests.js',(r"^    if \(!\$\('setLang'\)[^\n]*\n",RX()),(", ['setLang', window.KAPLI_LANG || 'ru']",''),(r"^  \$\('setLang'\)\.addEventListener[^\n]*\n",RX()))
cut('js/game/08-menus.js',('управление, язык, поддержка','управление, оформление, поддержка'))
cut('js/game/08e-shop.js',("['язык', 'globe', '#22e6ff'], ",''))
cut('js/game/14-net.js',(r"^    async function invSync\(\) \{.*?^    \}\n",RX("    async function invSync() {}   // the purchases through the server are left out of this release (tools/release/take.py)\n")))
cut('js/game/01-config.js',("  const KAPLI_LOC = window.KAPLI_LOCALE || 'ru-RU';","  const T = (s, p) => s.replace(/\\{(\\w+)\\}/g, (m, k) => p && k in p ? p[k] : m);   // the languages are left out of this release\n  const KAPLI_LOC = 'ru-RU';"))
# ---- premium skins: their entries, the tab and its look
cut('js/game/01-config.js',("  // 2.8: premium skins — not for sale yet: never from chests, craft, coins or collections; looks only, no bonuses\n",''),(r"  SKINS\.push\(\{ id: 'pr_dragon'.*?\n(?=  SKINS\.push\(\{ id: 'ch_hunter')",RX()),("['Они', 'pr_samurai pr_akaoni pr_aooni pr_hannya'], ",''),("'pr_dragon s_1","'s_1"))
cut('js/game/12-profile.js',(r"    // 2\.8: premium backgrounds — a placeholder.*?\n(?=    // 2\.3 workshop)",RX()))
cut('js/game/08d-ui.js',(", ['Премиум', ['prem']]",''),(", ['prem', 'Премиум']",''))
cut('js/game/08e-shop.js',(r"    \} else if \(shopTab === 'prem'\) \{.*?      premCardsLoop\(\);\n",RX()),("['премиум', 'hub:prem'], ",''),(r"  // 2\.8: live 3D previews on the premium cards.*?\n  \}\n",RX()))
for f in ('css/04-features.css','css/light.css'):
    s=rd(f,M); s='\n'.join(l for l in s.split('\n') if not re.search(r'prem-note|--prem-a|\.skin\.prem|premSpin',l)); wr(f,s)
# ---- the names that came only with the language
n=subprocess.run(f'mkdir -p /tmp/kapli-take && git -C "{R}" archive origin/main kapli-3d | tar x -C /tmp/kapli-take',shell=True)
r=subprocess.run(['node',R+'/kapli-3d-test/tools/release/mend.mjs',M,'/tmp/kapli-take/kapli-3d'],capture_output=True,text=True); print((r.stdout+r.stderr).strip()); shutil.rmtree('/tmp/kapli-take')
for p,_,fs in os.walk(M+'/js'):
    for x in fs:
        if x!='14-tpanel.js' and 'kccwtpve' in open(f'{p}/{x}',encoding='utf8',errors='ignore').read(): sys.exit('адрес тестовой базы остался в '+x)
