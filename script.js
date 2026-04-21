const screens = [...document.querySelectorAll('[data-screen]')];
const nextButtons = [...document.querySelectorAll('[data-next]')];
const stageButtons = [...document.querySelectorAll('[data-stage-trigger]')];

function setStage(stage) {
  screens.forEach((screen) => {
    screen.classList.toggle('is-visible', screen.dataset.screen === stage);
  });

  stageButtons.forEach((button) => {
    button.classList.toggle('is-active', button.dataset.stageTrigger === stage);
  });
}

nextButtons.forEach((button) => {
  button.addEventListener('click', () => setStage(button.dataset.next));
});

stageButtons.forEach((button) => {
  button.addEventListener('click', () => setStage(button.dataset.stageTrigger));
});

setStage('claim');
