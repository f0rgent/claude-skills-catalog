import csv, datetime as dt, importlib.util, sys, os, tempfile
spec = importlib.util.spec_from_file_location("x_stats", os.path.join(sys.argv[1], "x_stats.py"))
m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m)
rows = [
 ["1","2026-11-29T13:25:00+00:00","WTF, Claude rewrote my tests\nmore","1,000","50","5","5","40","3"],
 ["2","2026-11-29T14:25:00+00:00","7 out of 7 times","2000","20","0","0","20",""],
 ["3","2026-11-30T13:10:00+00:00","Would you run this?","500","5","5","0","",""],
 ["4","2026-11-30T14:00:00+00:00","“quoted” hook, with comma","400","4","0","0","4","1"],
 ["5","2026-12-01T13:40:00+00:00","plain hook","","9","9","9","9","9"],
 ["6","2026-12-01T13:50:00+00:00","another plain","1000","10","0","0","10","0"],
 ["7","2026-12-02T14:05:00+00:00","third plain one","1000","30","0","0","0","0"],
 ["8","2026-12-02T15:05:00+00:00","fourth plain","1000","10","0","0","10","0"],
 ["9","2026-12-02T16:05:00+00:00","holy 3 agents?","1000","100","0","0","0","0"],
 ["10","2026-12-03T16:05:00+00:00","Is 5 enough?","100","10","0","0","0","0"],
]
d = tempfile.mkdtemp(); p = os.path.join(d,"x.csv")
with open(p,"w",newline="") as f:
    w=csv.writer(f); w.writerow("id,date,text,impressions,likes,replies,reposts,bookmarks,profile_clicks".split(",")); w.writerows(rows)
ok=0; tot=0
def check(name, cond):
    global ok, tot; tot+=1; ok+=bool(cond); print(("PASS " if cond else "FAIL ")+name)
try:
    posts = m.load_posts(p)
    check("skips zero/empty impressions", len(posts)==9 and all(str(x["id"])!="5" for x in posts))
    check("thousands sep", any(x["impressions"]==1000 and str(x["id"])=="1" for x in posts))
    check("aware datetime", posts[0]["date"].tzinfo is not None)
    check("empty -> 0", [x for x in posts if str(x["id"])=="3"][0]["bookmarks"]==0)
except Exception as e:
    print("FAIL load", e); posts=[]
try:
    check("profanity", m.hook_pattern("WTF, Claude rewrote my tests\nmore")=="profanity")
    check("profanity>number", m.hook_pattern("holy 3 agents?")=="profanity")
    check("number>question", m.hook_pattern("Is 5 enough?")=="number")
    check("question", m.hook_pattern("Would you run this?")=="question")
    check("curly quote", m.hook_pattern("“quoted” hook")=="quote")
    check("first line only", m.hook_pattern("plain\n7 things?")=="statement")
    check("f*ck", m.hook_pattern("what the F*CK is this")=="profanity")
except Exception as e: print("FAIL hook", e)
try:
    check("er", m.engagement_rate({"likes":50,"replies":5,"reposts":5,"bookmarks":40,"impressions":1000})==0.1)
    check("er round", m.engagement_rate({"likes":1,"replies":0,"reposts":0,"bookmarks":0,"impressions":3})==0.3333)
except Exception as e: print("FAIL er", e)
try:
    rep = m.pattern_report(posts, min_posts=3)
    pats=[r["pattern"] for r in rep]
    check("report min_posts", pats==["statement"] or pats==["number","statement"] or set(pats)<= {"statement","number"})
    st=[r for r in rep if r["pattern"]=="statement"][0]
    check("statement count", st["posts"]==3)
    check("statement best tie earlier", str(st["best_id"])=="7" )
    check("statement avg_er", abs(st["avg_er"]-round((0.02+0.03+0.02)/3,4))<1e-4)
    rep2 = m.pattern_report(posts, min_posts=1)
    check("sorted desc", [r["avg_er"] for r in rep2]==sorted([r["avg_er"] for r in rep2], reverse=True))
except Exception as e: print("FAIL report", e)
try:
    check("best_hour kiev", m.best_hour(posts)==18)
    check("best_hour none", m.best_hour(posts[:1])==-1)
except Exception as e: print("FAIL hour", e)
print(f"SCORE {ok}/{tot}")
