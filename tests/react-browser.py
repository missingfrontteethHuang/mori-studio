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
            if width<700: btn('展开文件目录').click()
            btn('components').click()
            expect(btn('Breakdown.tsx')).not_to_be_visible()
            btn('components').click()
            btn('Breakdown.tsx').click()
            expect(page.locator('.source code')).to_contain_text('export function Breakdown')
            if width<700: btn('展开文件目录').click()
            page.get_by_role('searchbox',name='搜索文件').fill('package')
            expect(btn('Breakdown.tsx')).not_to_be_visible()
            btn('package.json').click()
            expect(page.locator('.source code')).to_contain_text('vite build')
            if width>700:
                page.get_by_role('searchbox',name='搜索文件').fill('')
                page.screenshot(path=out/'tree.png')
            btn('关闭 package.json').click()
            expect(page.locator('.source code')).to_contain_text('export function Breakdown')
            btn('预览').click()
            if width>700:
                with page.expect_download() as item:
                    btn('导出应用').click()
                file=out/'Mori-React.zip'
                item.value.save_as(file)
                with ZipFile(file) as zip:
                    assert zip.testzip() is None
                    assert '周末旅行' in zip.read('src/App.tsx').decode()
                    assert 'export function ExpenseList' in zip.read('src/components/ExpenseList.tsx').decode()
                    assert 'src/components/Settlement.tsx' in zip.namelist()
                    assert all(len(zip.read(file).splitlines())<=300 for file in zip.namelist())
                    assert '28px !important' in zip.read('src/App.css').decode()
                    assert '洱海边的晚餐' not in zip.read('src/App.tsx').decode()
                page.locator('.version').first.click()
                expect(heading).to_have_text('大理漫游记')
                page.locator('.version').last.click()
                expect(heading).to_have_text('周末旅行')
                expect(frame.locator('body')).to_contain_text('3,680.00')
                btn('修改文字').click()
                frame.get_by_role('heading',name='消费明细').click()
                edit.fill('我的账单')
                edit.press('Enter')
                expect(frame.get_by_role('heading',name='我的账单')).to_be_visible()
                btn('对比').click()
                expect(page.locator('.changes h3')).to_have_text(['src/components/ExpenseList.tsx'])
                expect(page.locator('.changes')).to_contain_text('我的账单')
            assert not posts
            print('PASS',width,'inline edit, preview, CSS, versions, code, records, no POST')
            # Public links create editable local copies. Refresh must reopen the same project.
            page.goto(base+'?example=focus',wait_until='networkidle')
            expect(frame.locator('h1')).to_have_text('今日专注')
            expect(frame.locator('.duration strong')).to_have_text('50')
            focus_url=page.url
            assert '#' in focus_url and '?example=' not in focus_url
            frame.get_by_role('button',name='完成一次').click()
            expect(frame.locator('.duration strong')).to_have_text('75')
            page.reload(wait_until='networkidle')
            assert page.url==focus_url
            expect(frame.locator('.duration strong')).to_have_text('75')
            if width>700:
                page.locator('.version').first.click()
                expect(frame.locator('.duration')).to_have_count(0)
                expect(frame.locator('.count strong')).to_have_text('3')
                page.locator('.version').last.click()
                expect(frame.locator('.duration strong')).to_have_text('75')
                btn('新建项目').click()
                page.get_by_role('button',name='体验 AI 生成示例 · 今日专注').click()
                expect(frame.locator('.duration strong')).to_have_text('50')
                assert page.url!=focus_url
                btn('新建项目').click()
                btn('使用指南').click()
                page.get_by_role('button',name='体验旧版 HTML 示例').click()
                expect(frame.locator('body')).to_contain_text('29')
            page.goto(base+'?example=trip',wait_until='networkidle')
            expect(heading).to_have_text('大理漫游记')
            assert not posts
            print('PASS',width,'example links, focus count, reload, no POST')
        except Exception:
            print(page.locator('body').aria_snapshot()[-950:])
            page.screenshot(path=out/f'fail-{width}.png')
            raise
        finally:
            page.close()
    browser.close()
