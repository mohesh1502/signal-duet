"""CI browser rehearsal with transparent, automated key presses. No user account."""
from pathlib import Path
import time
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parent
out = root / 'evidence'
out.mkdir(exist_ok=True)
errors = []

with sync_playwright() as pw:
    browser = pw.chromium.launch(channel='chrome', headless=True)
    size = {'width':1280, 'height':800}
    ctx = browser.new_context(viewport=size, record_video_dir=out / 'raw',
                              record_video_size=size, offline=True)
    p = ctx.new_page()
    p.on('pageerror', lambda err: errors.append(str(err)))
    p.goto((root / 'index.html').as_uri())
    p.add_style_tag(content='main{max-width:1030px;padding:12px 26px}h1{font-size:40px}canvas{height:296px}p,.teams,#bar,#msg{margin:8px 0}footer{display:none}.keys{margin:6px 0}button{padding:10px 18px}')
    p.evaluate("""()=>{
        const cap=document.createElement('div')
        cap.id='walkthrough'
        cap.style.cssText='position:fixed;bottom:0;left:0;right:0;background:#080817;border-top:3px solid #71f8d1;color:white;text-align:center;padding:14px;font:bold 21px system-ui;z-index:10'
        document.body.appendChild(cap)
    }""")

    def caption(message):
        p.locator('#walkthrough').evaluate('(el, text)=>el.textContent=text', message)

    caption('Signal Duet   /   Automated booth rehearsal · Two players, one keyboard, one score')
    p.wait_for_timeout(2800)
    p.keyboard.press("Space")
    started = time.monotonic()
    for beat in range(47):
        if beat == 0:
            caption('A and S play the left lanes. K and L play the right lanes.')
        elif beat == 10:
            caption('Time each tap at the white line. A perfect hit earns 100.')
        elif beat == 20:
            caption('A matched pair adds 50. Off-beat taps cost 80.')
        elif beat == 34:
            caption('The team shares the score. Watch the last few cues.')
        delay = started + 1.8 + beat * .6 - time.monotonic()
        if delay > 0:
            p.wait_for_timeout(delay * 1000)
        if beat % 4 != 1 and beat != 12:
            p.keyboard.press('as'[(beat+beat//3)%2])
        if beat % 4 != 3:
            p.keyboard.press('kl'[(beat//2)%2])
        if beat == 14:
            p.screenshot(path=out / 'play.png')
    p.wait_for_function("document.querySelector('#msg').textContent.includes('average error')",timeout=7000)
    assert int(p.locator('output').inner_text()) > 0
    caption('After 30 seconds, the team gets timing feedback and a place on the board.')
    p.wait_for_timeout(3500)
    p.locator('a[href="#scores"]').first.click()
    p.wait_for_function("document.body.classList.contains('wall')")
    assert p.locator('#leaders li').count() == 1
    caption('Today’s top five stay on this device. No names or sign-in.')
    p.wait_for_timeout(3500)
    p.screenshot(path=out / 'scores.png')
    assert p.locator('#scores').is_visible()
    p.get_by_role('link',name='Back to game').click()
    p.wait_for_function("!document.body.classList.contains('wall')")
    assert p.locator('#play').is_visible()
    p.keyboard.press('r')
    assert p.locator('output').inner_text() == '0000'
    caption('Press R for a fresh round. The next duo is ready to play.')
    p.wait_for_timeout(2600)
    video = p.video
    ctx.close()
    video.save_as(out / 'signal-duet.webm')
    browser.close()
if errors:
    raise RuntimeError(errors)
print('Complete browser round, scoreboard, return and replay passed.')

