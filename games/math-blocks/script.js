/**
 * 넘버블록 수와 양 덧셈 게임 코어 로직
 * - [💡 힌트 보기]: 클릭 시 A + B의 모든 수량이 결합하여 최종 결과값의 3D 블록묶음 형태로 렌더링
 * - 자릿수별 정렬 토글 기능 (isPartitionAligned 토글에 따른 파티션 vs 자유 연속 렌더링 분기)
 * - 캐릭터 눈(eyes) 전체 배제 완료
 * - 1,000-블록: 앞면 격자 무늬(바둑판)를 완전히 배제하여 깨끗한 단색 flat 면으로 렌더링
 * - 화면 전체 100% Full-Width 시원시원한 줌 스케일링
 */

document.addEventListener('DOMContentLoaded', () => {
    // 상태 관리 변수
    let currentDigits = 1; // 1~7 (1자리 ~ 7자리: 백만)
    let isPartitionAligned = true; // 자릿수별 정렬 토글 상태
    let num1 = 0;
    let num2 = 0;
    let correctAnswer = 0;
    let userInput = '';
    let isProcessing = false;
    let isCustomProblem = false; // 커스텀 지정 문제 여부

    // DOM 요소 참조
    const mathBoard = document.getElementById('math-board');
    const chkPartitionAlign = document.getElementById('chk-partition-align');
    const digitBtns = document.querySelectorAll('.digit-btn');
    const partitionHeader = document.getElementById('partition-header');
    const num1Text = document.getElementById('num1-text');
    const num2Text = document.getElementById('num2-text');
    const num1BlocksBox = document.getElementById('num1-blocks-box');
    const num2BlocksBox = document.getElementById('num2-blocks-box');
    const userAnswerDisplay = document.getElementById('user-answer-display');
    const userAnswerBlocksBox = document.getElementById('user-answer-blocks-box');
    const btnSubmit = document.getElementById('btn-submit');
    const btnHint = document.getElementById('btn-hint'); // 💡 힌트 버튼 참조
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

    // 자릿수 정보 정의 (1부터 1,000,000까지)
    const DIGIT_SPECS = [
        { key: 'milli', value: 1000000, label: '100만의 자리', class: 'col-1000000' },
        { key: 'h_th',  value: 100000,  label: '10만의 자리',  class: 'col-100000' },
        { key: 't_th',  value: 10000,   label: '만의 자리', class: 'col-10000' },
        { key: 'th',    value: 1000,    label: '천의 자리', class: 'col-1000' },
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
    // 0. 자릿수 헤더 동적 렌더링 & Auto-Shrink 줌 연동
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

        // 자릿수별 Auto-Shrink 스케일 지정
        mathBoard.className = `math-board digits-scale-${currentDigits}`;
        partitionHeader.className = `partition-header digits-scale-${currentDigits}`;

        // 자릿수 정렬 토글 클래스 연동
        if (isPartitionAligned) {
            mathBoard.classList.add('partition-mode');
            mathBoard.classList.remove('no-partition-mode');
            partitionHeader.classList.remove('hidden-header');
        } else {
            mathBoard.classList.remove('partition-mode');
            mathBoard.classList.add('no-partition-mode');
            partitionHeader.classList.add('hidden-header');
        }
    }

    // ==========================================
    // 1. 5개 단위 묶음 Helper & 블록 렌더링
    // ==========================================
    function create5GroupedBlocks(count, blockFactoryFunc, unitValue) {
        const frameContainer = document.createElement('div');
        frameContainer.className = 'ten-frame-wrapper';

        if (count <= 0) return frameContainer;

        // 정사각형 블록(100, 1000)은 4개(2×2), 5개(위 가운데 1개 + 아래 2×2) 형태로 배치
        const isSquareUnit = (unitValue === 100 || unitValue === 1000);
        if (isSquareUnit && count >= 4) {
            frameContainer.classList.add('square-group-wrapper');

            if (count === 4) {
                const baseGrid = document.createElement('div');
                baseGrid.className = 'square-five-base';
                for (let i = 0; i < 4; i++) {
                    baseGrid.appendChild(blockFactoryFunc());
                }
                frameContainer.appendChild(baseGrid);
                return frameContainer;
            }

            // count >= 5: 위 가운데 1개 + 아래 2×2 (총 5개 묶음)
            const fiveCluster = document.createElement('div');
            fiveCluster.className = 'square-five-cluster full-five';

            const topRow = document.createElement('div');
            topRow.className = 'square-five-top';
            topRow.appendChild(blockFactoryFunc());

            const baseGrid = document.createElement('div');
            baseGrid.className = 'square-five-base';
            for (let i = 0; i < 4; i++) {
                baseGrid.appendChild(blockFactoryFunc());
            }

            fiveCluster.appendChild(topRow);
            fiveCluster.appendChild(baseGrid);
            frameContainer.appendChild(fiveCluster);

            const restCount = count - 5;
            if (restCount > 0) {
                const restEl = document.createElement('div');
                restEl.className = restCount === 4 ? 'square-five-base' : 'block-row';
                for (let i = 0; i < restCount; i++) {
                    restEl.appendChild(blockFactoryFunc());
                }
                frameContainer.appendChild(restEl);
            }
            return frameContainer;
        }

        const firstRowCount = Math.min(count, 5);
        const secondRowCount = count > 5 ? count - 5 : 0;

        const row1 = document.createElement('div');
        row1.className = firstRowCount === 5 ? 'block-row full-five' : 'block-row';
        for (let i = 0; i < firstRowCount; i++) {
            row1.appendChild(blockFactoryFunc());
        }
        frameContainer.appendChild(row1);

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

    // 단일 블록 엘리먼트 팩토리 (눈 제거 완료 및 1,000 앞면 단색화 완수)
    function createSingleBlockElement(unitValue) {
        const block = document.createElement('div');
        block.className = `block-base block-${unitValue}`;

        if (unitValue === 1) {
            // 1-큐브 (눈 제거)
            block.innerHTML = `
                <span class="block-num-label">1</span>
            `;
        } else if (unitValue === 10) {
            // 10-기둥 (눈 제거)
            for (let s = 0; s < 10; s++) {
                const seg = document.createElement('div');
                seg.className = 'block-10-segment';
                block.appendChild(seg);
            }
            block.innerHTML += `
                <span class="block-num-label">10</span>
            `;
        } else if (unitValue === 100) {
            // 100-판 (눈 제거)
            for (let c = 0; c < 100; c++) {
                const cell = document.createElement('div');
                cell.className = 'block-100-grid-cell';
                block.appendChild(cell);
            }
            block.innerHTML += `
                <span class="block-num-label">100</span>
            `;
        } else if (unitValue === 1000) {
            // 1,000-블록 (눈 제거 및 앞면 격자무늬 루프 제거 완료)
            block.className += ' cube-3d-1000';
            const layersContainer = document.createElement('div');
            layersContainer.className = 'cube-layers-stack';

            for (let l = 0; l < 10; l++) {
                const layer = document.createElement('div');
                layer.className = `cube-layer layer-${l}`;
                layer.style.transform = `translate(calc(${l} * var(--cube-step, 2.2px)), calc(${-l} * var(--cube-step, 2.2px)))`;

                if (l === 9) {
                    layer.classList.add('front-layer');
                    // 앞면은 바둑판 격자 없이 깔끔하게 단색으로만 표기
                    layer.innerHTML += '<span class="block-num-label">1,000</span>';
                }
                layersContainer.appendChild(layer);
            }
            block.appendChild(layersContainer);
        } else if (unitValue === 10000) {
            // 10,000-블록: 5,000 묶음(2×2 + 가운데 1개 겹침) 2개가 나란히 붙어있는 형태
            block.className += ' block-10000-bar';
            const barContainer = document.createElement('div');
            barContainer.className = 'mini-10000-pair';

            for (let g = 0; g < 2; g++) {
                const cluster = document.createElement('div');
                cluster.className = 'mini-5000-cluster';

                const baseGrid = document.createElement('div');
                baseGrid.className = 'mini-5000-base';
                for (let k = 0; k < 4; k++) {
                    const mini1000 = document.createElement('div');
                    mini1000.className = 'mini-1000-cube';
                    baseGrid.appendChild(mini1000);
                }

                const topCube = document.createElement('div');
                topCube.className = 'mini-1000-cube mini-5000-top';

                cluster.appendChild(baseGrid);
                cluster.appendChild(topCube);
                barContainer.appendChild(cluster);
            }
            block.appendChild(barContainer);
            block.innerHTML += `
                <span class="block-num-label">1만</span>
            `;
        } else if (unitValue === 100000) {
            block.className += ' block-100000-stack';
            block.innerHTML = `
                <span class="block-num-label">10만</span>
            `;
        } else if (unitValue === 1000000) {
            block.className += ' block-1000000-stack';
            block.innerHTML = `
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

        if (isPartitionAligned) {
            // [자릿수 정렬 켜짐]
            activeSpecs.forEach(spec => {
                const colEl = document.createElement('div');
                colEl.className = `digit-column ${spec.class}`;

                const count = Math.floor(rem / spec.value);
                rem %= spec.value;

                if (count > 0) {
                    const groupedBlocks = create5GroupedBlocks(count, () => createSingleBlockElement(spec.value), spec.value);
                    colEl.appendChild(groupedBlocks);
                } else {
                    colEl.classList.add('empty');
                }

                container.appendChild(colEl);
            });
        } else {
            // [자릿수 정렬 꺼짐]
            const unpartitionedWrapper = document.createElement('div');
            unpartitionedWrapper.className = 'unpartitioned-container';

            activeSpecs.forEach(spec => {
                const count = Math.floor(rem / spec.value);
                rem %= spec.value;

                if (count > 0) {
                    const groupedBlocks = create5GroupedBlocks(count, () => createSingleBlockElement(spec.value), spec.value);
                    unpartitionedWrapper.appendChild(groupedBlocks);
                }
            });

            container.appendChild(unpartitionedWrapper);
        }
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

        if (!isCustomProblem) {
            if (currentDigits === 1) {
                num1 = Math.floor(Math.random() * 9) + 1;
                num2 = Math.floor(Math.random() * 9) + 1;
            } else if (currentDigits === 2) {
                num1 = Math.floor(Math.random() * 40) + 10;
                num2 = Math.floor(Math.random() * 40) + 10;
            } else if (currentDigits === 3) {
                num1 = Math.floor(Math.random() * 400) + 100;
                num2 = Math.floor(Math.random() * 400) + 100;
            } else if (currentDigits === 4) {
                num1 = Math.floor(Math.random() * 4000) + 1000;
                num2 = Math.floor(Math.random() * 4000) + 1000;
            } else if (currentDigits === 5) {
                num1 = Math.floor(Math.random() * 40000) + 10000;
                num2 = Math.floor(Math.random() * 40000) + 10000;
            } else if (currentDigits === 6) {
                num1 = Math.floor(Math.random() * 400000) + 100000;
                num2 = Math.floor(Math.random() * 400000) + 100000;
            } else {
                num1 = Math.floor(Math.random() * 4000000) + 1000000;
                num2 = Math.floor(Math.random() * 4000000) + 1000000;
            }
        }

        correctAnswer = num1 + num2;
        renderPartitionHeader();

        num1Text.textContent = num1.toLocaleString();
        num2Text.textContent = num2.toLocaleString();

        renderNumberBlocks(num1BlocksBox, num1);
        renderNumberBlocks(num2BlocksBox, num2);
    }

    // 커스텀 문제 출제
    function setCustomProblem(valA, valB) {
        num1 = valA;
        num2 = valB;
        isCustomProblem = true;

        const maxVal = Math.max(num1, num2);
        let digitsNeeded = 1;
        if (maxVal >= 1000000) digitsNeeded = 7;
        else if (maxVal >= 100000) digitsNeeded = 6;
        else if (maxVal >= 10000) digitsNeeded = 5;
        else if (maxVal >= 1000) digitsNeeded = 4;
        else if (maxVal >= 100) digitsNeeded = 3;
        else if (maxVal >= 10) digitsNeeded = 2;

        currentDigits = digitsNeeded;

        digitBtns.forEach(btn => {
            if (parseInt(btn.dataset.digits, 10) === currentDigits) {
                btn.classList.add('active');
            } else {
                btn.classList.remove('active');
            }
        });

        generateProblem();
    }

    // 사용자 입력값에 따른 UI 갱신
    function updateUserAnswerUI() {
        if (userInput.length === 0) {
            userAnswerDisplay.innerHTML = '<span class="placeholder">?</span>';
            userAnswerBlocksBox.innerHTML = '<p class="preview-hint">정답 숫자를 입력하거나 힌트를 누르면 블록이 합쳐져요!</p>';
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

            setTimeout(() => {
                isCustomProblem = false;
                generateProblem();
            }, 2500);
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
            if (userInput.length < 8) {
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

    // 💡 덧셈 힌트 보기 버튼 이벤트 연동 (두 블록이 정답 수량 형태로 합체 렌더링)
    btnHint.addEventListener('click', () => {
        if (isProcessing) return;
        window.kidsAudio.playClickSound();
        
        userAnswerBlocksBox.innerHTML = '';
        
        // 1. 힌트 설명 문구 생성 및 부착
        const hintText = document.createElement('p');
        hintText.className = 'preview-hint';
        hintText.style.color = '#ff9f43';
        hintText.style.fontWeight = 'bold';
        hintText.style.marginBottom = '12px';
        hintText.style.width = '100%';
        hintText.style.textAlign = 'center';
        hintText.textContent = '💡 힌트: 아래의 블록묶음들을 하나씩 세어 정답을 알아내보세요!';
        userAnswerBlocksBox.appendChild(hintText);

        // 2. 블록들을 안전하게 담을 래퍼 생성 및 부착
        const blocksWrapper = document.createElement('div');
        blocksWrapper.style.width = '100%';
        blocksWrapper.style.display = 'flex';
        blocksWrapper.style.justifyContent = 'center';
        blocksWrapper.style.alignItems = 'center';
        userAnswerBlocksBox.appendChild(blocksWrapper);

        // 3. 래퍼에 정답 블록 세트 안전하게 렌더링
        renderNumberBlocks(blocksWrapper, correctAnswer);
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

    btnCreateProblem.addEventListener('click', () => {
        const valA = parseInt(customInputA.value, 10);
        const valB = parseInt(customInputB.value, 10);

        if (isNaN(valA) || isNaN(valB) || valA < 1 || valB < 1) {
            modalErrorMsg.textContent = '⚠️ 1 이상의 숫자를 정확히 입력해주세요!';
            window.kidsAudio.playErrorSound();
            return;
        }

        if (valA > 4999999 || valB > 4999999) {
            modalErrorMsg.textContent = '⚠️ 숫자가 너무 커요! 5,000,000 이하로 적어주세요.';
            window.kidsAudio.playErrorSound();
            return;
        }

        window.kidsAudio.playSuccessFanfare();
        customModal.classList.add('hidden');
        setCustomProblem(valA, valB);
    });

    digitBtns.forEach(btn => {
        btn.addEventListener('click', (e) => {
            digitBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentDigits = parseInt(btn.dataset.digits, 10);
            isCustomProblem = false;
            window.kidsAudio.playClickSound();
            generateProblem();
        });
    });

    keypad.addEventListener('click', (e) => {
        const btn = e.target.closest('.key-btn');
        if (!btn) return;
        const val = btn.dataset.val;
        handleInputKey(val);
    });

    btnSubmit.addEventListener('click', () => {
        checkAnswer();
    });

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
    // 5. 불꽃놀이 파티클 이펙트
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

    // 초기 실행
    generateProblem();
});
