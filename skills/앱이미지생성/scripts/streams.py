"""작업 목록을 N 줄기로 나눠 동시에 돌린다(기본 3 — 덤보 드랍에서 문제없던 수).
사용: python3 streams.py jobs.tsv [줄기 수] [참고그림 ...]
jobs.tsv 한 줄: <프롬프트 파일>\t<출력 폴더>[\t그 작업만의 참고그림 ...] (뒤에 공통 참고그림이 붙는다)
각 줄기의 진행은 <jobs.tsv 폴더>/stream_<k>.out 에 쌓인다. 모두 끝나야 돌아온다."""
import subprocess, sys, os
here = os.path.dirname(os.path.abspath(__file__))
jobs = [l.rstrip('\n').split('\t') for l in open(sys.argv[1]) if l.strip()]
n = int(sys.argv[2]) if len(sys.argv) > 2 else 3
refs = sys.argv[3:]
base = os.path.dirname(os.path.abspath(sys.argv[1]))
procs = []
for k in range(n):
    mine = jobs[k::n]
    if not mine: continue
    script = '\n'.join(
        'bash ' + ' '.join(f'"{a}"' for a in [f'{here}/gen.sh', p, o, *own, *refs])
        for p, o, *own in mine)
    out = open(f'{base}/stream_{k}.out', 'w')
    procs.append(subprocess.Popen(['bash', '-c', script], stdout=out, stderr=out))
for p in procs: p.wait()
print(f'{len(jobs)}개 작업 끝 — {base}/stream_*.out')
