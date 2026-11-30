"""Bounded public-demo observation. All writes intercepted before navigation."""
import hashlib,json,re
from pathlib import Path
from collections import Counter
from urllib.parse import urlsplit,parse_qs
from playwright.sync_api import sync_playwright

ROOT=Path(__file__).parent
BASE='https://theme-dawn-demo.myshopify.com'
PINNED='aac169636e4bea2fe681b2263bc83126c816976cb434a8409a0b3c3dc1b4dd7f'
counts=Counter(); case=None; hits=0; errors=[]; sources=[]
def sanitized(u):
    p=urlsplit(u);return p.hostname+p.path
def classify(message):
    if 'Failed to fetch' in message:return 'TypeError: Failed to fetch'
    if any(t in message for t in ['Unexpected token','not valid JSON','JSON.parse']):return 'JSON parsing error'
    if 'ERR_FAILED' in message:return 'Resource error: ERR_FAILED'
    return 'Other browser error (message omitted)'
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path='/usr/local/bin/google-chrome',headless=True,args=['--no-sandbox','--disable-background-networking'])
    context=browser.new_context(service_workers='block',viewport={'width':1280,'height':900})
    def intercept(route):
        global hits
        req=route.request;u=urlsplit(req.url);path=u.path
        key=(u.hostname,path,req.method)
        if req.method not in ['GET','HEAD']:
            if req.method=='POST' and u.hostname=='theme-dawn-demo.myshopify.com' and re.search(r'/cart/add(?:\.js)?$',path) and case:
                hits+=1;counts[('cart_intercept_'+case,*key)]+=1
                if case=='network':route.abort('failed')
                else:route.fulfill(status=200,content_type='application/json',body='not-json')
            else:
                counts[('blocked_non_read',*key)]+=1;route.abort('blockedbyclient')
            return
        if re.search(r'/(?:checkout|checkouts|account|cart/(?:add|change|update|clear))(?:/|\.|$)',path):
            counts[('blocked_sensitive_path',*key)]+=1;route.abort('blockedbyclient');return
        counts[('forwarded_read',*key)]+=1;route.continue_()
    context.route('**/*',intercept)
    page=context.new_page()
    page.on('console',lambda msg:errors.append(classify(msg.text)) if msg.type=='error' else None)
    page.on('pageerror',lambda error:errors.append(classify(str(error))))
    def capture(response):
        u=urlsplit(response.url)
        if u.path.endswith('/product-form.js') and response.status==200:
            data=response.body();digest=hashlib.sha256(data).hexdigest()
            if not any(s['sha256']==digest for s in sources):
                (ROOT/'public-demo-product-form.js').write_bytes(data)
                sources.append({'host_path':sanitized(response.url),'public_asset_version':parse_qs(u.query).get('v',[]),'sha256':digest,'matches_pinned':digest==PINNED,'bytes':len(data)})
    page.on('response',capture)
    response=page.goto(BASE+'/',wait_until='domcontentloaded',timeout=45000)
    if response.status in [401,403,429] or '/password' in page.url:raise RuntimeError('STOP: demo access restriction')
    product=page.locator('.card-wrapper').evaluate_all("cards=>{const card=cards.find(c=>/Helix/i.test(c.innerText)&&!/sold out/i.test(c.innerText));return card?.querySelector('a[href*=\"/products/\"]')?.href}")
    if not product:raise RuntimeError('STOP: no Helix homepage card without sold-out label')
    product=urlsplit(product)._replace(query='',fragment='').geturl()
    (ROOT/'product-path.txt').write_text(sanitized(product))
    results=[]
    for mode in ['network','invalid_json']:
        case=None;hits=0;errors.clear()
        response=page.goto(product,wait_until='domcontentloaded',timeout=45000)
        if response.status in [401,403,429] or '/password' in page.url:raise RuntimeError('STOP: product access restriction')
        page.wait_for_function("typeof customElements.get('product-form')==='function'",timeout=20000)
        form=page.locator('product-form').filter(has=page.locator('button[name="add"]')).first
        button=form.locator('button[name="add"]')
        button.wait_for(state='visible',timeout=20000)
        try:
            page.wait_for_function("b=>!b.disabled&&b.getAttribute('aria-disabled')!=='true'",arg=button.element_handle(),timeout=20000)
        except Exception:
            blocked={'status':'stopped_before_cart_click','product':sanitized(product),'button_text':button.inner_text(),'button_disabled':not button.is_enabled(),'source':sources,'cart_add_interceptions':hits,'requests':[{'action':a,'host':h,'path':path,'method':m,'count':n} for (a,h,path,m),n in counts.items()]}
            (ROOT/'results.json').write_text(json.dumps(blocked,indent=2))
            print(json.dumps({k:v for k,v in blocked.items() if k!='requests'}));context.close();browser.close()
            raise SystemExit(2)
        def snapshot():
            return form.evaluate("el=>{const w=el.querySelector('.product-form__error-message-wrapper'),m=el.querySelector('.product-form__error-message'),b=el.querySelector('[type=submit]'),s=el.querySelector('.loading__spinner');return {hideErrors:el.hideErrors,wrapperExists:!!w,wrapperHiddenAttribute:w?.hasAttribute('hidden'),wrapperVisible:!!w&&w.getClientRects().length>0&&getComputedStyle(w).display!=='none'&&getComputedStyle(w).visibility!=='hidden',message:m?.textContent.trim(),buttonDisabled:b.disabled,buttonAriaDisabled:b.getAttribute('aria-disabled'),buttonLoading:b.classList.contains('loading'),spinnerHidden:s?.classList.contains('hidden'),standardEventsAvailable:!!window.StandardEvents}}")
        before=snapshot();start_errors=len(errors);case=mode
        button.click(timeout=10000)
        page.wait_for_function("el=>!el.querySelector('[type=submit]').classList.contains('loading')&&el.querySelector('.loading__spinner').classList.contains('hidden')",arg=form.element_handle(),timeout=15000)
        if hits!=1:raise RuntimeError('STOP: expected exactly one intercepted cart add')
        # The catch/finally chain is settled; verify state across two rendering frames.
        page.evaluate('()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))')
        after=snapshot();case=None
        results.append({'case':mode,'cart_add_interceptions':hits,'before':before,'after':after,'browser_error_classes':dict(Counter(errors[start_errors:]))})
    report={'product':sanitized(product),'browser':browser.version,'source':sources,'results':results,'requests':[{'action':a,'host':h,'path':path,'method':m,'count':n} for (a,h,path,m),n in counts.items()],'forwarded_non_get_head':sum(n for (a,h,path,m),n in counts.items() if a=='forwarded_read' and m not in ['GET','HEAD']),'limitations':['One public demo product; two locally intercepted failures; no cart writes forwarded.','Other non-GET/HEAD traffic blocked; this can affect analytics/optional integrations.','No real server failure, accepted cart mutation, checkout, payment, assistive technology or mobile validation.']}
    (ROOT/'results.json').write_text(json.dumps(report,indent=2))
    print(json.dumps({k:v for k,v in report.items() if k!='requests'},indent=2))
    print('Sanitized request log saved; total intercepted/routed requests:',sum(counts.values()))
    context.close();browser.close()
