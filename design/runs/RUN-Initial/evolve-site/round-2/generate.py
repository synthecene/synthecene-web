# Builds web/logo-preview/index.html: 4 site-look variants, each with Home / Products / synthdeck pages, in tabs.
import json, pathlib
out = pathlib.Path(__file__).resolve().parents[5] / 'web' / 'logo-preview' / 'index.html'

LOGO = '/public/icon-512.png'; LOGO_S = '/public/icon-64.png'
TAG = 'AI accelerating good for the planet'
CARDS = [('synth', 'A coding harness that enables humans to bring their taste and expertise to swarms of SoTA agents.', None),
         ('synthdeck', 'A human-centered portal for working with your agent swarms.', '/products/synthdeck'),
         ('Synthecene services', 'A collection of services and tools that agents can use to build and collaborate at the speed of light while being safe and human centered by design.', None)]
SD_P = 'synthdeck is the web console where people drive swarms of synth sessions. Agents bring structured questions to you, and you decide: design interviews, side-by-side comparisons of alternatives, reviews of design documents, and approvals.'
SD_L = ['Structured interaction with agents: interview questions, comparison reviews, decisions and approvals.', 'Project management: roadmap planning, bug reporting and management, plans and lifecycles of agent sessions.', 'Monitoring of every agent session, with chat and review of the code agents write.', 'One place to follow trajectories, decision ledgers and the data that agents write.']
FORM = '<form class="wl" onsubmit="return false"><h2>Join the waitlist</h2><div class="row"><label class="fld"><span>Email</span><input type="email" autocomplete="email"></label><button>Join the waitlist</button></div><p class="priv">We store your email, the time and the page you signed up from, only to tell you when Synthecene products are ready. Write to info@synthecene.ai to be removed.</p></form>'

def nav(v, cur):
    links = ''.join(f'<a class="{"on" if cur==n else ""}">{n}</a>' for n in ['About', 'Products', 'Contact'])
    return f'<header class="nav"><a class="brand"><img src="{LOGO_S}" width="28" height="28" alt=""><span>Synthecene</span></a><nav>{links}</nav></header>'

def cards(v):
    h = ''
    for t, d, l in CARDS:
        h += f'<article class="card"><h3>{t}</h3><p>{d}</p>' + (f'<a class="more">Learn more</a>' if l else '') + '</article>'
    return f'<div class="cards">{h}</div>'

def page_home(v):
    band = '<div class="band"></div>' if v in 'efg' else ''
    big = {'e': 300, 'f': 380, 'g': 280, 'h': 300}[v]
    return f'<section class="home"><div class="stage"><img src="{LOGO}" width="{big}" height="{big}" alt=""></div><h1>Synthecene</h1><p class="tag">{TAG}</p><a class="btn">See our products</a></section>'

def page_products(v):
    body = '<p class="kick">02 — Products</p><h1>Products</h1>' + cards(v) + FORM
    return f'<div class="content">{body}</div>'

def page_sd(v):
    ul = ''.join(f'<li>{x}</li>' for x in SD_L)
    return f'<div class="content"><p class="kick">03 — synthdeck</p><h1>synthdeck</h1><p class="lead">A human-centered portal for working with your agent swarms.</p><p>{SD_P}</p><h2>What it does</h2><ul>{ul}</ul>{FORM}</div>'

BASE = '''
.V *{box-sizing:border-box}
.V{background:#fff;color:#1f1f1f;font:16px/1.55 Inter,system-ui,-apple-system,Roboto,sans-serif;min-height:640px}
.V h1{font-size:2rem;line-height:1.2;font-weight:600;margin:0 0 1rem}.V h2{font-size:1.2rem;margin:2rem 0 .5rem}.V h3{margin:0 0 .4rem;font-size:1.1rem}
.V p{margin:0 0 1rem}.V a{cursor:pointer}
.V .nav{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:.5rem 1.5rem;padding:.6rem 1.5rem;min-height:64px;border-bottom:1px solid #d9d9d9}
.V .brand{display:inline-flex;align-items:center;gap:.6rem;font-weight:600;font-size:1.1rem}
.V nav{display:flex;gap:1.5rem}.V nav a{color:#595959}.V nav a.on{color:#1f1f1f;font-weight:600}
.V .content{max-width:720px;margin:0 auto;padding:2.5rem 1.5rem 4rem}
.V .home{min-height:560px;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:1.5rem}
.V .tag{font-size:1.25rem;color:#595959}.V .priv{font-size:.85rem;color:#595959}
.V .cards{display:grid;gap:1rem}.V .card{border:1px solid #d9d9d9;padding:1rem 1.25rem}.V .card p{margin:0 0 .5rem;color:#595959}
.V .wl{margin-top:2.5rem}.V .wl h2{margin-top:0}.V .row{display:flex;gap:.75rem;flex-wrap:wrap;align-items:flex-end}
.V .fld{flex:1 1 240px;display:flex;flex-direction:column;font-size:.85rem;color:#595959;gap:.25rem}
.V .fld input{height:48px;border:1px solid #595959;padding:0 .75rem;font:inherit;color:#1f1f1f}
.V button{height:48px;border:0;background:#1f1f1f;color:#fff;padding:0 1.5rem;font:600 1rem Inter,system-ui}
.V .lead{font-size:1.2rem;color:#595959}.V li{margin-bottom:.5rem}.V ul{padding-left:1.25rem}
.V .lnk,.V .more{text-decoration:underline;text-underline-offset:3px}
'''
CSS = {
'e': '''.V .nav{border-bottom:0;position:relative}.V .nav:after{content:"";position:absolute;left:0;right:0;bottom:0;height:4px;background:linear-gradient(90deg,#d9a03a 0 34%,#3f9a63 34% 67%,#1f8a9a 67%)}
.V .stage{background:radial-gradient(closest-side,#eaf5f4,#fff);padding:1.5rem;margin-bottom:.5rem}.V .btn{display:inline-block;background:#1f1f1f;color:#fff;padding:.8rem 1.75rem;font-weight:600;margin-top:.5rem}
.V h1,.V h2,.V h3{font-family:ui-serif,Georgia,'Times New Roman',serif;font-weight:500}.V h1{font-size:2.6rem;letter-spacing:-.01em}.V .home h1{font-size:2.4rem}
.V .kick{font-size:.8rem;letter-spacing:.14em;text-transform:uppercase;color:#a8741a;margin-bottom:1rem}.V nav a{text-transform:uppercase;font-size:.78rem;letter-spacing:.1em}
.V .card{border:0;border-top:1px solid #1f1f1f;padding:1rem 0}.V button{background:#1f1f1f}.V .lnk,.V .more{text-decoration-color:#a8741a;text-decoration-thickness:2px}''',
'f': '''.V .nav{border-bottom:0;position:relative}.V .nav:after{content:"";position:absolute;left:0;right:0;bottom:0;height:8px;background:linear-gradient(90deg,#d9a03a 0 34%,#3f9a63 34% 67%,#1f8a9a 67%)}
.V .stage{padding:1rem;margin-bottom:.5rem}.V .btn{display:inline-block;background:#1f8a9a;color:#fff;padding:.8rem 1.75rem;font-weight:600;margin-top:.5rem}.V h1{font-size:2.2rem}
.V .kick{font-size:.8rem;letter-spacing:.14em;text-transform:uppercase;color:#1a6f7c;margin-bottom:1rem}
.V .card{border:0;border-top:4px solid #3f9a63;background:#f6f8f8;padding:1rem 1.25rem}.V .card:nth-child(1){border-top-color:#d9a03a}.V .card:nth-child(3){border-top-color:#1f8a9a}
.V button{background:#1f8a9a}.V .more{color:#1a6f7c}.V h2{border-bottom:2px solid #d9a03a;display:inline-block;padding-bottom:.2rem}''',
'g': '''.V .nav{border-bottom:1px solid #1f1f1f;position:relative}.V .nav:after{content:"";position:absolute;left:0;right:0;bottom:-3px;height:2px;background:linear-gradient(90deg,#d9a03a 0 34%,#3f9a63 34% 67%,#1f8a9a 67%)}
.V .btn{display:inline-block;border:1px solid #1f1f1f;color:#1f1f1f;padding:.7rem 1.6rem;margin-top:.5rem}.V .btn:hover{background:#1f1f1f;color:#fff}
.V h1,.V h2,.V h3{font-family:ui-serif,Georgia,serif;font-weight:500}.V .home h1{font-size:2.4rem}.V .kick{font-size:.8rem;letter-spacing:.14em;text-transform:uppercase;color:#595959;margin-bottom:1rem}
.V .card{border:0;border-top:1px solid #1f1f1f;padding:1rem 0}.V button{background:#fff;color:#1f1f1f;border:1px solid #1f1f1f}.V .lnk,.V .more{color:#1f1f1f}''',
'h': '''.V{background-image:url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='600' height='400'><g fill='none' stroke='%23d9d9d9' stroke-width='1'><path d='M-20 320C80 260 160 340 260 290S430 200 520 250 640 300 640 300'/><path d='M-20 290C80 230 160 310 260 260S430 170 520 220 640 270 640 270'/><path d='M-20 260C80 200 160 280 260 230S430 140 520 190 640 240 640 240'/><path d='M-20 230C80 170 160 250 260 200S430 110 520 160 640 210 640 210'/><path d='M-20 200C80 140 160 220 260 170S430 80 520 130 640 180 640 180'/></g></svg>");background-size:cover;background-position:bottom}
.V .nav{background:#fff;border-bottom:1px solid #1f1f1f}.V h1,.V h2,.V h3{font-family:ui-serif,Georgia,serif;font-weight:500}.V .home h1{font-size:2.4rem}
.V .btn{display:inline-block;background:#1f8a9a;color:#fff;padding:.8rem 1.75rem;font-weight:600;margin-top:.5rem}.V .kick{font-size:.8rem;letter-spacing:.14em;text-transform:uppercase;color:#1a6f7c;margin-bottom:1rem}
.V .card{border:0;border-top:1px solid #1f1f1f;padding:1rem 0;background:rgba(255,255,255,.85)}.V .content{background:rgba(255,255,255,.9)}.V button{background:#1f8a9a}.V .more{color:#1a6f7c}''',
}
CSS = {k: v.replace('.V ', f'.v-{k} ').replace('.V{', f'.v-{k}{{') for k, v in CSS.items()}
NAMES = {'e': ('Crossover', 'Round 1 C home (logo hero, colour band) with B products (serif headings, numbered kickers, rules). Everything square.'),
         'f': ('Louder', 'Push: a thicker colour band, a bigger logo, no serif; teal buttons and coloured card tops, all square edges.'),
         'g': ('Hairline', 'Simplify: colour shrinks to a 2px band under a black rule; outlined square button; serif headings. Nearly gray.'),
         'h': ('Contours', 'Wildcard: faint topographic contour lines behind the page, echoing the logo terrain; serif headings, teal square buttons.')}
PAGES = [('Home', page_home), ('Products', page_products), ('synthdeck', page_sd)]
html = ['<!doctype html><meta charset=utf-8><title>Site look · round 2</title><meta name=viewport content="width=device-width,initial-scale=1">',
 '<style>body{margin:0;font:14px system-ui;background:#eee}.top{background:#222;color:#fff;padding:.6rem 1rem;display:flex;gap:.5rem;flex-wrap:wrap;align-items:center}.top b{margin-right:1rem}',
 '.tab{background:#444;color:#fff;border:0;padding:.5rem 1rem;border-radius:4px;cursor:pointer}.tab.on{background:#fff;color:#000}.sub{background:#ddd;padding:.4rem 1rem;display:flex;gap:.5rem;align-items:center}.sub .tab{background:#bbb;color:#000}.sub .tab.on{background:#fff}.sub span{margin-left:1rem;color:#444}.frame{max-width:1100px;margin:1rem auto;box-shadow:0 2px 12px rgba(0,0,0,.2)}.hide{display:none}',
 BASE, *CSS.values(), '</style>',
 '<div class=top><b>Site look · round 2</b>' + ''.join(f'<button class="tab{" on" if k=="e" else ""}" data-v="{k}">{k.upper()} · {NAMES[k][0]}</button>' for k in 'efgh') + '</div>',
 '<div class=sub>' + ''.join(f'<button class="tab{" on" if i==0 else ""}" data-p="{i}">{n}</button>' for i, (n, _) in enumerate(PAGES)) + '<span id=desc></span></div><div class=frame>']
for k in 'efgh':
    for i, (n, fn) in enumerate(PAGES):
        cur = 'Products' if i else ''
        html.append(f'<div class="V v-{k} pg hide" data-v="{k}" data-p="{i}">{nav(k, cur)}<main>{fn(k)}</main></div>')
html.append('</div><script>const D=' + json.dumps({k: NAMES[k][1] for k in NAMES}) + ';let v="e",p=0;function show(){document.querySelectorAll(".pg").forEach(e=>e.classList.toggle("hide",!(e.dataset.v==v&&e.dataset.p==p)));document.querySelectorAll("[data-v].tab").forEach(e=>e.classList.toggle("on",e.dataset.v==v));document.querySelectorAll("[data-p].tab").forEach(e=>e.classList.toggle("on",e.dataset.p==p));document.getElementById("desc").textContent=D[v]}document.querySelectorAll("[data-v].tab").forEach(e=>e.onclick=()=>{v=e.dataset.v;show()});document.querySelectorAll("[data-p].tab").forEach(e=>e.onclick=()=>{p=+e.dataset.p;show()});show()</script>')
out.write_text('\n'.join(html))
(out.parent.parent.parent / 'design/runs/RUN-Initial/evolve-site/round-2/meta.json').write_text(json.dumps({'round': 2, 'n': 4, 'bred_from': 'round 1: C home, B products; drop rounded widgets', 'variants': {k: {'name': NAMES[k][0], 'about': NAMES[k][1]} for k in NAMES}}, indent=2))
print('wrote', out)
