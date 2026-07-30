/**
 * 넘버블록 수와 양 덧셈 게임 코어 로직
 * - 기본 블록 숫자 라벨 표기 (1, 10, 100, 1,000, 1만 등)
 * - 1,000-블록: 내부 100-판 색상(하늘색) + 10개 묶음 외곽 테두리(붉은색) 2중 구분
 * - 좌우 스크롤바 전면 제거 및 자릿수별 자동 줌아웃 (Auto-Zoom Scaling)
 */

document.addEventListener('DOMContentLoaded', () => {
    // 상태 관리 변수
    let currentDigits = 1; // 1~7 (1자리 ~ 7자리: 백만)
    let num1 = 0;
    let num2 = 0;
    let correctAnswer = 0;
    let userInput = '';
    let isProcessing = false;

    // DOM 요소 참조
    const mathBoard = document.querySelector('.math-board');
    const digitBtns = document.querySelectorAll('.digit-btn');
    const partitionHeader = document.getElementById('partition-header');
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

    // 자릿수 정보 정의 (1부터 1,000,000까지)
    const DIGIT_SPECS = [
        { key: 'milli', value: 1000000, label: '100만의 자리', class: 'col-1000000' },
        { key: 'h_th',  value: 100000,  label: '10만의 자리',  class: 'col-100000' },
        { key: 't_th',  value: 10000,   label: '만(10K)의 자리', class: 'col-10000' },
        { key: 'th',    value: 1000,    label: '천(1K)의 자리', class: 'col-1000' },
        { key: 'hundreds', value: 100,  label: '100의 자리',   class: 'col-100' },
        { key: 'tens',     value: 10,   label: '10의 자리',    class: 'col-10' },
        { key: 'ones',     value: 1,    label: '1의 자리',     class: 'col-1' }
    ];

    // 캔버스 크기 맞춤
    function resizeCanvas() {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
    }
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    // ==========================================
    // 0. 자릿수 헤더 동적 렌더링 & 줌아웃 클래스 연동
    // ==========================================
    function renderPartitionHeader() {
        partitionHeader.innerHTML = '';
        const activeSpecs = DIGIT_SPECS.slice(DIGIT_SPECS.length - currentDigits);
        activeSpecs.forEach(spec => {
            const labelEl = document.createElement('div');
            labelEl.className = `partition-label ${spec.class}`;
            labelEl.textContent = spec.label;
            partitionHeader.appendChild(labelEl);
        });

        // 줌아웃 스케일 클래스 지정 (digits-scale-1 ~ digits-scale-7)
        mathBoard.className = `math-board digits-scale-${currentDigits}`;
        partitionHeader.className = `partition-header digits-scale-${currentDigits}`;
    }

    // ==========================================
    // 1. 5개 단위 묶음 Helper & 블록 렌더링
    // ==========================================
    function create5GroupedBlocks(count, blockFactoryFunc) {
        const frameContainer = document.createElement('div');
        frameContainer.className = 'ten-frame-wrapper';

        if (count <= 0) return frameContainer;

        const firstRowCount = Math.min(count, 5);
        const secondRowCount = count > 5 ? count - 5 : 0;

        // 1~5개 줄 (First Row)
        const row1 = document.createElement('div');
        row1.className = firstRowCount === 5 ? 'block-row full-five' : 'block-row';
        for (let i = 0; i < firstRowCount; i++) {
            row1.appendChild(blockFactoryFunc());
        }
        frameContainer.appendChild(row1);

        // 6~9개 줄 (Second Row)
        if (secondRowCount > 0) {
            const row2 = document.createElement('div');
            row2.className = 'block-row';
            for (let i = 0; i < secondRowCount; i++) {
                row2.appendChild(blockFactoryFunc());
            }
            frameContainer.appendChild(row2);
        }

        return frameContainer;
    }

    // 단일 블록 엘리먼트 팩토리 (라벨 및 1,000 2중 색상 구조)
    function createSingleBlockElement(unitValue) {
        const block = document.createElement('div');
        block.className = `block-base block-${unitValue}`;

        if (unitValue === 1) {
            // 💡 1-큐브 (1 라벨 부착)
            block.innerHTML = `
                <div class="block-eyes"><div class="eye"></div><div class="eye"></div></div>
                <span class="block-num-label">1</span>
            `;
        } else if (unitValue === 10) {
            // 💡 10-기둥 (10 라벨 부착)
            for (let s = 0; s < 10; s++) {
                const seg = document.createElement('div');
                seg.className = 'block-10-segment';
                block.appendChild(seg);
            }
            block.innerHTML += `
                <div class="block-eyes"><div class="eye"></div><div class="eye"></div></div>
                <span class="block-num-label">10</span>
            `;
        } else if (unitValue === 100) {
            // 💡 100-판 (100 라벨 부착)
            for (let c = 0; c < 100; c++) {
                const cell = document.createElement('div');
                cell.className = 'block-100-grid-cell';
                block.appendChild(cell);
            }
            block.innerHTML += `
                <div class="block-eyes"><div class="eye"></div><div class="eye"></div></div>
                <span class="block-num-label">100</span>
            `;
        } else if (unitValue === 1000) {
            // 💡 1,000-블록: 내부 10개 층은 100-판 색상(하늘색), 10개 묶음 외곽 테두리는 1,000 전용 강조 색상(붉은색)
            block.className += ' cube-3d-1000';
            const layersContainer = document.createElement('div');
            layersContainer.className = 'cube-layers-stack';

            for (let l = 0; l < 10; l++) {
                const layer = document.createElement('div');
                layer.className = `cube-layer layer-${l}`;
                layer.style.transform = `translate(${l * 2.2}px, ${-l * 2.2}px)`;

                // 맨 앞 표면 레이어(9번째)
                if (l === 9) {
                    layer.classList.add('front-layer');
                    for (let c = 0; c < 100; c++) {
                        const cell = document.createElement('div');
                        cell.className = 'block-100-grid-cell';
                        layer.appendChild(cell);
                    }
                    layer.innerHTML += '<div class="block-eyes"><div class="eye"></div><div class="eye"></div></div>';
                    layer.innerHTML += '<span class="block-num-label">1,000</span>';
                }
                layersContainer.appendChild(layer);
            }
            block.appendChild(layersContainer);
        } else if (unitValue === 10000) {
            // 💡 10,000-블록 (1만 라벨 부착)
            block.className += ' block-10000-bar';
            const barContainer = document.createElement('div');
            barContainer.className = 'mini-1000-bar';

            for (let k = 0; k < 10; k++) {
                const mini1000 = document.createElement('div');
                mini1000.className = 'mini-1000-cube';
                barContainer.appendChild(mini1000);
            }
            block.appendChild(barContainer);
            block.innerHTML += `
                <div class="block-eyes"><div class="eye"></div><div class="eye"></div></div>
                <span class="block-num-label">1만</span>
            `;
        } else if (unitValue === 100000) {
            // 100,000-블록 (10만 라벨 부착)
            block.className += ' block-100000-stack';
            block.innerHTML = `
                <div class="block-eyes"><div class="eye"></div><div class="eye"></div></div>
                <span class="block-num-label">10만</span>
            `;
        } else if (unitValue === 1000000) {
            // 1,000,000-블록 (100만 라벨 부착)
            block.className += ' block-1000000-stack';
            block.innerHTML = `
                <div class="block-eyes"><div class="eye"></div><div class="eye"></div></div>
                <span class="block-num-label">100만👑</span>
            `;
        }

        return block;
    }

    // 메인 블록 렌더링 함수
    function renderNumberBlocks(container, number) {
        container.innerHTML = '';
        
        const activeSpecs = DIGIT_SPECS.slice(DIGIT_SPECS.length - currentDigits);
        let rem = number;

        activeSpecs.forEach(spec => {
            const colEl = document.createElement('div');
            colEl.className = `digit-column ${spec.class}`;

            const count = Math.floor(rem / spec.value);
            rem %= spec.value;

            if (count > 0) {
                const groupedBlocks = create5GroupedBlocks(count, () => createSingleBlockElement(spec.value));
                colEl.appendChild(groupedBlocks);
            } else {
                colEl.classList.add('empty');
            }

            container.appendChild(colEl);
        });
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

        renderPartitionHeader();

        if (currentDigits === 1) {
            // 1자리 수 (1 ~ 9)
            num1 = Math.floor(Math.random() * 9) + 1;
            num2 = Math.floor(Math.random() * 9) + 1;
        } else if (currentDigits === 2) {
            // 2자리 수 (10 ~ 49 위주)
            num1 = Math.floor(Math.random() * 40) + 10;
            num2 = Math.floor(Math.random() * 40) + 10;
        } else if (currentDigits === 3) {
            // 3자리 수 (100 ~ 499)
            num1 = Math.floor(Math.random() * 400) + 100;
            num2 = Math.floor(Math.random() * 400) + 100;
        } else if (currentDigits === 4) {
            // 4자리 수 (천 단위: 1,000 ~ 4,999)
            num1 = Math.floor(Math.random() * 4000) + 1000;
            num2 = Math.floor(Math.random() * 4000) + 1000;
        } else if (currentDigits === 5) {
            // 5자리 수 (만 단위: 10,000 ~ 49,999)
            num1 = Math.floor(Math.random() * 40000) + 10000;
            num2 = Math.floor(Math.random() * 40000) + 10000;
        } else if (currentDigits === 6) {
            // 6자리 수 (십만 단위: 100,000 ~ 499,999)
            num1 = Math.floor(Math.random() * 400000) + 100000;
            num2 = Math.floor(Math.random() * 400000) + 100000;
        } else {
            // 7자리 수 (백만 단위: 1,000,000 ~ 4,999,999)
            num1 = Math.floor(Math.random() * 4000000) + 1000000;
            num2 = Math.floor(Math.random() * 4000000) + 1000000;
        }

        correctAnswer = num1 + num2;

        // UI 갱신 (콤마 포맷팅)
        num1Text.textContent = num1.toLocaleString();
        num2Text.textContent = num2.toLocaleString();

        renderNumberBlocks(num1BlocksBox, num1);
        renderNumberBlocks(num2BlocksBox, num2);
    }

    // 사용자 입력값에 따른 UI & 실시간 블록 합체 시각화 갱신
    function updateUserAnswerUI() {
        if (userInput.length === 0) {
            userAnswerDisplay.innerHTML = '<span class="placeholder">?</span>';
            userAnswerBlocksBox.innerHTML = '<p class="preview-hint">정답 숫자를 입력하거나 누르면 블록이 합쳐져요!</p>';
        } else {
            const valNum = parseInt(userInput, 10);
            if (!isNaN(valNum)) {
                userAnswerDisplay.textContent = valNum.toLocaleString();
                renderNumberBlocks(userAnswerBlocksBox, valNum);
            } else {
                userAnswerDisplay.textContent = userInput;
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
            // 최대 8자리 입력 제한
            if (userInput.length < 8) {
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
