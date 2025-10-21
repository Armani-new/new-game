// Русский словарь для игры
const vocabulary = [
    { ru: "дом", en: "house", color: 0xff6b6b },
    { ru: "книга", en: "book", color: 0x4ecdc4 },
    { ru: "стол", en: "table", color: 0xffe66d },
    { ru: "окно", en: "window", color: 0x95e1d3 },
    { ru: "дверь", en: "door", color: 0xf38181 },
    { ru: "вода", en: "water", color: 0x6c5ce7 },
    { ru: "солнце", en: "sun", color: 0xfeca57 },
    { ru: "луна", en: "moon", color: 0xc8d6e5 },
    { ru: "дерево", en: "tree", color: 0x26de81 },
    { ru: "цветок", en: "flower", color: 0xfd79a8 },
    { ru: "машина", en: "car", color: 0x0984e3 },
    { ru: "город", en: "city", color: 0x636e72 },
    { ru: "школа", en: "school", color: 0xff7675 },
    { ru: "друг", en: "friend", color: 0x74b9ff },
    { ru: "семья", en: "family", color: 0xfab1a0 },
    { ru: "любовь", en: "love", color: 0xff6b81 },
    { ru: "музыка", en: "music", color: 0xa29bfe },
    { ru: "звезда", en: "star", color: 0xffeaa7 },
    { ru: "море", en: "sea", color: 0x0abde3 },
    { ru: "гора", en: "mountain", color: 0x8e44ad }
];

// Игровые переменные
let scene, camera, renderer;
let player;
let collectibles = [];
let keys = {};
let score = 0;
let wordsLearned = 0;
let gameStarted = false;
let mouse = { x: 0, y: 0 };
let isPointerLocked = false;

// Настройки игрока
const playerSpeed = 0.15;
const cameraRotationSpeed = 0.002;

// Инициализация игры
function init() {
    // Создание сцены
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x87ceeb);
    scene.fog = new THREE.Fog(0x87ceeb, 10, 50);

    // Создание камеры
    camera = new THREE.PerspectiveCamera(
        75,
        window.innerWidth / window.innerHeight,
        0.1,
        1000
    );
    camera.position.set(0, 2, 5);

    // Создание рендера
    renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.shadowMap.enabled = true;
    document.body.appendChild(renderer.domElement);

    // Освещение
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
    scene.add(ambientLight);

    const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
    directionalLight.position.set(10, 20, 10);
    directionalLight.castShadow = true;
    directionalLight.shadow.camera.left = -30;
    directionalLight.shadow.camera.right = 30;
    directionalLight.shadow.camera.top = 30;
    directionalLight.shadow.camera.bottom = -30;
    scene.add(directionalLight);

    // Создание земли
    const groundGeometry = new THREE.PlaneGeometry(100, 100);
    const groundMaterial = new THREE.MeshLambertMaterial({
        color: 0x90ee90,
        side: THREE.DoubleSide
    });
    const ground = new THREE.Mesh(groundGeometry, groundMaterial);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);

    // Создание игрока (простой объект для визуализации)
    player = {
        position: new THREE.Vector3(0, 1, 0),
        rotation: { y: 0 },
        velocity: new THREE.Vector3(0, 0, 0)
    };

    // Создание сетки для удобства навигации
    const gridHelper = new THREE.GridHelper(100, 100, 0x888888, 0xcccccc);
    scene.add(gridHelper);

    // Создание коллекционных объектов
    createCollectibles();

    // Обработчики событий
    window.addEventListener('resize', onWindowResize);
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('keyup', onKeyUp);
    document.addEventListener('mousemove', onMouseMove);

    // Кнопка старта
    document.getElementById('start-button').addEventListener('click', startGame);

    // Pointer Lock API
    renderer.domElement.addEventListener('click', () => {
        if (gameStarted) {
            renderer.domElement.requestPointerLock();
        }
    });

    document.addEventListener('pointerlockchange', () => {
        isPointerLocked = document.pointerLockElement === renderer.domElement;
    });

    // Запуск анимации
    animate();
}

function startGame() {
    gameStarted = true;
    document.getElementById('start-screen').style.display = 'none';
    renderer.domElement.requestPointerLock();
}

function createCollectibles() {
    // Создаем коллекционные объекты со словами
    for (let i = 0; i < 15; i++) {
        const word = vocabulary[i % vocabulary.length];
        const geometry = new THREE.BoxGeometry(1, 1, 1);
        const material = new THREE.MeshLambertMaterial({
            color: word.color,
            emissive: word.color,
            emissiveIntensity: 0.2
        });
        const cube = new THREE.Mesh(geometry, material);

        // Случайная позиция
        const angle = (i / 15) * Math.PI * 2;
        const radius = 10 + Math.random() * 15;
        cube.position.x = Math.cos(angle) * radius;
        cube.position.y = 0.5;
        cube.position.z = Math.sin(angle) * radius;

        cube.castShadow = true;
        cube.userData = { word: word, collected: false };

        scene.add(cube);
        collectibles.push(cube);
    }
}

function onWindowResize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
}

function onKeyDown(event) {
    keys[event.key.toLowerCase()] = true;
    keys[event.code] = true;
}

function onKeyUp(event) {
    keys[event.key.toLowerCase()] = false;
    keys[event.code] = false;
}

function onMouseMove(event) {
    if (isPointerLocked) {
        const movementX = event.movementX || 0;
        player.rotation.y -= movementX * cameraRotationSpeed;
    }
}

function updatePlayer() {
    if (!gameStarted) return;

    // Движение игрока
    const forward = new THREE.Vector3(
        Math.sin(player.rotation.y),
        0,
        Math.cos(player.rotation.y)
    );
    const right = new THREE.Vector3(
        Math.cos(player.rotation.y),
        0,
        -Math.sin(player.rotation.y)
    );

    player.velocity.set(0, 0, 0);

    if (keys['w'] || keys['ArrowUp']) {
        player.velocity.add(forward.multiplyScalar(playerSpeed));
    }
    if (keys['s'] || keys['ArrowDown']) {
        player.velocity.add(forward.multiplyScalar(-playerSpeed));
    }
    if (keys['a'] || keys['ArrowLeft']) {
        player.velocity.add(right.multiplyScalar(-playerSpeed));
    }
    if (keys['d'] || keys['ArrowRight']) {
        player.velocity.add(right.multiplyScalar(playerSpeed));
    }

    player.position.add(player.velocity);

    // Ограничение движения в пределах поля
    const limit = 45;
    player.position.x = Math.max(-limit, Math.min(limit, player.position.x));
    player.position.z = Math.max(-limit, Math.min(limit, player.position.z));

    // Обновление позиции камеры
    camera.position.copy(player.position);
    camera.rotation.y = player.rotation.y;
}

function checkCollisions() {
    collectibles.forEach(cube => {
        if (cube.userData.collected) return;

        const distance = player.position.distanceTo(cube.position);
        if (distance < 2) {
            collectWord(cube);
        }
    });
}

function collectWord(cube) {
    cube.userData.collected = true;
    score += 100;
    wordsLearned++;

    // Показать слово
    showWord(cube.userData.word);

    // Анимация исчезновения
    const startScale = 1;
    const duration = 500;
    const startTime = Date.now();

    function animateDisappear() {
        const elapsed = Date.now() - startTime;
        const progress = Math.min(elapsed / duration, 1);

        cube.scale.set(
            startScale * (1 - progress),
            startScale * (1 - progress),
            startScale * (1 - progress)
        );
        cube.position.y = 0.5 + progress * 3;
        cube.rotation.x += 0.1;
        cube.rotation.y += 0.1;

        if (progress < 1) {
            requestAnimationFrame(animateDisappear);
        } else {
            scene.remove(cube);
        }
    }
    animateDisappear();

    // Обновить счёт
    document.getElementById('score-value').textContent = score;
    document.getElementById('words-learned').textContent = wordsLearned;

    // Если все слова собраны, создать новые
    if (collectibles.every(c => c.userData.collected)) {
        setTimeout(() => {
            collectibles = [];
            createCollectibles();
        }, 1000);
    }
}

function showWord(word) {
    const display = document.getElementById('word-display');
    display.querySelector('.word-ru').textContent = word.ru;
    display.querySelector('.word-en').textContent = word.en;
    display.style.display = 'block';

    setTimeout(() => {
        display.style.display = 'none';
    }, 2000);
}

function animate() {
    requestAnimationFrame(animate);

    // Обновление игрока
    updatePlayer();

    // Проверка коллизий
    checkCollisions();

    // Анимация кубиков
    collectibles.forEach((cube, index) => {
        if (!cube.userData.collected) {
            cube.rotation.y += 0.01;
            cube.position.y = 0.5 + Math.sin(Date.now() * 0.001 + index) * 0.2;
        }
    });

    // Рендеринг
    renderer.render(scene, camera);
}

// Запуск игры при загрузке страницы
window.addEventListener('load', init);
