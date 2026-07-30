/**
 * 넘버블록 수와 양 덧셈 게임 코어 로직
 * - 자릿수 고정 칸막이 (100의 자리 | 10의 자리 | 1의 자리)
 * - 1-블록 5개 단위 묶음 (Ten-Frame 2행 그리드)
 * - 마우스 온스크린 패드 + 키보드 동시 지원
 * - 불꽃놀이 파티클 이펙트
 */

document.addEventListener('DOMContentLoaded', () => {
    // 상태 관리 변수
    let currentDigits = 1; // 기본 1자리수 (1~9)
    let num1 = 0;
    let num2 = 0;
    let correctAnswer = 0;
    let userInput = '';
    let isProcessing = false;

    // DOM 요소 참조
    const digitBtns = document.querySelectorAll('.digit-btn');
    const num1Text = document.getElementById('num1-text');
    const num2Text = document.getElementById('num2-text');
    const num1BlocksBox = document.getElementById('num1-blocks-box');
    const num2BlocksBox = document.getElementById('num2-blocks-box');
    const userAnswerDisplay = document.getElementById('user-answer-display');
    const userAnswerBlocksBox = document.getElementById('user-answer-blocks-box');
    const btnSubmit = document.getElementById('btn-submit');
    const feedbackBanner = document.getElementById('feedback-banner');
    const keypad = document.getElementById('onscreen-keypad');
    const canvas = document.getElementById('fireworks-canvas');
    const ctx = canvas.getContext('2d');

    // 캔버스 크기 맞춤
    function resizeCanvas() {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
    }
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    // ==========================================
    // 1. 자릿수 칸막이 & 5개 묶음 블록 동적 렌더링
    // ==========================================
    function renderNumberBlocks(container, number) {
        container.innerHTML = '';
        
        // 3개 고정 자릿수 파티션 컬럼 생성 (100의 자리 | 10의 자리 | 1의 자리)
        const col100 = document.createElement('div');
        col100.className = 'digit-column col-100';

        const col10 = document.createElement('div');
        col10.className = 'digit-column col-10';

        const col1 = document.createElement('div');
        col1.className = 'digit-column col-1';

        if (number <= 0) {
            col100.classList.add('empty');
            col10.classList.add('empty');
            col1.classList.add('empty');
            container.appendChild(col100);
            container.appendChild(col10);
            container.appendChild(col1);
            return;
        }

        const hundreds = Math.floor(number / 100);
        const tens = Math.floor((number % 100) / 10);
        const ones = number % 10;

        // --- 100의 자리 (100-판 블록) ---
        if (hundreds > 0) {
            const group100 = document.createElement('div');
            group100.className = 'block-group group-100';
            for (let i = 0; i < hundreds; i++) {
                const b100 = document.createElement('div');
                b100.className = 'block-100';
                
                // 10x10 격자
                for (let c = 0; c < 100; c++) {
                    const cell = document.createElement('div');
                    cell.className = 'block-100-grid-cell';
                    b100.appendChild(cell);
                }
                // 눈동자 표정
                const eyes = document.createElement('div');
                eyes.className = 'block-eyes';
                eyes.innerHTML = '<div class="eye"></div><div class="eye"></div>';
                b100.appendChild(eyes);

                const label = document.createElement('span');
                label.className = 'block-label';
                label.textContent = '100';
                b100.appendChild(label);

                group100.appendChild(b100);
            }
            col100.appendChild(group100);
        } else {
            col100.classList.add('empty');
        }

        // --- 10의 자리 (10-기둥 블록) ---
        if (tens > 0) {
            const group10 = document.createElement('div');
            group10.className = 'block-group group-10';
            for (let i = 0; i < tens; i++) {
                const b10 = document.createElement('div');
                b10.className = 'block-10';
                for (let s = 0; s < 10; s++) {
                    const seg = document.createElement('div');
                    seg.className = 'block-10-segment';
                    b10.appendChild(seg);
                }
                const eyes = document.createElement('div');
                eyes.className = 'block-eyes';
                eyes.innerHTML = '<div class="eye"></div><div class="eye"></div>';
                b10.appendChild(eyes);

                group10.appendChild(b10);
            }
            col10.appendChild(group10);
        } else {
            col10.classList.add('empty');
        }

        // --- 1의 자리 (1-큐브 블록: 5개 단위 묶음 Ten-Frame 레이아웃) ---
        if (ones > 0) {
            const frameContainer = document.createElement('div');
            frameContainer.className = 'ones-ten-frame-container';

            // 5개씩 첫번째 행과 두번째 행으로 묶어서 표현
            const firstRowCount = Math.min(ones, 5);
            const secondRowCount = ones > 5 ? ones - 5 : 0;

            // 첫 번째 5개 줄
            const row1 = document.createElement('div');
            row1.className = firstRowCount === 5 ? 'ones-row full-five' : 'ones-row';
            for (let i = 0; i < firstRowCount; i++) {
                const b1 = document.createElement('div');
                b1.className = 'block-1';
                b1.innerHTML = '<div class="block-eyes"><div class="eye"></div><div class="eye"></div></div>';
                row1.appendChild(b1);
            }
            frameContainer.appendChild(row1);

            // 두 번째 줄 (6~9개일 때)
            if (secondRowCount > 0) {
                const row2 = document.createElement('div');
                row2.className = 'ones-row';
                for (let i = 0; i < secondRowCount; i++) {
                    const b1 = document.createElement('div');
                    b1.className = 'block-1';
                    b1.innerHTML = '<div class="block-eyes"><div class="eye"></div><div class="eye"></div></div>';
                    row2.appendChild(b1);
                }
                frameContainer.appendChild(row2);
            }

            col1.appendChild(frameContainer);
        } else {
            col1.classList.add('empty');
        }

        // 파티션 컬럼 조립
        container.appendChild(col100);
        container.appendChild(col10);
        container.appendChild(col1);
    }

    // ==========================================
    // 2. 문제 생성 및 화면 갱신
    // ==========================================
    function generateProblem() {
        isProcessing = false;
        userInput = '';
        updateUserAnswerUI();
        feedbackBanner.className = 'feedback-banner';
        feedbackBanner.textContent = '';

        if (currentDigits === 1) {
            // 1자리 수 (1 ~ 9)
            num1 = Math.floor(Math.random() * 9) + 1;
            num2 = Math.floor(Math.random() * 9) + 1;
        } else if (currentDigits === 2) {
            // 2자리 수 (10 ~ 49 위주)
            num1 = Math.floor(Math.random() * 40) + 10;
            num2 = Math.floor(Math.random() * 40) + 10;
        } else {
            // 3자리 수 (100 ~ 499)
            num1 = Math.floor(Math.random() * 400) + 100;
            num2 = Math.floor(Math.random() * 400) + 100;
        }

        correctAnswer = num1 + num2;

        // UI 갱신
        num1Text.textContent = num1;
        num2Text.textContent = num2;

        renderNumberBlocks(num1BlocksBox, num1);
        renderNumberBlocks(num2BlocksBox, num2);
    }

    // 사용자 입력값에 따른 UI & 실시간 블록 합체 시각화 갱신
    function updateUserAnswerUI() {
        if (userInput.length === 0) {
            userAnswerDisplay.innerHTML = '<span class="placeholder">?</span>';
            userAnswerBlocksBox.innerHTML = '<p class="preview-hint">정답 숫자를 입력하거나 누르면 블록이 합쳐져요!</p>';
        } else {
            userAnswerDisplay.textContent = userInput;
            const valNum = parseInt(userInput, 10);
            if (!isNaN(valNum)) {
                renderNumberBlocks(userAnswerBlocksBox, valNum);
            }
        }
    }

    // ==========================================
    // 3. 정답 체크 및 축하 연출
    // ==========================================
    function checkAnswer() {
        if (isProcessing || userInput.length === 0) return;

        const valNum = parseInt(userInput, 10);
        if (valNum === correctAnswer) {
            isProcessing = true;
            window.kidsAudio.playSuccessFanfare();
            feedbackBanner.className = 'feedback-banner success';
            feedbackBanner.textContent = '🎉 와아! 정답이에요! 참 잘했어요! 👏';
            
            triggerFireworks();

            // 2초 후 다음 문제 이동
            setTimeout(() => {
                generateProblem();
            }, 2000);
        } else {
            window.kidsAudio.playErrorSound();
            feedbackBanner.className = 'feedback-banner error';
            feedbackBanner.textContent = '🤔 음, 다시 세어볼까요? 힌트 블록을 확인해보세요!';
        }
    }

    // 입력 처리 서브루틴
    function handleInputKey(val) {
        if (isProcessing) return;

        if (val === 'clear') {
            userInput = '';
            window.kidsAudio.playClearSound();
        } else if (val === 'back') {
            if (userInput.length > 0) {
                userInput = userInput.slice(0, -1);
                window.kidsAudio.playClickSound();
            }
        } else if (!isNaN(parseInt(val, 10))) {
            // 자릿수제한 (최대 4자리)
            if (userInput.length < 4) {
                // 맨 앞 0 방지
                if (userInput === '0') userInput = val;
                else userInput += val;
                window.kidsAudio.playClickSound();
            }
        }
        updateUserAnswerUI();
    }

    // ==========================================
    // 4. 이벤트 리스너 등록
    // ==========================================

    // 자릿수 변경 버튼 클릭
    digitBtns.forEach(btn => {
        btn.addEventListener('click', (e) => {
            digitBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentDigits = parseInt(btn.dataset.digits, 10);
            window.kidsAudio.playClickSound();
            generateProblem();
        });
    });

    // 온스크린 키패드 클릭
    keypad.addEventListener('click', (e) => {
        const btn = e.target.closest('.key-btn');
        if (!btn) return;
        const val = btn.dataset.val;
        handleInputKey(val);
    });

    // 확인 버튼 클릭
    btnSubmit.addEventListener('click', () => {
        checkAnswer();
    });

    // 키보드 조작 지원 (마우스 + 키보드 완벽 통합)
    document.addEventListener('keydown', (e) => {
        // 숫자 키 (0 ~ 9)
        if (e.key >= '0' && e.key <= '9') {
            handleInputKey(e.key);
        }
        // 지우기 키 (Backspace, Delete)
        else if (e.key === 'Backspace' || e.key === 'Delete') {
            handleInputKey('back');
        }
        // 엔터 키 (제출)
        else if (e.key === 'Enter') {
            e.preventDefault();
            checkAnswer();
        }
        // C 키 (전체 지우기)
        else if (e.key === 'c' || e.key === 'C') {
            handleInputKey('clear');
        }
    });

    // ==========================================
    // 5. 불꽃놀이 파티클 이펙트 (Canvas)
    // ==========================================
    let particles = [];

    function triggerFireworks() {
        particles = [];
        const colors = ['#ff4757', '#2ed573', '#1e90ff', '#ffa502', '#ff78ae', '#ffffff'];
        const particleCount = 70;

        for (let i = 0; i < particleCount; i++) {
            particles.push({
                x: canvas.width / 2,
                y: canvas.height / 2,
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
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        let alive = false;

        particles.forEach(p => {
            if (p.alpha > 0) {
                alive = true;
                p.x += p.vx;
                p.y += p.vy;
                p.vy += 0.2; // 중력 효과
                p.alpha -= p.decay;

                ctx.save();
                ctx.globalAlpha = Math.max(0, p.alpha);
                ctx.fillStyle = p.color;
                ctx.beginPath();
                ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
            }
        });

        if (alive) {
            requestAnimationFrame(animateFireworks);
        } else {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
        }
    }

    // 초기 문제 실행
    generateProblem();
});
