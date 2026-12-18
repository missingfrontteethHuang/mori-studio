"""Run against an active Mori URL, no model charges. Requires Chrome and Playwright."""
import sys
from pathlib import Path
from zipfile import ZipFile
from playwright.sync_api import sync_playwright, expect

base = sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:3221/'
out=Path('test-results')
out.mkdir(exist_ok=True)
with sync_playwright() as pw:
    browser=pw.chromium.launch(channel='chrome',headless=True)
    for width,height in [(1440,980),(390,844)]:
        page=browser.new_page(viewport=dict(width=width,height=height),locale='zh-CN')
        page.set_default_timeout(12000)
        posts=[]
        page.on('request',lambda r:posts.append(r.url) if r.method=='POST' else None)
        page.on('pageerror',lambda e: print('Page error',e.message[:140]))
        page.goto(base,wait_until='networkidle',timeout=85000)
        def btn(text): return page.get_by_role('button',name=text,exact=True)
        page.get_by_role('button',name='体验 React 编辑',exact=False).click()
        frame=page.frame_locator('.viewport iframe:visible')
        heading=frame.locator('h2').first
        try:
            expect(heading).to_have_text('大理漫游记',timeout=24000)
            expect(frame.locator('body')).to_contain_text('3,680.00')
            page.screenshot(path=out/f'react-{width}.png')
            btn('修改文字').click()
            heading.click()
            edit=frame.get_by_role('textbox',name='修改文字')
            expect(edit).to_be_focused()
            edit.fill('周末旅行')
            edit.press('Escape')
            expect(heading).to_have_text('大理漫游记')
            btn('修改文字').click()
            heading.click()
            edit.fill('周末旅行')
            edit.press('Enter')
            expect(heading).to_have_text('周末旅行')
            expect(page.locator('.status')).to_contain_text('V2 · 11 条记录')
            btn('编辑组件').click()
            heading.click()
            page.get_by_role('spinbutton',name='字号').fill('28')
            btn('文字颜色 #4E60D5').click()
            expect(heading).to_have_css('font-size','28px')
            expect(heading).to_have_css('color','rgb(78, 96, 213)')
            page.screenshot(path=out/f'style-{width}.png')
            btn('应用').click()
            expect(page.locator('.status')).to_contain_text('V3 · 11 条记录')
            page.reload(wait_until='networkidle')
            expect(heading).to_have_text('周末旅行')
            expect(heading).to_have_css('font-size','28px')
            btn('对比').click()
            expect(page.locator('.changes h3')).to_have_text(['src/App.css'])
            btn('代码').click()
            expect(page.locator('.source code')).to_contain_text('周末旅行')
            btn('package.json').click()
            expect(page.locator('.source code')).to_contain_text('vite build')
            btn('预览').click()
            if width>700:
                with page.expect_download() as item:
                    btn('导出应用').click()
                file=out/'Mori-React.zip'
                item.value.save_as(file)
                with ZipFile(file) as zip:
                    assert zip.testzip() is None
                    assert '周末旅行' in zip.read('src/App.tsx').decode()
                    assert '28px !important' in zip.read('src/App.css').decode()
                    assert '洱海边的晚餐' not in zip.read('src/App.tsx').decode()
                page.locator('.version').first.click()
                expect(heading).to_have_text('大理漫游记')
                page.locator('.version').last.click()
                expect(heading).to_have_text('周末旅行')
                expect(frame.locator('body')).to_contain_text('3,680.00')
            assert not posts
            print('PASS',width,'inline edit, preview, CSS, versions, code, records, no POST')
        except Exception:
            print(page.locator('body').aria_snapshot()[-950:])
            page.screenshot(path=out/f'fail-{width}.png')
            raise
        finally:
            page.close()
    browser.close()
