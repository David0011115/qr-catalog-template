# Carries sections of the test game into a release: takes what a commit changed in kapli-3d-test and puts it into the main game of a release branch.
# Run in the branch claude/release-<id>:  python3 carry.py <commit> [<commit> ...]   (oldest first)
# By lines, then word by word inside a disputed place; what is still disputed is left in the file between <<<<<<< and >>>>>>> and printed.
# At the end mend.mjs repairs by itself what broke because a section was left out (languages, moderation). After resolving the disputes by hand run it once more: python3 carry.py (with no commits).
# After it: resolve the disputes (leave out what belongs to other sections), node names.mjs, sw.js (new files, number), APP_LABEL, release.json, gates.mjs.
import re,subprocess,sys,os,tempfile
R=subprocess.run(['git','rev-parse','--show-toplevel'],capture_output=True,text=True,cwd=os.path.dirname(os.path.abspath(__file__))).stdout.strip(); OUT=R+'/kapli-3d'
def git(*a): return subprocess.run(['git','-C',R,*a],capture_output=True)
def show(c,f): r=git('show',f'{c}:{f}'); return r.stdout if r.returncode==0 else None
tok=lambda s:''.join(t.replace('\n','⏎')+'\n' for t in re.findall(r'\w+|\n|[^\S\n]+|[^\w\s]',s))
un=lambda s:s.replace('\n','').replace('⏎','\n')
SKIP=re.compile(r'\.md$|/tools/|/sql/|/sw\.js$|/i18n/|owner-check|TEST-COPY|tpanel|appeal|rules\.html|light\.css')
PAT=re.compile(r'<<<<<<< O\n(.*?)\|\|\|\|\|\|\| B\n(.*?)=======\n(.*?)>>>>>>> T\n',re.S)
def merge(o,b,t):
    n=[]
    for v in (o,b,t): x=tempfile.NamedTemporaryFile('w',delete=False); x.write(v); x.close(); n.append(x.name)
    r=subprocess.run(['git','merge-file','-p','--diff3','-L','O','-L','B','-L','T',*n],capture_output=True); [os.unlink(k) for k in n]
    return r.returncode,r.stdout.decode()
for C in sys.argv[1:]:
    print('==',C,git('log','-1','--format=%s',C).stdout.decode().strip()[:90])
    for l in git('diff','--name-status','--no-renames',C+'^',C,'--','kapli-3d-test').stdout.decode().splitlines():
        st,f=l.split('\t')
        if SKIP.search(f): continue
        o=os.path.join(OUT,f[len('kapli-3d-test/'):]); a,b=show(C+'^',f),show(C,f)
        if st=='A': os.makedirs(os.path.dirname(o),exist_ok=True); open(o,'wb').write(b); print('  новый',f); continue
        if st=='D' or not os.path.exists(o): print('  пропуск',st,f); continue
        try: x=[v.decode() for v in (open(o,'rb').read(),a,b)]
        except UnicodeDecodeError: open(o,'wb').write(b); print('  двоичный',f); continue
        rc,res=merge(*x); k=[0,0]
        def fix(m):
            rc2,w=merge(*[tok(m[i]) for i in (1,2,3)])
            if rc2==0: k[1]+=1; return un(w)
            k[0]+=1; print(f'  СПОР {f} #{k[0]}\n---наше\n{m[1]}---было\n{m[2]}---стало\n{m[3]}'); return f'<<<<<<< {C}\n{m[1]}||||||| было\n{m[2]}=======\n{m[3]}>>>>>>> стало\n'
        if rc: res=PAT.sub(fix,res)
        open(o,'w').write(res)
        if k[1]: print(f'  по словам: {f} {k[1]}')
# what the sections left out would have given: put in by mend.mjs, so it is not forgotten when the release is put together again
now=tempfile.mkdtemp(); subprocess.run(f'git -C "{R}" archive origin/main kapli-3d | tar x -C "{now}"',shell=True)
r=subprocess.run(['node',os.path.join(os.path.dirname(os.path.abspath(__file__)),'mend.mjs'),OUT,now+'/kapli-3d'],capture_output=True,text=True); print((r.stdout+r.stderr).strip())
