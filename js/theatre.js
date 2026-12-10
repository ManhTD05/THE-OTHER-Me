(() => {
    'use strict';
    const stage = document.getElementById('theatreStage');
    if (!stage)
        return;
    const buttons = [...stage.querySelectorAll('[data-mask-choice]')], back = document.getElementById('maskBack'), detail = document.getElementById('theatreDetail'), data = window.MASK_DATA;
    const descriptions = [
        'Bạn thường cố tỏ ra ổn, ngay cả khi đã mệt. Mạnh mẽ cũng có thể là dám thừa nhận rằng mình cần được giúp đỡ.',
        'Bạn muốn người khác cảm thấy được quan tâm. Nhưng lòng tốt không đòi hỏi bạn phải bỏ qua nhu cầu và giới hạn của mình.',
        'Bạn có thể cảm thấy mình cần làm mọi thứ thật tốt mới xứng đáng được công nhận. Giá trị của bạn không biến mất chỉ vì một thiếu sót.',
        'Bạn thường mang tiếng cười đến cho người khác. Bạn cũng có quyền buồn, im lặng và không phải làm mọi người vui mọi lúc.',
        'Bạn quen với việc tự giải quyết mọi chuyện. Đón nhận sự hỗ trợ không làm mất đi khả năng tự chủ của bạn.'
    ];
    let selected = -1, opened = false;
    const motionPref = matchMedia('(prefers-reduced-motion: reduce)'), finePointer = matchMedia('(hover:hover) and (pointer:fine)');
    function resetCamera() {
        stage.style.setProperty('--camera-x', '0px');
        stage.style.setProperty('--camera-y', '0px');
    }
    stage.addEventListener('pointermove', e => {
        if (!finePointer.matches || motionPref.matches || stage.classList.contains('has-choice') || document.body.classList.contains('ambient-paused'))
            return;
        const r = stage.getBoundingClientRect();
        stage.style.setProperty('--camera-x', `${((e.clientX - r.left) / r.width - .5) * 20}px`);
        stage.style.setProperty('--camera-y', `${((e.clientY - r.top) / r.height - .5) * 12}px`);
    }, { passive: true });
    stage.addEventListener('pointerleave', resetCamera);
    motionPref.addEventListener('change', resetCamera);
    function enter() {
        if (opened)
            return;
        opened = true;
        stage.classList.add('theatre-entered');
    }
    stage.classList.add('theatre-ready');
    detail.inert = true;
    if ('IntersectionObserver' in window) {
        const io = new IntersectionObserver(entries => {
            if (entries.some(e => e.isIntersecting)) {
                enter();
                io.disconnect();
            }
        }, { threshold: .16 });
        io.observe(stage);
    }
    else
        enter();
    // Keyboard navigation remains possible even before the entrance animation completes.
    stage.addEventListener('focusin', enter);
    function select(i) {
        const m = data[i];
        if (!m || stage.classList.contains('has-choice'))
            return;
        enter();
        selected = i;
        document.getElementById('theatreLabel').textContent = `0${i + 1} / PERSONA`;
        document.getElementById('theatreName').textContent = m.name;
        document.getElementById('theatreText').textContent = descriptions[i];
        document.getElementById('theatreQuestion').textContent = m.question;
        resetCamera();
        stage.classList.add('has-choice');
        detail.inert = false;
        buttons.forEach((b, j) => {
            b.classList.toggle('is-selected', i === j);
            b.setAttribute('aria-pressed', String(i === j));
            b.inert = i !== j;
        });
        const echo = document.getElementById('maskEcho'), art = document.getElementById('echoArt');
        const svg = buttons[i].querySelector('svg').cloneNode(true);
        svg.querySelectorAll('[id]').forEach(el => {
            const id = el.id, next = 'echo-' + id;
            svg.querySelectorAll('[fill]').forEach(e => {
                if (e.getAttribute('fill') === `url(#${id})`)
                    e.setAttribute('fill', `url(#${next})`);
            });
            el.id = next;
        });
        art.replaceChildren(svg);
        document.getElementById('echoText').textContent = m.title;
        echo.hidden = false;
        // Focus without moving the viewport; no automatic navigation.
        back.focus({ preventScroll: true });
    }
    function close(restoreFocus = true) {
        if (!stage.classList.contains('has-choice'))
            return;
        stage.classList.remove('has-choice');
        detail.inert = true;
        buttons.forEach(b => {
            b.inert = false;
            b.classList.remove('is-selected');
            b.setAttribute('aria-pressed', 'false');
        });
        if (restoreFocus && selected >= 0)
            buttons[selected].focus({ preventScroll: true });
    }
    buttons.forEach((b, i) => b.addEventListener('click', () => select(i)));
    back.addEventListener('click', () => close());
    // Dismiss on a genuine click/tap outside the selected mask and its text.
    // Never dismiss on pointerdown or a scroll gesture; never move the viewport.
    document.addEventListener('click', e => {
        if (!stage.classList.contains('has-choice'))
            return;
        if (detail.contains(e.target) || buttons[selected]?.contains(e.target))
            return;
        close(detail.contains(document.activeElement));
    });
    document.addEventListener('keydown', e => {
        if (e.key === 'Escape' && stage.classList.contains('has-choice')) {
            e.preventDefault();
            close();
        }
    });
})();
