import json,sys
fn,ids=sys.argv[1],set(sys.argv[2:])
for e in json.load(open('/private/tmp/claude-501/s/026722924481/scratchpad/triage/k2.json')):
    c=e['c']
    if c['fn']!=fn or (ids and c['id'].split('#')[1] not in ids):continue
    print(c['id'],json.dumps(c['args']),c['quirks'],[k for k in c if k not in('frames',)])
    print('  ',json.dumps(c['frames'])[:2200])
    for s in ('now','r'):
        for st,v in e[s].items():
            f=v.get('fields') or {}
            print('  ',s,st,v.get('error',''),v.get('warnings',''),{k:x for k,x in list(f.items())[:int(40)]} if st!='curves' else {k:x for k,x in list(f.items())[:0]})
