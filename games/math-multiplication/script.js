/**
 * 넘버블록 수와 양 곱셈 놀이 코어 로직
 * - 덧셈 게임의 3D 넘버블록 수량 시스템(1,000 입체 큐브, 10,000 입체 묶음, 1:10:100 수학 비례) 100% 공통 통일 적용!
 * - 자릿수별 정렬 토글 기능 연동
 * - 자유 곱셈 및 직접 문제 만들기 (Custom Problem Maker) 지원
 * - 마우스 온스크린 패드 + 키보드 동시 지원 & 불꽃놀이 연출
 */

document.addEventListener('DOMContentLoaded', () => {
    // 상태 관리 변수
    let currentMode = 'easy'; // 'easy' (1~5단) or 'hard' (6~9단)
    let isPartitionAligned = true; // 자릿수 정렬 상태
    let numA = 3;
    let numB = 4;
    let correctAnswer = 12;
    let userInput = '';
    let isProcessing = false;
    let isCustomProblem = false; // 커스텀 문제 지정 여부

    // DOM 요소 참조
    const mathBoard = document.getElementById('math-board');
    const chkPartitionAlign = document.getElementById('chk-partition-align');
    const rangeBtns = document.querySelectorAll('.range-btn');
    const numAText = document.getElementById('num-a');
    const numBText = document.getElementById('num-b');
    const meaningText = document.getElementById('meaning-text');
    const groupsBoard = document.getElementById('groups-board');
    const userAnswerDisplay = document.getElementById('user-answer-display');
    const mergedResultPreview = document.getElementById('merged-result-preview');
    const btnSubmit = document.getElementById('btn-submit');
    const feedbackBanner = document.getElementById('feedback-banner');
    const keypad = document.getElementById('onscreen-keypad');
    const canvas = document.getElementById('fireworks-canvas');
    const ctx = canvas.getContext('2d');

    // 커스텀 모달 DOM 참조
    const btnCustomOpen = document.getElementById('btn-custom-open');
    const customModal = document.getElementById('custom-modal');
    const btnModalClose = document.getElementById('btn-modal-close');
    const customInputA = document.getElementById('custom-input-a');
    const customInputB = document.getElementById('custom-input-b');
    const modalErrorMsg = document.getElementById('modal-error-msg');
    const btnCreateProblem = document.getElementById('btn-create-problem');

    // 캔버스 크기 맞춤
    function resizeCanvas() {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
    }
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    // ==========================================
    // 0. 단일 3D 넘버블록 엘리먼트 팩토리 (덧셈 게임과 100% 동일)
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
        } else if (unitValue === 100) {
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
            block.className += ' cube-3d-1000';
            const layersContainer = document.createElement('div');
            layersContainer.className = 'cube-layers-stack';

            for (let l = 0; l < 10; l++) {
                const layer = document.createElement('div');
                layer.className = `cube-layer layer-${l}`;
                layer.style.transform = `translate(${l * 2.2}px, ${-l * 2.2}px)`;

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
        }

        return block;
    }

    // 5개 단위 묶음 Helper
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

    // ==========================================
    // 1. A × B 반복 묶음 그룹 시각화 렌더링 (3D 블록 공통 적용)
    // ==========================================
    function renderMultiplicationGroups(a, b) {
        groupsBoard.innerHTML = '';

        const renderB = Math.min(b, 50); // 최대 50묶음 이하
        for (let g = 0; g < renderB; g++) {
            const groupBox = document.createElement('div');
            groupBox.className = 'multi-group-box';

            const tag = document.createElement('span');
            tag.className = 'group-title-tag';
            tag.textContent = `${g + 1}번째 묶음 (${a.toLocaleString()}개)`;
            groupBox.appendChild(tag);

            const cubesWrapper = document.createElement('div');
            cubesWrapper.className = 'group-cubes-wrapper';

            // 수치에 알맞은 3D 넘버블록 조합 생성
            let rem = a;
            const units = [10000, 1000, 100, 10, 1];
            units.forEach(uVal => {
                const uCount = Math.floor(rem / uVal);
                rem %= uVal;
                if (uCount > 0) {
                    cubesWrapper.appendChild(create5GroupedBlocks(uCount, uVal));
                }
            });

            groupBox.appendChild(cubesWrapper);
            groupsBoard.appendChild(groupBox);
        }
    }

    // 정답 입력 시/정답 확인 시 3D 넘버블록 수량 변신 힌트 렌더링
    function renderMergedResult(totalVal) {
        mergedResultPreview.innerHTML = '';

        if (totalVal <= 0) {
            mergedResultPreview.innerHTML = '<p class="preview-hint">정답을 맞추면 묶음들이 넘버블록 3D 수량 블록으로 합쳐져요!</p>';
            return;
        }

        const mergedWrapper = document.createElement('div');
        mergedWrapper.className = 'merged-blocks-wrapper';

        let rem = totalVal;
        const units = [10000, 1000, 100, 10, 1];
        units.forEach(uVal => {
            const uCount = Math.floor(rem / uVal);
            rem %= uVal;
            if (uCount > 0) {
                mergedWrapper.appendChild(create5GroupedBlocks(uCount, uVal));
            }
        });

        mergedResultPreview.appendChild(mergedWrapper);
    }

    // ==========================================
    // 2. 곱셈 문제 자동 생성
    // ==========================================
    function generateProblem() {
        isProcessing = false;
        userInput = '';
        updateUserAnswerUI();
        feedbackBanner.className = 'feedback-banner';
        feedbackBanner.textContent = '';

        if (!isCustomProblem) {
            if (currentMode === 'easy') {
                numA = Math.floor(Math.random() * 5) + 1; // 1~5
                numB = Math.floor(Math.random() * 5) + 1; // 1~5
            } else {
                numA = Math.floor(Math.random() * 4) + 6; // 6~9
                numB = Math.floor(Math.random() * 8) + 2; // 2~9
            }
        }

        correctAnswer = numA * numB;

        // UI 갱신 (콤마 포맷팅)
        numAText.textContent = numA.toLocaleString();
        numBText.textContent = numB.toLocaleString();
        meaningText.textContent = `(${numA.toLocaleString()}개씩 ${numB.toLocaleString()}번 반복!)`;

        renderMultiplicationGroups(numA, numB);
    }

    // 커스텀 곱셈 문제 출제 함수
    function setCustomProblem(valA, valB) {
        numA = valA;
        numB = valB;
        isCustomProblem = true;
        generateProblem();
    }

    // 사용자 입력에 따른 UI 갱신
    function updateUserAnswerUI() {
        if (userInput.length === 0) {
            userAnswerDisplay.innerHTML = '<span class="placeholder">?</span>';
            renderMergedResult(0);
        } else {
            const valNum = parseInt(userInput, 10);
            if (!isNaN(valNum)) {
                userAnswerDisplay.textContent = valNum.toLocaleString();
                renderMergedResult(valNum);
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
            feedbackBanner.textContent = `🎉 와아! ${numA.toLocaleString()} × ${numB.toLocaleString()} = ${correctAnswer.toLocaleString()} 정답이에요! 👏`;
            
            triggerFireworks();

            setTimeout(() => {
                isCustomProblem = false;
                generateProblem();
            }, 2500);
        } else {
            window.kidsAudio.playErrorSound();
            feedbackBanner.className = 'feedback-banner error';
            feedbackBanner.textContent = `🤔 음, ${numA.toLocaleString()}개씩 ${numB.toLocaleString()}번을 다시 세어볼까요?`;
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
            if (userInput.length < 6) {
                if (userInput === '0') userInput = val;
                else userInput += val;
                window.kidsAudio.playClickSound();
            }
        }
        updateUserAnswerUI();
    }

    // ==========================================
    // 4. 이벤트 리스너 등록 & 토글 / 모달 연동
    // ==========================================

    // 자릿수별 정렬 토글 체크박스 변경
    chkPartitionAlign.addEventListener('change', (e) => {
        isPartitionAligned = e.target.checked;
        window.kidsAudio.playClickSound();
        generateProblem();
    });

    // 커스텀 모달 열기/닫기
    btnCustomOpen.addEventListener('click', () => {
        window.kidsAudio.playClickSound();
        modalErrorMsg.textContent = '';
        customInputA.value = '';
        customInputB.value = '';
        customModal.classList.remove('hidden');
    });

    btnModalClose.addEventListener('click', () => {
        window.kidsAudio.playClearSound();
        customModal.classList.add('hidden');
    });

    // 커스텀 곱셈 문제 생성 확인 버튼
    btnCreateProblem.addEventListener('click', () => {
        const valA = parseInt(customInputA.value, 10);
        const valB = parseInt(customInputB.value, 10);

        if (isNaN(valA) || isNaN(valB) || valA < 1 || valB < 1) {
            modalErrorMsg.textContent = '⚠️ 1 이상의 숫자를 입력해주세요!';
            window.kidsAudio.playErrorSound();
            return;
        }

        if (valA > 9999 || valB > 999) {
            modalErrorMsg.textContent = '⚠️ 묶음 수(A)는 9,999 이하, 묶음 횟수(B)는 999 이하로 적어주세요.';
            window.kidsAudio.playErrorSound();
            return;
        }

        window.kidsAudio.playSuccessFanfare();
        customModal.classList.add('hidden');
        setCustomProblem(valA, valB);
    });

    // 난이도 변경 버튼 클릭
    rangeBtns.forEach(btn => {
        btn.addEventListener('click', (e) => {
            rangeBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentMode = btn.dataset.mode;
            isCustomProblem = false;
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
        if (!customModal.classList.contains('hidden')) return;

        if (e.key >= '0' && e.key <= '9') {
            handleInputKey(e.key);
        } else if (e.key === 'Backspace' || e.key === 'Delete') {
            handleInputKey('back');
        } else if (e.key === 'Enter') {
            e.preventDefault();
            checkAnswer();
        } else if (e.key === 'c' || e.key === 'C') {
            handleInputKey('clear');
        }
    });

    // ==========================================
    // 5. 불꽃놀이 파티클 이펙트 (Canvas)
    // ==========================================
    let particles = [];

    function triggerFireworks() {
        particles = [];
        const colors = ['#ff4757', '#2ed573', '#1e90ff', '#ffa502', '#9c88ff', '#ffffff'];
        const particleCount = 75;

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
                p.vy += 0.2;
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
