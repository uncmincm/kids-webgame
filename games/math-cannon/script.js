/**
 * 신나는 포물선 대포 놀이 코어 로직
 * - Canvas 2D 기반 포물선 물리 운동 시각화
 * - 각도/힘 조절에 따른 실시간 점선 예측 가이드
 * - 대포알 착지 지점 거리의 3D 넘버블록 (10-기둥, 1-큐브) 실시간 렌더링
 * - 자유 모드 & 과녁 맞추기 모드 지원 및 불꽃놀이 파티클
 */

document.addEventListener('DOMContentLoaded', () => {
    // 게임 상태 설정
    let currentMode = 'free'; // 'free' or 'target'
    let angle = 45; // 0 ~ 90도
    let power = 50; // 10 ~ 100
    let distance = 0; // 날아간 거리
    let isFiring = false; // 발사 중 여부

    // 대포 물리 상수
    const gravity = 0.25; // 중력 가속도
    const timeStep = 0.85; // 물리 애니메이션 속도 조절
    const scaleFactor = 0.22; // 속도 스케일러

    // 대포 위치
    const cannonX = 60;
    const cannonY = 330;
    const groundY = 340;

    // 대포알 물리 정보
    let ball = { x: 0, y: 0, vx: 0, vy: 0, active: false };
    let flightPath = []; // 대포알이 지나간 실제 자취

    // 과녁 (Target) 정보
    let target = { x: 500, y: groundY, radius: 25, active: false };

    // DOM 요소
    const canvas = document.getElementById('cannon-canvas');
    const ctx = canvas.getContext('2d');
    
    const sliderAngle = document.getElementById('slider-angle');
    const sliderPower = document.getElementById('slider-power');
    const valAngle = document.getElementById('val-angle');
    const valPower = document.getElementById('val-power');
    const btnFire = document.getElementById('btn-fire');
    const flightDistanceText = document.getElementById('flight-distance');
    const distanceBlocksContainer = document.getElementById('distance-blocks-container');
    const feedbackBanner = document.getElementById('feedback-banner');
    
    const modeFree = document.getElementById('mode-free');
    const modeTarget = document.getElementById('mode-target');

    // 불꽃놀이 캔버스
    const fwCanvas = document.getElementById('fireworks-canvas');
    const fwCtx = fwCanvas.getContext('2d');

    // 캔버스 사이즈 자동 조절
    function initCanvasSize() {
        const rect = canvas.parentNode.getBoundingClientRect();
        canvas.width = rect.width;
        canvas.height = rect.height;
        drawScene();
    }
    initCanvasSize();
    window.addEventListener('resize', initCanvasSize);

    // 불꽃 캔버스 리사이즈
    function resizeFwCanvas() {
        fwCanvas.width = window.innerWidth;
        fwCanvas.height = window.innerHeight;
    }
    resizeFwCanvas();
    window.addEventListener('resize', resizeFwCanvas);

    // ==========================================
    // 0. 넘버블록 3D 유닛 팩토리 (통합 이식)
    // ==========================================
    function createSingleBlockElement(unitValue) {
        const block = document.createElement('div');
        block.className = `block-base block-${unitValue}`;

        if (unitValue === 1) {
            block.innerHTML = `
                <div class="block-eyes"><div class="eye"></div><div class="eye"></div></div>
                <span class="block-num-label">1</span>
            `;
        } else if (unitValue === 10) {
            for (let s = 0; s < 10; s++) {
                const seg = document.createElement('div');
                seg.className = 'block-10-segment';
                block.appendChild(seg);
            }
            block.innerHTML += `
                <div class="block-eyes"><div class="eye"></div><div class="eye"></div></div>
                <span class="block-num-label">10</span>
            `;
        }
        return block;
    }

    function create5GroupedBlocks(count, unitValue) {
        const frameContainer = document.createElement('div');
        frameContainer.className = 'ten-frame-wrapper';
        if (count <= 0) return frameContainer;

        const firstRowCount = Math.min(count, 5);
        const secondRowCount = count > 5 ? count - 5 : 0;

        const row1 = document.createElement('div');
        row1.className = firstRowCount === 5 ? 'block-row full-five' : 'block-row';
        for (let i = 0; i < firstRowCount; i++) {
            row1.appendChild(createSingleBlockElement(unitValue));
        }
        frameContainer.appendChild(row1);

        if (secondRowCount > 0) {
            const row2 = document.createElement('div');
            row2.className = 'block-row';
            for (let i = 0; i < secondRowCount; i++) {
                row2.appendChild(createSingleBlockElement(unitValue));
            }
            frameContainer.appendChild(row2);
        }

        return frameContainer;
    }

    // 착지 거리 블록 렌더링
    function renderDistanceBlocks(distVal) {
        distanceBlocksContainer.innerHTML = '';
        if (distVal <= 0) {
            distanceBlocksContainer.innerHTML = '<p class="preview-hint">대포를 발사하면 거리가 10묶음 기둥과 1개 블록으로 나타나요!</p>';
            return;
        }

        const blocksWrapper = document.createElement('div');
        blocksWrapper.className = 'merged-blocks-wrapper';
        blocksWrapper.style.display = 'flex';
        blocksWrapper.style.alignItems = 'center';
        blocksWrapper.style.gap = '10px';

        let rem = distVal;
        const units = [10, 1];
        units.forEach(uVal => {
            const uCount = Math.floor(rem / uVal);
            rem %= uVal;
            if (uCount > 0) {
                blocksWrapper.appendChild(create5GroupedBlocks(uCount, uVal));
            }
        });

        distanceBlocksContainer.appendChild(blocksWrapper);
    }

    // ==========================================
    // 1. Canvas 그리기 함수들
    // ==========================================
    function drawScene() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        // 하늘 배경 그라데이션
        const skyGrad = ctx.createLinearGradient(0, 0, 0, canvas.height);
        skyGrad.addColorStop(0, '#b2ebf2');
        skyGrad.addColorStop(1, '#e0f7fa');
        ctx.fillStyle = skyGrad;
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // 구름 그리기 데코
        drawCloud(120, 60, 40);
        drawCloud(450, 80, 50);
        drawCloud(canvas.width - 150, 70, 35);

        // 잔디밭 바닥
        ctx.fillStyle = '#81c784';
        ctx.fillRect(0, groundY, canvas.width, canvas.height - groundY);
        ctx.fillStyle = '#4caf50';
        ctx.fillRect(0, groundY, canvas.width, 10); // 잔디 윗선 진하게

        // 바닥 자(Ruler) 눈금 표시
        drawRuler();

        // 궤적 가이드라인 점선 그리기 (발사 전)
        if (!isFiring) {
            drawGuidePath();
        }

        // 과녁 그리기 (과녁 맞추기 모드인 경우)
        if (currentMode === 'target') {
            drawTarget();
        }

        // 지나간 자취선
        if (flightPath.length > 1) {
            ctx.beginPath();
            ctx.strokeStyle = 'rgba(255, 71, 87, 0.4)';
            ctx.lineWidth = 4;
            ctx.setLineDash([4, 4]);
            ctx.moveTo(flightPath[0].x, flightPath[0].y);
            for (let i = 1; i < flightPath.length; i++) {
                ctx.lineTo(flightPath[i].x, flightPath[i].y);
            }
            ctx.stroke();
            ctx.setLineDash([]);
        }

        // 대포 본체 그리기
        drawCannon();

        // 날아가고 있는 대포알
        if (ball.active) {
            drawBall();
        }
    }

    // 구름 그리기 Helper
    function drawCloud(cx, cy, size) {
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(cx, cy, size * 0.7, 0, Math.PI * 2);
        ctx.arc(cx + size * 0.5, cy - size * 0.2, size * 0.8, 0, Math.PI * 2);
        ctx.arc(cx + size, cy, size * 0.6, 0, Math.PI * 2);
        ctx.arc(cx + size * 0.5, cy + size * 0.2, size * 0.7, 0, Math.PI * 2);
        ctx.fill();
    }

    // 대포 그리기
    function drawCannon() {
        ctx.save();
        ctx.translate(cannonX, cannonY);
        // 각도만큼 회전 (라디안 변환, 2D는 y축이 아래이므로 음수로 회전)
        const rad = -angle * Math.PI / 180;
        ctx.rotate(rad);

        // 포신
        ctx.fillStyle = '#37474f';
        ctx.strokeStyle = '#263238';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.roundRect(-15, -12, 60, 24, 6);
        ctx.fill();
        ctx.stroke();

        // 포구 노란색 링
        ctx.fillStyle = '#ffe66d';
        ctx.fillRect(40, -12, 5, 24);

        ctx.restore();

        // 대포 바퀴 바침대
        ctx.fillStyle = '#78909c';
        ctx.beginPath();
        ctx.arc(cannonX, cannonY, 20, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#ff7675';
        ctx.beginPath();
        ctx.arc(cannonX, cannonY, 10, 0, Math.PI * 2);
        ctx.fill();
    }

    // 대포알 그리기 (넘버블록스 1 캐릭터 형상)
    function drawBall() {
        ctx.save();
        ctx.translate(ball.x, ball.y);
        ctx.fillStyle = '#feca57'; // 1-블록 본연의 주황/노란색
        ctx.strokeStyle = '#ff9f43';
        ctx.lineWidth = 2.5;
        
        ctx.beginPath();
        ctx.roundRect(-12, -12, 24, 24, 5);
        ctx.fill();
        ctx.stroke();

        // 얼굴 눈
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(-4, -2, 3, 0, Math.PI * 2);
        ctx.arc(4, -2, 3, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.fillStyle = '#000000';
        ctx.beginPath();
        ctx.arc(-4, -2, 1.5, 0, Math.PI * 2);
        ctx.arc(4, -2, 1.5, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
    }

    // 과녁 그리기
    function drawTarget() {
        ctx.save();
        ctx.translate(target.x, target.y);

        // 3중 과녁 링
        ctx.fillStyle = '#ff4757';
        ctx.beginPath();
        ctx.arc(0, 0, target.radius, Math.PI, 0); // 반원 형태로 바닥에 걸쳐지게 함
        ctx.fill();

        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(0, 0, target.radius * 0.65, Math.PI, 0);
        ctx.fill();

        ctx.fillStyle = '#1e90ff';
        ctx.beginPath();
        ctx.arc(0, 0, target.radius * 0.3, Math.PI, 0);
        ctx.fill();

        ctx.restore();
    }

    // 바닥 자(Ruler) 눈금 그리기 (10단위 블록 연동)
    function drawRuler() {
        ctx.fillStyle = '#2f3542';
        ctx.font = 'bold 12px "Jua"';
        ctx.textAlign = 'center';

        const pixelInterval = 10; // 1 단위 = 10px 스케일

        // x좌표 60(대포 원점) = 거리 0
        for (let x = 60; x < canvas.width; x += pixelInterval * 10) {
            const distLabel = (x - 60) / pixelInterval;
            
            // 10단위 큰 눈금
            ctx.fillStyle = '#2f3542';
            ctx.fillRect(x, groundY, 3, 12);
            ctx.fillText(distLabel, x, groundY + 26);

            // 미니 눈금
            for (let sub = 1; sub < 10; sub++) {
                const subX = x + sub * pixelInterval;
                if (subX < canvas.width) {
                    ctx.fillStyle = '#576574';
                    ctx.fillRect(subX, groundY, 1, 6);
                }
            }
        }
    }

    // 발사 전 궤적 가이드 점선 렌더링
    function drawGuidePath() {
        const rad = angle * Math.PI / 180;
        const initSpeed = power * scaleFactor;
        
        let tx = cannonX;
        let ty = cannonY;
        let tvx = initSpeed * Math.cos(rad);
        let tvy = -initSpeed * Math.sin(rad);

        ctx.beginPath();
        ctx.strokeStyle = 'rgba(30, 144, 255, 0.45)';
        ctx.lineWidth = 3;
        ctx.setLineDash([5, 8]);
        
        ctx.moveTo(tx, ty);
        for (let i = 0; i < 150; i++) {
            tx += tvx * timeStep;
            tvy += gravity * timeStep;
            ty += tvy * timeStep;

            if (ty >= groundY) {
                ctx.lineTo(tx, groundY);
                break;
            }
            ctx.lineTo(tx, ty);
        }
        ctx.stroke();
        ctx.setLineDash([]);
    }

    // ==========================================
    // 2. 물리 시뮬레이션 및 발사 루프
    // ==========================================
    function fireCannon() {
        if (isFiring) return;

        isFiring = true;
        btnFire.disabled = true;
        window.cannonAudio.playShootSound();

        // 발사 초기화
        const rad = angle * Math.PI / 180;
        const initSpeed = power * scaleFactor;

        ball.x = cannonX;
        ball.y = cannonY;
        ball.vx = initSpeed * Math.cos(rad);
        ball.vy = -initSpeed * Math.sin(rad);
        ball.active = true;

        flightPath = [{ x: ball.x, y: ball.y }];
        feedbackBanner.className = 'feedback-banner';
        feedbackBanner.textContent = '슝~ 날아가고 있어요! 🚀';

        animateBall();
    }

    function animateBall() {
        if (!ball.active) return;

        // 위치 변화
        ball.x += ball.vx * timeStep;
        ball.vy += gravity * timeStep;
        ball.y += ball.vy * timeStep;

        flightPath.push({ x: ball.x, y: ball.y });

        // 땅이나 화면 밖 충돌 검사
        if (ball.y >= groundY) {
            ball.y = groundY;
            ball.active = false;
            isFiring = false;
            btnFire.disabled = false;

            window.cannonAudio.playLandSound();

            // 날아간 거리 계산 (1 단위 = 10px)
            const finalDist = Math.max(0, Math.round((ball.x - 60) / 10));
            distance = finalDist;
            flightDistanceText.textContent = distance;

            // 거리 3D 넘버블록 렌더링
            renderDistanceBlocks(distance);

            // 타겟 적중 판단 (과녁 모드인 경우)
            if (currentMode === 'target') {
                const targetDiff = Math.abs(ball.x - target.x);
                if (targetDiff <= target.radius) {
                    // 적중 성공 (Hit!)
                    window.cannonAudio.playHitSuccessFanfare();
                    feedbackBanner.className = 'feedback-banner success';
                    feedbackBanner.textContent = `🎯 명중! 과녁을 정확히 맞췄어요! 참 잘했어요! 🎉`;
                    triggerFireworks();
                    
                    // 새 과녁 자동 무작위 생성
                    setTimeout(spawnTarget, 2200);
                } else {
                    feedbackBanner.className = 'feedback-banner';
                    feedbackBanner.textContent = `🤔 아쉽게 빗나갔어요! 조금만 각도나 세기를 조절해볼까요?`;
                }
            } else {
                feedbackBanner.className = 'feedback-banner';
                feedbackBanner.textContent = `포탄이 거리 ${distance} 만큼 날아가 떨어졌어요! 💥`;
            }
        }

        drawScene();

        if (ball.active) {
            requestAnimationFrame(animateBall);
        }
    }

    // 과녁 리스폰
    function spawnTarget() {
        const minX = 220;
        const maxX = canvas.width - 50;
        target.x = Math.floor(Math.random() * (maxX - minX)) + minX;
        target.active = true;
        drawScene();
    }

    // ==========================================
    // 3. 이벤트 바인딩
    // ==========================================
    sliderAngle.addEventListener('input', (e) => {
        angle = parseInt(e.target.value, 10);
        valAngle.textContent = angle;
        window.cannonAudio.playClickSound();
        drawScene();
    });

    sliderPower.addEventListener('input', (e) => {
        power = parseInt(e.target.value, 10);
        valPower.textContent = power;
        window.cannonAudio.playClickSound();
        drawScene();
    });

    btnFire.addEventListener('click', () => {
        fireCannon();
    });

    // 모드 셀렉터
    modeFree.addEventListener('click', () => {
        currentMode = 'free';
        modeFree.classList.add('active');
        modeTarget.classList.remove('active');
        feedbackBanner.className = 'feedback-banner';
        feedbackBanner.textContent = '각도와 힘을 자유롭게 바꿔가며 쏴보세요!';
        drawScene();
    });

    modeTarget.addEventListener('click', () => {
        currentMode = 'target';
        modeTarget.classList.add('active');
        modeFree.classList.remove('active');
        feedbackBanner.className = 'feedback-banner';
        feedbackBanner.textContent = '🎯 빨간 과녁에 딱 맞춰 쏴보세요!';
        spawnTarget();
    });

    // 스페이스바/Enter 키 바인딩
    document.addEventListener('keydown', (e) => {
        if (e.key === ' ' || e.key === 'Enter') {
            e.preventDefault();
            fireCannon();
        }
    });

    // ==========================================
    // 4. 불꽃놀이 파티클 이펙트 (Canvas)
    // ==========================================
    let particles = [];

    function triggerFireworks() {
        particles = [];
        const colors = ['#ff4757', '#2ed573', '#1e90ff', '#ffa502', '#9c88ff', '#ffffff'];
        const particleCount = 70;

        for (let i = 0; i < particleCount; i++) {
            particles.push({
                x: fwCanvas.width / 2,
                y: fwCanvas.height / 2,
                vx: (Math.random() - 0.5) * 16,
                vy: (Math.random() - 0.5) * 16 - 3,
                size: Math.random() * 8 + 4,
                color: colors[Math.floor(Math.random() * colors.length)],
                alpha: 1,
                decay: Math.random() * 0.02 + 0.015
            });
        }

        animateFireworks();
    }

    function animateFireworks() {
        fwCtx.clearRect(0, 0, fwCanvas.width, fwCanvas.height);
        let alive = false;

        particles.forEach(p => {
            if (p.alpha > 0) {
                alive = true;
                p.x += p.vx;
                p.y += p.vy;
                p.vy += 0.2;
                p.alpha -= p.decay;

                fwCtx.save();
                fwCtx.globalAlpha = Math.max(0, p.alpha);
                fwCtx.fillStyle = p.color;
                fwCtx.beginPath();
                fwCtx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
                fwCtx.fill();
                fwCtx.restore();
            }
        });

        if (alive) {
            requestAnimationFrame(animateFireworks);
        } else {
            fwCtx.clearRect(0, 0, fwCanvas.width, fwCanvas.height);
        }
    }

    // 초기 화면
    drawScene();
});
