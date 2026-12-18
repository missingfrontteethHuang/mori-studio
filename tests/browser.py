"""Run against scripts/verify-stream.mjs only. Requires Playwright and Chrome."""
import json
import re
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from tempfile import TemporaryDirectory
from threading import Thread
from zipfile import ZipFile

from playwright.sync_api import expect, sync_playwright


BASE = 'http://127.0.0.1:3221/'
OUT = Path('test-results')
DESKTOP = {'width': 1440, 'height': 960}
PHONE = {'width': 390, 'height': 844}


def button(root, text):
    return root.get_by_role('button', name=text, exact=True)


def visit(page):
    page.goto(BASE, wait_until='networkidle')
    expect(button(page, 'mock-stream-test')).to_be_visible()


def expense(frame, names, price):
    frame.get_by_label('成员姓名').fill(names)
    button(frame, '添加').click()
    expect(frame.locator('#people li')).to_have_count(len(names.split('、')))
    frame.get_by_label('项目').fill('晚餐')
    frame.get_by_label('金额（元）').fill(price)
    button(frame, '记一笔').click()
    expect(frame.locator('#total')).to_have_text('¥' + price + '.00')


def travel(page):
    visit(page)
    button(page, 'mock-stream-test').click()
    page.get_by_role('button', name='本地规则').click()
    page.screenshot(path=OUT / 'home.png')
    button(page, '旅行分账').click()
    button(page, '开始生成').click()
    frame = page.frame_locator('iframe:visible')
    expense(frame, '小林、小齐、小雨', '100')
    expect(frame.locator('#people li').first).to_contain_text('分摊 ¥33.34')
    expect(page.locator('.status')).to_contain_text('V1 · 4 条记录')

    page.set_viewport_size(PHONE)
    expect(frame.locator('.compose')).to_have_css('display', 'grid')
    expect(frame.locator('.compose')).to_have_css(
        'grid-template-columns', re.compile(r'^[0-9.]+px [0-9.]+px$'))
    assert frame.locator('body').evaluate('el => el.scrollWidth <= el.clientWidth')
    button(page, '编辑组件').click()
    button(page, '对话').click()  # Leaving selection mode must re-enable submission.
    prompt = page.get_by_label('描述修改需求')
    prompt.fill('显示结算建议，列出谁该转给谁')
    expect(button(page, '提交修改')).to_be_enabled()
    button(page, '提交修改').click()
    expect(frame.locator('#transfers .value')).to_have_text(['¥33.33', '¥33.33'])
    expect(frame.locator('#transfers li').first).to_contain_text('小齐→小林')
    button(frame, '标记结清 小齐 转给 小林').click()
    expect(frame.locator('#transfers li')).to_have_count(1)
    button(frame, '撤销结清 小齐 → 小林').click()
    expect(frame.locator('#transfers li')).to_have_count(2)
    button(page, '编辑组件').click()
    heading = frame.get_by_role('heading', name='结算建议')
    heading.click()
    button(page, '在对话中修改').click()
    expect(page.get_by_text('已选择 h2')).to_be_visible()
    prompt.fill('文字改成深蓝色，字号 22px，加粗')
    button(page, '提交修改').click()
    expect(heading).to_have_css('color', 'rgb(25, 56, 120)')
    expect(heading).to_have_css('font-size', '22px')
    expect(page.locator('.status')).to_contain_text('V3 · 4 条记录')
    page.screenshot(path=OUT / 'phone.png')
    button(page, '对比').click()
    expect(page.locator('.changes h3')).to_have_text(['app.css'])
    expect(page.locator('.changes')).to_contain_text('#193878')
    page.set_viewport_size(DESKTOP)
    page.reload(wait_until='networkidle')
    expect(heading).to_have_css('font-size', '22px')
    expect(frame.locator('#total')).to_have_text('¥100.00')
    page.locator('.version').first.click()
    expect(page.locator('.status')).to_contain_text('V1 · 4 条记录')
    expect(heading).to_have_count(0)
    page.locator('.version').last.click()
    expect(page.locator('.status')).to_contain_text('V3 · 4 条记录')
    expect(frame.locator('#total')).to_have_text('¥100.00')
    page.screenshot(path=OUT / 'workspace.png')
    with page.expect_download() as downloaded:
        button(page, '导出应用').click()
    archive = OUT / 'Mori-travel.zip'
    downloaded.value.save_as(archive)
    print('PASS · 分账、手机端点选与退出、结清与撤销、对比、刷新、切换版本、ZIP 下载')
    return archive


def standalone(page, archive):
    with TemporaryDirectory() as folder, ZipFile(archive) as files:
        assert files.testzip() is None
        assert set(files.namelist()) == {
            'README.md', 'index.html', 'snapshot.js', 'runtime.js', 'refresh.mjs',
            'src/app.html', 'src/app.css', 'src/app.js', 'src/app.json',
        }
        assert set(json.loads(files.read('src/app.json'))) == {'title', 'storageId', 'fields'}
        files.extractall(folder)
        page.goto(Path(folder, 'index.html').as_uri(), wait_until='networkidle')
        frame = page.frame_locator('iframe')
        expect(frame.locator('#total')).to_have_text('¥0.00')
        expense(frame, '甲、乙', '24')
        page.reload(wait_until='networkidle')
        expect(frame.locator('#transfers .value')).to_have_text('¥12.00')
        print('PASS · Chrome 直接打开本地文件、记账与刷新')
        handler = partial(SimpleHTTPRequestHandler, directory=folder)
        with ThreadingHTTPServer(('127.0.0.1', 0), handler) as server:
            Thread(target=server.serve_forever, daemon=True).start()
            try:
                page.goto(f'http://127.0.0.1:{server.server_port}/', wait_until='networkidle')
                frame = page.frame_locator('iframe')
                expect(frame.locator('#people-count')).to_have_text('0 人')
                expect(frame.locator('#total')).to_have_text('¥0.00')
                expense(frame, '小白、小青', '42')
                page.reload(wait_until='networkidle')
                expect(frame.locator('#total')).to_have_text('¥42.00')
                expect(frame.locator('#transfers .value')).to_have_text('¥21.00')
            finally:
                server.shutdown()
    print('PASS · 导出包独立 HTTP 运行、空数据、两人平摊与本地持久化')


def interrupted(page):
    # Keep cancellation, first-run failure and reload independent of the mock server's quota.
    calls = []
    def offline(route):
        if route.request.method != 'POST':
            return route.continue_()
        calls.append(route.request.url)
        route.fulfill(status=503, json={'message': '暂时离线'})
    page.route('**/api/generate', offline)
    page.set_viewport_size(PHONE)
    visit(page)
    page.get_by_label('描述应用需求').fill('保留我的草稿')
    button(page, '开始生成').click()
    expect(page.locator('.conversation .error')).to_contain_text('暂时离线')
    expect(page).to_have_url(re.compile(r'/#[0-9a-f-]{36}$'))
    first_url = page.url
    page.reload(wait_until='networkidle')
    expect(page.get_by_label('描述应用需求')).to_have_value('保留我的草稿')
    expect(page.locator('.conversation .error')).to_contain_text('中断')
    assert len(calls) == 1
    button(page, '开始生成').click()
    expect(page.locator('.conversation .error')).to_contain_text('暂时离线')
    expect(page).to_have_url(first_url)
    assert len(calls) == 2
    button(page, '新建项目').click()
    expect(page).to_have_url(BASE)
    page.unroute('**/api/generate', offline)
    page.set_viewport_size(DESKTOP)
    print('PASS · 手机首版失败、刷新保留需求、没有自动调用模型、重试沿用地址')


def simulated(page):
    visit(page)
    page.get_by_label('描述应用需求').fill('计数器')
    button(page, '开始生成').click()
    expect(page).to_have_url(re.compile(r'/#[0-9a-f-]{36}$'))
    parent_url = page.url
    expect(page.locator('.intro')).to_have_count(0)
    expect(page.locator('.conversation .progress pre')).to_be_visible()
    expect(page.locator('.first-preview')).to_be_visible()
    page.screenshot(path=OUT / 'generating.png')
    frame = page.frame_locator('iframe:visible')
    expect(page.locator('iframe:visible')).to_have_attribute('sandbox', 'allow-scripts')
    expect(button(frame, '加一')).to_have_attribute('type', 'submit')
    expect(page).to_have_url(parent_url)
    parent_document = page.evaluate_handle('document')
    button(frame, '加一').click()
    expect(frame.locator('#count')).to_have_text('1')
    expect(page).to_have_url(parent_url)
    assert parent_document.evaluate('original => original === document')
    parent_document.dispose()
    prompt = page.get_by_label('描述修改需求')
    prompt.fill('修复一次')
    button(page, '提交修改').click()
    expect(button(frame, '清零')).to_be_visible(timeout=14000)
    expect(frame.locator('#count')).to_have_text('1')
    expect(page.locator('.trace .failed')).to_contain_text('预览启动失败')
    expect(page.locator('.trace .usage').last).to_contain_text('输入 800 · 输出 400 tokens（含修复）')
    prompt.fill('连续失败')
    button(page, '提交修改').click()
    expect(page.locator('.error')).to_contain_text('预览运行出错', timeout=14000)
    expect(prompt).to_have_value('连续失败')
    expect(page.locator('.status')).to_contain_text('V2 · 1 条记录')
    prompt.fill('取消测试')
    button(page, '提交修改').click()
    expect(page.locator('.progress pre')).to_be_visible()
    button(page, '停止生成').click()
    expect(prompt).to_be_enabled()
    expect(page.locator('.version')).to_have_count(2)
    expect(frame.locator('#count')).to_have_text('1')
    button(frame, '清零').click()
    expect(frame.locator('#count')).to_have_text('0')
    print('PASS · 沙箱本地表单提交、父页面保持不变、模拟流式输出、自动修复、双次失败、取消、旧版本继续交互')


if __name__ == '__main__':
    OUT.mkdir(exist_ok=True)
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(channel='chrome', headless=True)
        try:
            page = browser.new_page(viewport=DESKTOP, locale='zh-CN')
            page.set_default_timeout(8500)
            config = page.request.get(BASE + 'api/generate').json()
            if config.get('model') != 'mock-stream-test':
                raise RuntimeError('请先启动独立的本地模拟服务。')
            standalone(page, travel(page))
            interrupted(page)
            simulated(page)
        finally:
            browser.close()
