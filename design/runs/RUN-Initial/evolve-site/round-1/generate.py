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
    if v == 'a':
        return f'<section class="home"><img src="{LOGO}" width="224" height="224" alt=""><h1>Synthecene</h1><p class="tag">{TAG}</p><p><a class="lnk">See our products</a></p></section>'
    if v == 'b':
        return f'<section class="home"><p class="kick">01 — Synthecene</p><h1>{TAG}.</h1><hr><div class="two"><p class="lede">We build systems and tools that accelerate research and development in the fields that will bring about a better world.</p><img src="{LOGO}" width="200" height="200" alt=""></div><p><a class="lnk">See our products &rarr;</a></p></section>'
    if v == 'c':
        return f'<section class="home"><div class="stage"><img src="{LOGO}" width="300" height="300" alt=""></div><h1>Synthecene</h1><p class="tag">{TAG}</p><a class="btn">See our products</a></section>'
    return f'<section class="home"><h1>AI in service of the planet.</h1><blockquote>{TAG}. Tools for people and agents to build what a better world needs, together.</blockquote><div class="mark"><img src="{LOGO}" width="96" height="96" alt=""><div><strong>Synthecene</strong><span>Founded 2026</span></div></div><a class="lnk">See our products</a></section>'

def page_products(v):
    body = '<h1>Products</h1>' + cards(v) + FORM
    if v == 'b': body = '<p class="kick">02 — Products</p>' + body
    return f'<div class="content">{body}</div>'

def page_sd(v):
    ul = ''.join(f'<li>{x}</li>' for x in SD_L)
    kick = '<p class="kick">03 — synthdeck</p>' if v == 'b' else ''
    return f'<div class="content">{kick}<h1>synthdeck</h1><p class="lead">A human-centered portal for working with your agent swarms.</p><p>{SD_P}</p><h2>What it does</h2><ul>{ul}</ul>{FORM}</div>'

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
.V .cards{display:grid;gap:1rem}.V .card{border:1px solid #d9d9d9;border-radius:12px;padding:1rem 1.25rem}.V .card p{margin:0 0 .5rem;color:#595959}
.V .wl{margin-top:2.5rem}.V .wl h2{margin-top:0}.V .row{display:flex;gap:.75rem;flex-wrap:wrap;align-items:flex-end}
.V .fld{flex:1 1 240px;display:flex;flex-direction:column;font-size:.85rem;color:#595959;gap:.25rem}
.V .fld input{height:48px;border:1px solid #595959;border-radius:6px;padding:0 .75rem;font:inherit;color:#1f1f1f}
.V button{height:48px;border:0;border-radius:24px;background:#1f1f1f;color:#fff;padding:0 1.5rem;font:600 1rem Inter,system-ui}
.V .lead{font-size:1.2rem;color:#595959}.V li{margin-bottom:.5rem}.V ul{padding-left:1.25rem}
.V .lnk,.V .more{text-decoration:underline;text-underline-offset:3px}
'''
CSS = {
'a': '''.v-a .lnk,.v-a .more{color:#17707d}.v-a .nav{border-bottom-color:#e6e6e6}.v-a button{background:#17707d}.v-a .fld input:focus{outline:2px solid #17707d}
.v-a .home img{margin-bottom:.75rem}.v-a h1{letter-spacing:-.01em}''',
'b': '''.v-b h1{font-family:ui-serif,Georgia,'Times New Roman',serif;font-weight:500;font-size:2.6rem;letter-spacing:-.01em}.v-b .home{align-items:flex-start;text-align:left;max-width:860px;margin:0 auto;justify-content:flex-start;padding-top:4rem}
.v-b .kick{font-size:.8rem;letter-spacing:.14em;text-transform:uppercase;color:#a8741a;margin-bottom:1rem}.v-b hr{border:0;border-top:1px solid #1f1f1f;width:100%;margin:1.5rem 0}
.v-b .two{display:flex;gap:2rem;align-items:center;justify-content:space-between}.v-b .lede{font-size:1.3rem;max-width:30ch;color:#333}
.v-b .lnk{color:#1f1f1f;text-decoration-color:#a8741a;text-decoration-thickness:2px}.v-b .nav{border-bottom:1px solid #1f1f1f}.v-b nav a{text-transform:uppercase;font-size:.78rem;letter-spacing:.1em}
.v-b .card{border:0;border-top:1px solid #1f1f1f;border-radius:0;padding:1rem 0}.v-b button{border-radius:0;background:#1f1f1f}.v-b .fld input{border-radius:0}.v-b h2,.v-b h3{font-family:ui-serif,Georgia,serif;font-weight:500}''',
'c': '''.v-c .nav{border-bottom:0;position:relative}.v-c .nav:after{content:"";position:absolute;left:0;right:0;bottom:0;height:4px;background:linear-gradient(90deg,#d9a03a 0 34%,#3f9a63 34% 67%,#1f8a9a 67%)}
.v-c .stage{background:radial-gradient(closest-side,#eaf5f4,#fff);border-radius:50%;padding:1.5rem;margin-bottom:.5rem}.v-c .btn{display:inline-block;background:#1f8a9a;color:#fff;border-radius:999px;padding:.75rem 1.75rem;font-weight:600;margin-top:.5rem}
.v-c .card{border:0;box-shadow:0 1px 3px rgba(0,0,0,.14);border-top:4px solid #3f9a63}.v-c .card:nth-child(1){border-top-color:#d9a03a}.v-c .card:nth-child(3){border-top-color:#1f8a9a}.v-c .more{color:#1a6f7c}.v-c button{background:#1f8a9a;border-radius:999px}''',
'd': '''.v-d .nav{border-bottom:0;padding:1rem 2rem}.v-d .home{align-items:flex-start;text-align:left;max-width:900px;margin:0 auto;justify-content:center}.v-d h1{font-size:3.4rem;line-height:1.05;font-weight:600;max-width:12ch;letter-spacing:-.03em}
.v-d blockquote{margin:0 0 2rem;padding-left:1.25rem;border-left:3px solid #3f9a63;font-size:1.25rem;color:#444;max-width:34ch}.v-d .mark{display:flex;gap:1rem;align-items:center;margin-bottom:2rem}.v-d .mark span{display:block;color:#595959;font-size:.9rem}
.v-d .lnk{color:#1f1f1f;font-weight:600}.v-d .card{border:0;border-bottom:1px solid #d9d9d9;border-radius:0;padding:1.25rem 0;background:none}.v-d .card h3{font-size:1.4rem}.v-d button{border-radius:4px;background:#1c5f3a}.v-d .fld input{border-radius:4px}''',
}
NAMES = {'a': ('Quiet', 'Text first, white, one teal accent for links and the button. Closest to what you have now.'),
         'b': ('Editorial', 'Numbered sections, serif headings, gold rules, left-aligned. Calm and deliberate.'),
         'c': ('Landscape', 'The logo is the hero; its gold, green and teal become a top band, card edges and buttons.'),
         'd': ('Statement', 'Big left-aligned headline and a quote, product list as rows, deep green accent.')}
PAGES = [('Home', page_home), ('Products', page_products), ('synthdeck', page_sd)]
html = ['<!doctype html><meta charset=utf-8><title>Site look · round 1</title><meta name=viewport content="width=device-width,initial-scale=1">',
 '<style>body{margin:0;font:14px system-ui;background:#eee}.top{background:#222;color:#fff;padding:.6rem 1rem;display:flex;gap:.5rem;flex-wrap:wrap;align-items:center}.top b{margin-right:1rem}',
 '.tab{background:#444;color:#fff;border:0;padding:.5rem 1rem;border-radius:4px;cursor:pointer}.tab.on{background:#fff;color:#000}.sub{background:#ddd;padding:.4rem 1rem;display:flex;gap:.5rem;align-items:center}.sub .tab{background:#bbb;color:#000}.sub .tab.on{background:#fff}.sub span{margin-left:1rem;color:#444}.frame{max-width:1100px;margin:1rem auto;box-shadow:0 2px 12px rgba(0,0,0,.2)}.hide{display:none}',
 BASE, *CSS.values(), '</style>',
 '<div class=top><b>Site look · round 1</b>' + ''.join(f'<button class="tab{" on" if k=="a" else ""}" data-v="{k}">{k.upper()} · {NAMES[k][0]}</button>' for k in 'abcd') + '</div>',
 '<div class=sub>' + ''.join(f'<button class="tab{" on" if i==0 else ""}" data-p="{i}">{n}</button>' for i, (n, _) in enumerate(PAGES)) + '<span id=desc></span></div><div class=frame>']
for k in 'abcd':
    for i, (n, fn) in enumerate(PAGES):
        cur = 'Products' if i else ''
        html.append(f'<div class="V v-{k} pg hide" data-v="{k}" data-p="{i}">{nav(k, cur)}<main>{fn(k)}</main></div>')
html.append('</div><script>const D=' + json.dumps({k: NAMES[k][1] for k in NAMES}) + ';let v="a",p=0;function show(){document.querySelectorAll(".pg").forEach(e=>e.classList.toggle("hide",!(e.dataset.v==v&&e.dataset.p==p)));document.querySelectorAll("[data-v].tab").forEach(e=>e.classList.toggle("on",e.dataset.v==v));document.querySelectorAll("[data-p].tab").forEach(e=>e.classList.toggle("on",e.dataset.p==p));document.getElementById("desc").textContent=D[v]}document.querySelectorAll("[data-v].tab").forEach(e=>e.onclick=()=>{v=e.dataset.v;show()});document.querySelectorAll("[data-p].tab").forEach(e=>e.onclick=()=>{p=+e.dataset.p;show()});show()</script>')
out.write_text('\n'.join(html))
(out.parent.parent.parent / 'design/runs/RUN-Initial/evolve-site/round-1/meta.json').write_text(json.dumps({'round': 1, 'n': 4, 'references': ['cvoya.com', 'thinkingmachines.ai', 'discoveryloop.com'], 'variants': {k: {'name': NAMES[k][0], 'about': NAMES[k][1]} for k in NAMES}}, indent=2))
print('wrote', out)
