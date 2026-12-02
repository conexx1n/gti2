(() => {
  'use strict';

  const paths = ['loading/slide-1.jpg', 'loading/slide-2.jpg', 'loading/slide-3.jpg'];
  const load = document.getElementById('load');
  const start = document.getElementById('start');
  const slides = document.getElementById('slides');
  const bar = document.getElementById('ldBar');
  const track = document.getElementById('loadTrack');
  const percent = document.getElementById('ldPercent');
  const status = document.getElementById('ldStatus');
  const error = document.getElementById('ldErr');
  const freeMode = document.getElementById('freeMode');
  const audio = new Audio('loading/loading-music.m4a');
  audio.preload = 'auto';
  let loaded = 0, gameReady = false, assetsReady = false, menuShown = false, started = false;
  let slidesFinished = false, musicEnded = false;
  let visualProgress = 0, assetsProgress = 0, progressTimer = null;

  const slideElements = paths.map((path, index) => {
    const slide = document.createElement('div');
    slide.className = 'slide';
    const background = document.createElement('div');
    background.className = 'bg';
    background.style.backgroundImage = `url("${path}")`;
    const image = new Image();
    image.src = path;
    image.alt = '';
    image.decoding = 'async';
    image.draggable = false;
    slide.append(background, image);
    slides.append(slide);

    const done = () => {
      loaded++;
      updateProgress();
      showMenuWhenReady();
    };
    if (image.decode) image.decode().then(done).catch(done);
    else {
      image.addEventListener('load', done, { once:true });
      image.addEventListener('error', done, { once:true });
    }
    return slide;
  });

  function updateProgress() {
    const value = Math.floor(visualProgress * .6 + assetsProgress * .4);
    bar.style.width = value + '%';
    percent.textContent = value + '%';
    track.setAttribute('aria-valuenow', String(value));
    status.textContent = !assetsReady ? 'Загрузка объектов и текстур' :
      (value < 100 ? 'Загрузка города' : (slidesFinished && musicEnded ? 'Город готов' : 'Город готов · идёт заставка'));
  }

  function showMenuWhenReady() {
    if (menuShown || !gameReady || !assetsReady) return;
    menuShown = true;
    updateProgress();
    setTimeout(() => {
      load.classList.add('menu-open');
      freeMode.focus({ preventScroll:true });
    }, 350);
  }

  function showSlide(index) {
    slideElements.forEach((slide, i) => slide.classList.toggle('active', i === index));
  }

  function begin() {
    if (started) return;
    started = true;
    start.classList.add('hide');
    setTimeout(() => start.remove(), 400);
    const game = window.MumbaiGame;
    if (!game) {
      error.textContent = 'Не удалось запустить загрузку игры.';
      return;
    }
    game.prepareLoadingAssets(progress => {
      assetsProgress = Math.floor(progress * 100);
      updateProgress();
    }).then(() => {
      assetsProgress = 100;
      assetsReady = true;
      visualProgress = 100;
      slidesFinished = true;
      clearInterval(progressTimer);
      updateProgress();
      showMenuWhenReady();
    }).catch(cause => {
      error.textContent = 'Не удалось подготовить объекты и текстуры. Перезагрузите игру.';
      console.error('Ошибка фоновой подготовки сцены:', cause);
    });
    const slideDuration = 5000;
    const slideshowDuration = slideDuration * slideElements.length;
    const progressStartedAt = performance.now();
    progressTimer = setInterval(() => {
      visualProgress = Math.min(100, Math.floor((performance.now() - progressStartedAt) / slideshowDuration * 100));
      updateProgress();
      if (visualProgress === 100) clearInterval(progressTimer);
    }, 50);
    slideElements.forEach((_, index) => setTimeout(() => showSlide(index), index * slideDuration));
    setTimeout(() => {
      clearInterval(progressTimer);
      visualProgress = 100;
      slidesFinished = true;
      updateProgress();
      showMenuWhenReady();
    }, slideshowDuration);
    audio.currentTime = 0;
    audio.volume = .9;
    const playing = audio.play();
    if (playing && playing.catch) playing.catch(() => {
      musicEnded = true;
      showMenuWhenReady();
    });
  }

  audio.addEventListener('ended', () => {
    musicEnded = true;
    updateProgress();
    showMenuWhenReady();
  });
  audio.addEventListener('error', () => {
    musicEnded = true;
    showMenuWhenReady();
  });
  start.addEventListener('click', begin);
  function launch() {
    if (!window.MumbaiGame) return;
    window.MumbaiGame.startFreeRoam();
    load.classList.add('hide');
    setTimeout(() => { load.style.display = 'none'; }, 750);
  }
  freeMode.addEventListener('click', launch);

  window.MumbaiLoading = Object.freeze({
    ready() {
      gameReady = true;
      updateProgress();
      showMenuWhenReady();
    }
  });
})();
