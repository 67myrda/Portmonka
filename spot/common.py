import os, re
FS='/home/claude/spot/node_modules/@fontsource'
def font_css():
    out=[]
    for pkg,ws in [('unbounded',[400,600,800]),('manrope',[400,500,600,700]),('jetbrains-mono',[400,600])]:
        for w in ws:
            css=open(f'{FS}/{pkg}/{w}.css',encoding='utf-8').read()
            css=css.replace('./files/',f'https://fonts.gstatic.com/fs/{pkg}/files/')
            out.append(css)
    return '\n'.join(out)
FCSS=font_css()
async def setup_routes(ctx):
    async def g(route):
        await route.fulfill(status=200, content_type='text/css', body=FCSS)
    async def f(route):
        u=route.request.url; m=re.search(r'/fs/([^/]+)/files/(.+)$',u)
        p=f'{FS}/{m.group(1)}/files/{m.group(2)}'
        await route.fulfill(status=200, content_type='font/woff2', body=open(p,'rb').read())
    await ctx.route('https://fonts.googleapis.com/**', g)
    await ctx.route('https://fonts.gstatic.com/**', f)
    await ctx.route(re.compile(r'https://(accounts\.google|www\.gstatic|apis\.google|firebase|.*googleapis).*'), lambda r: r.abort())
